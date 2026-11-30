/**
 * 파일: src/controllers/productController.js
 * 역할: 시간권 상품(products) 요청을 처리합니다.
 *  - 회원/관리자 공통: 상품 목록 조회
 *  - 관리자 전용: 상품 추가/수정/삭제
 */
import HttpError from '../utils/HttpError.js';
import { requireText, requireInt } from '../utils/validate.js';
import * as productModel from '../models/productModel.js';

/**
 * 상품 추가/수정 요청 body 를 검사합니다.
 * body: { name, provide_minutes, price }
 * (DB 의 CHECK 제약조건과 같은 규칙: provide_minutes > 0, price >= 0)
 * @param {object} body
 */
function readProductBody(body) {
  return {
    name: requireText(body.name, '상품 이름', { max: 100 }),
    provideMinutes: requireInt(body.provide_minutes, '제공 시간(분)', { min: 1, max: 1_000_000 }),
    price: requireInt(body.price, '가격', { min: 0, max: 100_000_000 }),
  };
}

/**
 * URL 의 :productId 를 읽고, 해당 상품이 없으면 404 에러를 던집니다.
 * @param {import('express').Request} req
 */
async function findProductOr404(req) {
  const productId = requireInt(req.params.productId, '상품 ID', { min: 1 });
  const product = await productModel.findById(productId);
  if (!product) throw new HttpError(404, '존재하지 않는 상품입니다.');
  return product;
}

/**
 * GET /api/products, GET /api/admin/products  — 상품 목록
 */
export async function getProducts(req, res) {
  res.json(await productModel.findAll());
}

/**
 * POST /api/admin/products  — [관리자] 상품 추가
 */
export async function createProduct(req, res) {
  const product = readProductBody(req.body || {});
  const productId = await productModel.create(product);
  res.status(201).json(await productModel.findById(productId));
}

/**
 * PUT /api/admin/products/:productId  — [관리자] 상품 수정
 */
export async function updateProduct(req, res) {
  const existing = await findProductOr404(req);
  const product = readProductBody(req.body || {});
  await productModel.update(existing.product_id, product);
  res.json(await productModel.findById(existing.product_id));
}

/**
 * DELETE /api/admin/products/:productId  — [관리자] 상품 삭제
 * 회원이 이미 구매한 상품은 user_passes 의 FK(RESTRICT) 때문에 삭제할 수 없습니다.
 */
export async function deleteProduct(req, res) {
  const existing = await findProductOr404(req);
  try {
    await productModel.deleteById(existing.product_id);
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      throw new HttpError(409, `'${existing.name}'은(는) 이미 판매된 상품이라 삭제할 수 없습니다.`);
    }
    throw err;
  }
  res.json({ message: `'${existing.name}' 상품을 삭제했습니다.` });
}
