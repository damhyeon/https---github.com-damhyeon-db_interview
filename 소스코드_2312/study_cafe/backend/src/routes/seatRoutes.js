/**
 * 파일: src/routes/seatRoutes.js
 * 역할: 회원용 좌석 배치도 주소를 연결합니다. (prefix: /api/seats)
 *
 *   GET /api/seats   좌석 배치도 (사용 중 / 내 좌석 여부 포함)
 */
import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.js';
import * as seatController from '../controllers/seatController.js';

const router = Router();

router.get('/', requireAuth, seatController.getSeatMapForUser);

export default router;
