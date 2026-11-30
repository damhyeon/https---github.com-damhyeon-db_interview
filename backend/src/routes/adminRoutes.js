/**
 * 파일: src/routes/adminRoutes.js
 * 역할: 관리자 전용 주소를 모두 연결합니다. (prefix: /api/admin)
 *       맨 위의 router.use(...) 덕분에 아래 모든 주소는 관리자 토큰이 있어야만 통과합니다.
 *
 *   GET    /api/admin/dashboard                  대시보드 통계
 *
 *   GET    /api/admin/seats                      좌석 배치도 (이용자 정보 포함)
 *   POST   /api/admin/seats                      좌석 추가
 *   PUT    /api/admin/seats/:seatId              좌석 수정
 *   DELETE /api/admin/seats/:seatId              좌석 삭제
 *   POST   /api/admin/seats/:seatId/check-out    좌석 강제 퇴실
 *
 *   GET    /api/admin/products                   상품 목록
 *   POST   /api/admin/products                   상품 추가
 *   PUT    /api/admin/products/:productId        상품 수정
 *   DELETE /api/admin/products/:productId        상품 삭제
 *
 *   GET    /api/admin/users                      회원 목록
 *   GET    /api/admin/users/:userId/passes       회원의 시간권 목록
 *   DELETE /api/admin/users/:userId              회원 삭제
 *
 *   GET    /api/admin/usages                     전체 이용 내역
 */
import { Router } from 'express';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import * as dashboardController from '../controllers/dashboardController.js';
import * as seatController from '../controllers/seatController.js';
import * as productController from '../controllers/productController.js';
import * as userController from '../controllers/userController.js';
import * as passController from '../controllers/passController.js';
import * as usageController from '../controllers/usageController.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

// 대시보드
router.get('/dashboard', dashboardController.getDashboard);

// 좌석 관리
router.get('/seats', seatController.getSeatMapForAdmin);
router.post('/seats', seatController.createSeat);
router.put('/seats/:seatId', seatController.updateSeat);
router.delete('/seats/:seatId', seatController.deleteSeat);
router.post('/seats/:seatId/check-out', usageController.forceCheckOut);

// 시간권 상품 관리
router.get('/products', productController.getProducts);
router.post('/products', productController.createProduct);
router.put('/products/:productId', productController.updateProduct);
router.delete('/products/:productId', productController.deleteProduct);

// 회원 관리
router.get('/users', userController.getUsers);
router.get('/users/:userId/passes', passController.getPassesOfUser);
router.delete('/users/:userId', userController.deleteUser);

// 이용 내역
router.get('/usages', usageController.getAllUsages);

export default router;
