/**
 * 파일: src/routes/authRoutes.js
 * 역할: 인증 관련 주소를 컨트롤러 함수와 연결합니다. (prefix: /api/auth)
 *
 *   POST /api/auth/signup        회원가입 (users)
 *   POST /api/auth/login/user    회원 로그인 (users)
 *   POST /api/auth/login/admin   관리자 로그인 (admins)
 *   GET  /api/auth/me            내 정보 (토큰 필요)
 */
import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.js';
import * as authController from '../controllers/authController.js';

const router = Router();

router.post('/signup', authController.signup);
router.post('/login/user', authController.loginUser);
router.post('/login/admin', authController.loginAdmin);
router.get('/me', requireAuth, authController.getMe);

export default router;
