/**
 * 파일: src/routes/passRoutes.js
 * 역할: 회원 시간권 주소를 연결합니다. (prefix: /api/passes, 회원 전용)
 *
 *   GET  /api/passes/me          내 시간권 목록 (전체)
 *   GET  /api/passes/me/usable   남은 시간이 있는 내 시간권 (입실 시 선택용)
 *   POST /api/passes             시간권 구매  body: { product_id }
 */
import { Router } from 'express';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import * as passController from '../controllers/passController.js';

const router = Router();

// 이 라우터의 모든 주소는 "로그인한 회원"만 사용할 수 있습니다.
router.use(requireAuth, requireRole('user'));

router.get('/me', passController.getMyPasses);
router.get('/me/usable', passController.getMyUsablePasses);
router.post('/', passController.purchasePass);

export default router;
