/**
 * 파일: src/routes/usageRoutes.js
 * 역할: 좌석 이용(입실/퇴실/이동) 주소를 연결합니다. (prefix: /api/usages, 회원 전용)
 *
 *   GET  /api/usages/me/current   지금 이용 중인 좌석
 *   GET  /api/usages/me           내 이용 내역
 *   POST /api/usages/check-in     입실       body: { seat_id, user_pass_id }
 *   POST /api/usages/check-out    퇴실
 *   POST /api/usages/move         좌석 이동  body: { seat_id }
 */
import { Router } from 'express';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import * as usageController from '../controllers/usageController.js';

const router = Router();

router.use(requireAuth, requireRole('user'));

router.get('/me/current', usageController.getMyCurrentUsage);
router.get('/me', usageController.getMyUsages);
router.post('/check-in', usageController.checkIn);
router.post('/check-out', usageController.checkOut);
router.post('/move', usageController.moveSeat);

export default router;
