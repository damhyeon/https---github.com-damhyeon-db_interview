/**
 * 파일: src/routes/index.js
 * 역할: 모든 API 라우터를 한곳에 모아 주소(prefix)를 붙여 주는 "API 지도"입니다.
 *       app.js 에서 '/api' 로 연결되므로, 아래 주소 앞에는 모두 /api 가 붙습니다.
 *
 *   /api/health     서버 상태 확인
 *   /api/auth       회원가입, 로그인 (회원/관리자)
 *   /api/seats      [회원] 좌석 배치도
 *   /api/products   [로그인 필요] 시간권 상품 목록
 *   /api/passes     [회원] 내 시간권 조회·구매
 *   /api/usages     [회원] 입실·퇴실·좌석 이동·이용 내역
 *   /api/admin      [관리자] 대시보드, 좌석·상품·회원 관리, 전체 이용 내역
 */
import { Router } from 'express';
import authRoutes from './authRoutes.js';
import seatRoutes from './seatRoutes.js';
import productRoutes from './productRoutes.js';
import passRoutes from './passRoutes.js';
import usageRoutes from './usageRoutes.js';
import adminRoutes from './adminRoutes.js';

const router = Router();

// 서버가 살아 있는지 확인하는 간단한 API (브라우저에서 http://localhost:4000/api/health)
router.get('/health', (req, res) => res.json({ status: 'ok' }));

router.use('/auth', authRoutes);
router.use('/seats', seatRoutes);
router.use('/products', productRoutes);
router.use('/passes', passRoutes);
router.use('/usages', usageRoutes);
router.use('/admin', adminRoutes);

export default router;
