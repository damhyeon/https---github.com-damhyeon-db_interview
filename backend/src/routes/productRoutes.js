/**
 * 파일: src/routes/productRoutes.js
 * 역할: 시간권 상품 조회 주소를 연결합니다. (prefix: /api/products)
 *       상품 추가/수정/삭제는 관리자 전용이라 adminRoutes.js 에 있습니다.
 *
 *   GET /api/products   상품 목록 (로그인 필요)
 */
import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.js';
import * as productController from '../controllers/productController.js';

const router = Router();

router.get('/', requireAuth, productController.getProducts);

export default router;
