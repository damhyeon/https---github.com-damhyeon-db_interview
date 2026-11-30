/**
 * 파일: src/controllers/usageController.js
 * 역할: 좌석 이용(seat_usages) 요청을 처리합니다.
 *  - 회원: 현재 이용 현황, 내 이용 내역, 입실, 퇴실, 좌석 이동
 *  - 관리자: 전체 이용 내역, 강제 퇴실
 *
 * 입실/퇴실/이동은 여러 테이블을 함께 바꾸므로 실제 처리는 services/seatUsageService.js 에 맡깁니다.
 */
import { requireInt } from '../utils/validate.js';
import * as seatUsageModel from '../models/seatUsageModel.js';
import * as seatUsageService from '../services/seatUsageService.js';

/**
 * GET /api/usages/me/current  — [회원] 지금 이용 중인 좌석 정보
 * 응답: { usage: {...} } 또는 이용 중이 아니면 { usage: null }
 */
export async function getMyCurrentUsage(req, res) {
  const usage = await seatUsageModel.findActiveByUserId(req.auth.id);
  res.json({ usage });
}

/**
 * GET /api/usages/me  — [회원] 내 전체 이용 내역
 */
export async function getMyUsages(req, res) {
  res.json(await seatUsageModel.findByUserId(req.auth.id));
}

/**
 * POST /api/usages/check-in  — [회원] 입실
 * body: { seat_id, user_pass_id }
 */
export async function checkIn(req, res) {
  const body = req.body || {};
  const seatId = requireInt(body.seat_id, '좌석 ID', { min: 1 });
  const userPassId = requireInt(body.user_pass_id, '시간권 ID', { min: 1 });

  const usage = await seatUsageService.checkIn(req.auth.id, seatId, userPassId);
  res.status(201).json({ message: `${usage.seat_number} 좌석에 입실했습니다.`, usage });
}

/**
 * POST /api/usages/check-out  — [회원] 퇴실
 */
export async function checkOut(req, res) {
  const result = await seatUsageService.checkOut(req.auth.id);
  res.json({ message: `${result.seat_number} 좌석에서 퇴실했습니다.`, result });
}

/**
 * POST /api/usages/move  — [회원] 좌석 이동
 * body: { seat_id }  (옮겨 갈 좌석)
 */
export async function moveSeat(req, res) {
  const seatId = requireInt((req.body || {}).seat_id, '좌석 ID', { min: 1 });
  const { previous, current } = await seatUsageService.moveSeat(req.auth.id, seatId);
  res.json({
    message: `${previous.seat_number} → ${current.seat_number} 좌석으로 이동했습니다.`,
    previous,
    current,
  });
}

/**
 * GET /api/admin/usages  — [관리자] 전체 이용 내역 (최신 300건)
 */
export async function getAllUsages(req, res) {
  res.json(await seatUsageModel.findAll(300));
}

/**
 * POST /api/admin/seats/:seatId/check-out  — [관리자] 해당 좌석 강제 퇴실
 */
export async function forceCheckOut(req, res) {
  const seatId = requireInt(req.params.seatId, '좌석 ID', { min: 1 });
  const result = await seatUsageService.forceCheckOutBySeat(seatId);
  res.json({ message: `${result.seat_number} 좌석의 ${result.user_name} 회원을 퇴실 처리했습니다.`, result });
}
