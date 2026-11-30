/**
 * 파일: src/controllers/seatController.js
 * 역할: 좌석 관련 요청을 처리합니다.
 *  - 회원용: 좌석 배치도 조회 (누가 앉았는지는 숨기고 "사용 중/내 좌석" 여부만 알려줌)
 *  - 관리자용: 좌석 배치도 조회(이용자 정보 포함), 좌석 추가/수정/삭제
 *
 * 컨트롤러의 일: req 에서 값 꺼내기 → 검사 → 모델 호출 → res 로 응답
 */
import HttpError from '../utils/HttpError.js';
import { requireText, requireInt, requireOneOf } from '../utils/validate.js';
import * as seatModel from '../models/seatModel.js';
import * as seatUsageModel from '../models/seatUsageModel.js';

const SEAT_CONDITIONS = ['NORMAL', 'MAINTENANCE', 'DISABLED'];

/**
 * 좌석 추가/수정 요청 body 를 검사해서 모델에 넘길 형태로 바꿉니다.
 * body: { seat_number, pos_x, pos_y, condition_status }
 * @param {object} body
 */
function readSeatBody(body) {
  return {
    seatNumber: requireText(body.seat_number, '좌석 번호', { max: 20 }),
    posX: requireInt(body.pos_x, '가로 위치(pos_x)', { min: 0, max: 50 }),
    posY: requireInt(body.pos_y, '세로 위치(pos_y)', { min: 0, max: 50 }),
    conditionStatus: requireOneOf(body.condition_status ?? 'NORMAL', '좌석 상태', SEAT_CONDITIONS),
  };
}

/**
 * 배치도의 같은 칸에 다른 좌석이 이미 있으면 409 에러를 던집니다.
 * @param {number} posX
 * @param {number} posY
 * @param {number|null} exceptSeatId 수정 중인 자기 자신은 제외
 */
async function ensurePositionFree(posX, posY, exceptSeatId = null) {
  const seat = await seatModel.findByPosition(posX, posY);
  if (seat && seat.seat_id !== exceptSeatId) {
    throw new HttpError(409, `(${posX}, ${posY}) 위치에는 이미 ${seat.seat_number} 좌석이 있습니다.`);
  }
}

/**
 * URL 의 :seatId 를 읽고, 해당 좌석이 없으면 404 에러를 던집니다.
 * @param {import('express').Request} req
 */
async function findSeatOr404(req) {
  const seatId = requireInt(req.params.seatId, '좌석 ID', { min: 1 });
  const seat = await seatModel.findById(seatId);
  if (!seat) throw new HttpError(404, '존재하지 않는 좌석입니다.');
  return seat;
}

/**
 * GET /api/seats  — [회원] 좌석 배치도
 * 다른 회원의 개인정보는 빼고, is_occupied(사용 중) / is_mine(내 좌석) 만 알려줍니다.
 */
export async function getSeatMapForUser(req, res) {
  const seats = await seatModel.findAllWithUsage();
  res.json(
    seats.map((seat) => ({
      seat_id: seat.seat_id,
      seat_number: seat.seat_number,
      pos_x: seat.pos_x,
      pos_y: seat.pos_y,
      condition_status: seat.condition_status,
      is_occupied: seat.usage_id !== null,
      is_mine: req.auth.role === 'user' && seat.user_id === req.auth.id,
    })),
  );
}

/**
 * GET /api/admin/seats  — [관리자] 좌석 배치도 (이용 중인 회원 이름, 입실 시각, 남은 시간 포함)
 */
export async function getSeatMapForAdmin(req, res) {
  const seats = await seatModel.findAllWithUsage();
  res.json(seats.map((seat) => ({ ...seat, is_occupied: seat.usage_id !== null, is_mine: false })));
}

/**
 * POST /api/admin/seats  — [관리자] 좌석 추가
 * body: { seat_number, pos_x, pos_y, condition_status }
 */
export async function createSeat(req, res) {
  const seat = readSeatBody(req.body || {});
  await ensurePositionFree(seat.posX, seat.posY);

  try {
    const seatId = await seatModel.create(seat);
    res.status(201).json(await seatModel.findById(seatId));
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw new HttpError(409, `이미 존재하는 좌석 번호입니다: ${seat.seatNumber}`);
    throw err;
  }
}

/**
 * PUT /api/admin/seats/:seatId  — [관리자] 좌석 수정 (번호, 위치, 상태)
 * 누가 앉아 있는 좌석은 '점검 중'/'사용 불가'로 바꿀 수 없습니다. (먼저 강제 퇴실 필요)
 */
export async function updateSeat(req, res) {
  const existing = await findSeatOr404(req);
  const seat = readSeatBody(req.body || {});
  await ensurePositionFree(seat.posX, seat.posY, existing.seat_id);

  if (seat.conditionStatus !== 'NORMAL') {
    const active = await seatUsageModel.findActiveBySeatId(existing.seat_id);
    if (active) {
      throw new HttpError(409, `${existing.seat_number} 좌석은 ${active.user_name} 회원이 사용 중입니다. 먼저 퇴실 처리한 뒤 상태를 바꿔 주세요.`);
    }
  }

  try {
    await seatModel.update(existing.seat_id, seat);
    res.json(await seatModel.findById(existing.seat_id));
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw new HttpError(409, `이미 존재하는 좌석 번호입니다: ${seat.seatNumber}`);
    throw err;
  }
}

/**
 * DELETE /api/admin/seats/:seatId  — [관리자] 좌석 삭제
 * 이용 기록(seat_usages)이 있는 좌석은 FK RESTRICT 때문에 삭제할 수 없습니다.
 */
export async function deleteSeat(req, res) {
  const existing = await findSeatOr404(req);

  if (await seatUsageModel.findActiveBySeatId(existing.seat_id)) {
    throw new HttpError(409, `${existing.seat_number} 좌석은 지금 사용 중이라 삭제할 수 없습니다.`);
  }

  try {
    await seatModel.deleteById(existing.seat_id);
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      throw new HttpError(409, `${existing.seat_number} 좌석은 이용 기록이 남아 있어 삭제할 수 없습니다. 대신 상태를 '사용 불가'로 바꿔 주세요.`);
    }
    throw err;
  }
  res.json({ message: `${existing.seat_number} 좌석을 삭제했습니다.` });
}
