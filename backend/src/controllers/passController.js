/**
 * 파일: src/controllers/passController.js
 * 역할: 회원 보유 시간권(user_passes) 요청을 처리합니다.
 *  - 회원: 내 시간권 목록 조회, 시간권 구매
 *  - 관리자: 특정 회원의 시간권 목록 조회
 *
 * ※ 실제 결제(PG) 연동은 없고, "구매하기"를 누르면 바로 시간권이 발급됩니다.
 */
import HttpError from '../utils/HttpError.js';
import { requireInt } from '../utils/validate.js';
import * as productModel from '../models/productModel.js';
import * as userPassModel from '../models/userPassModel.js';
import * as userModel from '../models/userModel.js';

/**
 * GET /api/passes/me  — [회원] 내 시간권 목록
 */
export async function getMyPasses(req, res) {
  res.json(await userPassModel.findByUserId(req.auth.id));
}

/**
 * GET /api/passes/me/usable  — [회원] 남은 시간이 있는 내 시간권 (입실 화면의 시간권 선택용)
 */
export async function getMyUsablePasses(req, res) {
  res.json(await userPassModel.findUsableByUserId(req.auth.id));
}

/**
 * POST /api/passes  — [회원] 시간권 구매
 * body: { product_id }
 * 상품의 provide_minutes 를 remaining_minutes 로 복사해서 새 시간권을 만듭니다.
 */
export async function purchasePass(req, res) {
  const productId = requireInt((req.body || {}).product_id, '상품 ID', { min: 1 });
  const product = await productModel.findById(productId);
  if (!product) throw new HttpError(404, '존재하지 않는 상품입니다.');

  const userPassId = await userPassModel.create({
    userId: req.auth.id,
    productId: product.product_id,
    remainingMinutes: product.provide_minutes,
  });

  res.status(201).json({
    message: `${product.name}을(를) 구매했습니다.`,
    user_pass_id: userPassId,
  });
}

/**
 * GET /api/admin/users/:userId/passes  — [관리자] 특정 회원의 시간권 목록
 */
export async function getPassesOfUser(req, res) {
  const userId = requireInt(req.params.userId, '회원 ID', { min: 1 });
  if (!(await userModel.findById(userId))) throw new HttpError(404, '존재하지 않는 회원입니다.');
  res.json(await userPassModel.findByUserId(userId));
}
