/**
 * 파일: src/services/seatUsageService.js
 * 역할: 좌석 "입실 / 퇴실 / 이동 / 강제 퇴실" 처럼 여러 테이블을 한 번에 바꾸는 업무 로직입니다.
 *
 * 왜 services 폴더가 따로 있나요?
 *  - 퇴실 한 번에 seat_usages(퇴실 기록) + user_passes(남은 시간 차감) 두 테이블이 바뀝니다.
 *  - 둘 중 하나만 성공하면 데이터가 어긋나므로, 트랜잭션(withTransaction)으로 묶어야 합니다.
 *  - 이런 "여러 모델을 조합하는 로직"을 컨트롤러에 두면 길고 복잡해져서 서비스로 분리했습니다.
 *  - 회원 퇴실, 좌석 이동, 관리자 강제 퇴실이 같은 퇴실 로직(closeUsage)을 재사용합니다.
 */
import { withTransaction } from '../config/db.js';
import HttpError from '../utils/HttpError.js';
import * as userModel from '../models/userModel.js';
import * as seatModel from '../models/seatModel.js';
import * as userPassModel from '../models/userPassModel.js';
import * as seatUsageModel from '../models/seatUsageModel.js';

const CONDITION_LABELS = { NORMAL: '정상', MAINTENANCE: '점검 중', DISABLED: '사용 불가' };

/**
 * 좌석이 존재하고 condition_status 가 'NORMAL' 인지 확인한 뒤 좌석 정보를 돌려줍니다.
 * @param {number} seatId
 * @param {import('mysql2/promise').PoolConnection} conn
 */
async function getUsableSeat(seatId, conn) {
  const seat = await seatModel.findById(seatId, conn);
  if (!seat) {
    throw new HttpError(404, '존재하지 않는 좌석입니다.');
  }
  if (seat.condition_status !== 'NORMAL') {
    throw new HttpError(400, `${seat.seat_number} 좌석은 지금 ${CONDITION_LABELS[seat.condition_status]} 상태라 이용할 수 없습니다.`);
  }
  return seat;
}

/**
 * 회원 행을 잠가서, 같은 회원의 입실/퇴실/이동 요청이 동시에 처리되지 않도록 합니다.
 * @param {number} userId
 * @param {import('mysql2/promise').PoolConnection} conn
 */
async function lockUser(userId, conn) {
  const user = await userModel.lockById(userId, conn);
  if (!user) {
    throw new HttpError(404, '회원 정보를 찾을 수 없습니다. 다시 로그인해 주세요.');
  }
}

/**
 * seat_usages 에 입실 기록을 추가합니다.
 * 이미 누가 앉아 있으면 UNIQUE 함수 인덱스(uq_seat_usages_one_active_per_seat) 때문에 ER_DUP_ENTRY 가 나므로,
 * 이를 "이미 사용 중인 좌석" 409 에러로 바꿔 줍니다. (동시에 같은 좌석을 눌러도 한 명만 성공)
 * @param {{ seat_id: number, seat_number: string }} seat
 * @param {number} userPassId
 * @param {import('mysql2/promise').PoolConnection} conn
 * @returns {Promise<number>} 새 usage_id
 */
async function insertUsage(seat, userPassId, conn) {
  try {
    return await seatUsageModel.create({ seatId: seat.seat_id, userPassId }, conn);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      throw new HttpError(409, `${seat.seat_number} 좌석은 이미 다른 회원이 사용 중입니다.`);
    }
    throw err;
  }
}

/**
 * 이용 중인 기록을 종료(퇴실)하고, 이용한 시간만큼 시간권에서 차감합니다.
 *  - 차감 시간 = min(이용한 시간, 남은 시간)  → remaining_minutes 가 음수가 되지 않게 함
 * @param {object} usage seatUsageModel 로 조회한 "이용 중" 기록
 * @param {import('mysql2/promise').PoolConnection} conn
 * @returns {Promise<object>} 퇴실 결과 (차감 시간, 차감 후 남은 시간 포함)
 */
async function closeUsage(usage, conn) {
  const deductedMinutes = Math.min(usage.elapsed_minutes, usage.remaining_minutes);

  const closedRows = await seatUsageModel.close(usage.usage_id, deductedMinutes, conn);
  if (closedRows === 0) {
    // 그 사이 다른 요청(예: 관리자 강제 퇴실)이 먼저 퇴실 처리한 경우
    throw new HttpError(409, '이미 퇴실 처리된 이용 기록입니다. 화면을 새로고침해 주세요.');
  }
  await userPassModel.deductMinutes(usage.user_pass_id, deductedMinutes, conn);

  return {
    usage_id: usage.usage_id,
    seat_id: usage.seat_id,
    seat_number: usage.seat_number,
    user_pass_id: usage.user_pass_id,
    deducted_minutes: deductedMinutes,
    remaining_minutes: usage.remaining_minutes - deductedMinutes,
  };
}

/**
 * [회원] 입실: 선택한 시간권으로 선택한 좌석에 앉습니다.
 * 검사 순서: 이미 이용 중인지 → 내 시간권인지/남은 시간이 있는지 → 좌석 상태가 정상인지 → 빈 좌석인지
 * @param {number} userId 로그인한 회원 user_id
 * @param {number} seatId 앉을 좌석
 * @param {number} userPassId 사용할 시간권
 * @returns {Promise<object>} 새로 만들어진 이용 기록
 */
export async function checkIn(userId, seatId, userPassId) {
  return withTransaction(async (conn) => {
    await lockUser(userId, conn);

    const active = await seatUsageModel.findActiveByUserId(userId, conn);
    if (active) {
      throw new HttpError(409, `이미 ${active.seat_number} 좌석을 이용 중입니다. 좌석 이동이나 퇴실을 이용해 주세요.`);
    }

    const pass = await userPassModel.findByIdForUpdate(userPassId, conn);
    if (!pass || pass.user_id !== userId) {
      throw new HttpError(404, '보유하지 않은 시간권입니다.');
    }
    if (pass.remaining_minutes <= 0) {
      throw new HttpError(400, '남은 시간이 없는 시간권입니다. 다른 시간권을 선택하거나 새로 구매해 주세요.');
    }

    const seat = await getUsableSeat(seatId, conn);
    const usageId = await insertUsage(seat, pass.user_pass_id, conn);
    return seatUsageModel.findById(usageId, conn);
  });
}

/**
 * [회원] 퇴실: 지금 이용 중인 좌석에서 나오고, 이용 시간만큼 시간권을 차감합니다.
 * @param {number} userId
 * @returns {Promise<object>} 퇴실 결과
 */
export async function checkOut(userId) {
  return withTransaction(async (conn) => {
    await lockUser(userId, conn);

    const active = await seatUsageModel.findActiveByUserId(userId, conn);
    if (!active) {
      throw new HttpError(400, '현재 이용 중인 좌석이 없습니다.');
    }
    return closeUsage(active, conn);
  });
}

/**
 * [회원] 좌석 이동: 지금 좌석을 퇴실 처리(시간 차감)한 뒤, 같은 시간권으로 새 좌석에 입실합니다.
 * seat_usages 에는 "이전 좌석 퇴실 기록"과 "새 좌석 입실 기록" 2건이 남습니다.
 * @param {number} userId
 * @param {number} seatId 옮겨 갈 좌석
 * @returns {Promise<{ previous: object, current: object }>}
 */
export async function moveSeat(userId, seatId) {
  return withTransaction(async (conn) => {
    await lockUser(userId, conn);

    const active = await seatUsageModel.findActiveByUserId(userId, conn);
    if (!active) {
      throw new HttpError(400, '현재 이용 중인 좌석이 없습니다. 먼저 입실해 주세요.');
    }
    if (active.seat_id === seatId) {
      throw new HttpError(400, '지금 앉아 있는 좌석입니다. 다른 좌석을 선택해 주세요.');
    }

    const seat = await getUsableSeat(seatId, conn);
    const previous = await closeUsage(active, conn);
    if (previous.remaining_minutes <= 0) {
      // 여기서 에러를 던지면 위의 퇴실 처리까지 모두 ROLLBACK 됩니다.
      throw new HttpError(400, '남은 시간이 없어 좌석을 이동할 수 없습니다. 퇴실 후 시간권을 구매해 주세요.');
    }

    const usageId = await insertUsage(seat, active.user_pass_id, conn);
    const current = await seatUsageModel.findById(usageId, conn);
    return { previous, current };
  });
}

/**
 * [관리자] 강제 퇴실: 특정 좌석에 앉아 있는 회원을 퇴실 처리합니다. (시간 초과, 자리 비움 등)
 * @param {number} seatId
 * @returns {Promise<object>} 퇴실 결과 (+ 회원 이름)
 */
export async function forceCheckOutBySeat(seatId) {
  return withTransaction(async (conn) => {
    const active = await seatUsageModel.findActiveBySeatId(seatId, conn);
    if (!active) {
      throw new HttpError(400, '이 좌석은 현재 비어 있습니다.');
    }
    const result = await closeUsage(active, conn);
    return { ...result, user_name: active.user_name };
  });
}
