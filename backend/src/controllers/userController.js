/**
 * 파일: src/controllers/userController.js
 * 역할: [관리자] 회원 관리 요청을 처리합니다. (회원 목록 조회, 회원 삭제)
 */
import HttpError from '../utils/HttpError.js';
import { requireInt } from '../utils/validate.js';
import * as userModel from '../models/userModel.js';

/**
 * GET /api/admin/users  — 회원 목록 (보유 시간권 수, 남은 시간 합계, 현재 좌석 포함)
 */
export async function getUsers(req, res) {
  res.json(await userModel.findAllWithSummary());
}

/**
 * DELETE /api/admin/users/:userId  — 회원 삭제
 * ON DELETE CASCADE 때문에 그 회원의 시간권(user_passes)과 이용 기록(seat_usages)도 함께 삭제됩니다.
 */
export async function deleteUser(req, res) {
  const userId = requireInt(req.params.userId, '회원 ID', { min: 1 });
  const user = await userModel.findById(userId);
  if (!user) throw new HttpError(404, '존재하지 않는 회원입니다.');

  await userModel.deleteById(userId);
  res.json({ message: `${user.name}(${user.login_id}) 회원을 삭제했습니다.` });
}
