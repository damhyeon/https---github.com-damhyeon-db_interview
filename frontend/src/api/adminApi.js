/**
 * 파일: src/api/adminApi.js
 * 역할: 관리자 화면에서 쓰는 백엔드 API 호출 함수 모음입니다. (백엔드: routes/adminRoutes.js)
 */
import { http } from './client.js';

/** 대시보드 통계 */
export function getDashboard() {
  return http.get('/admin/dashboard');
}

/* ---------------- 좌석 ---------------- */

/** 좌석 배치도 (이용 중인 회원 정보 포함) */
export function getSeats() {
  return http.get('/admin/seats');
}

/**
 * 좌석 추가
 * @param {{ seat_number: string, pos_x: number, pos_y: number, condition_status: string }} seat
 */
export function createSeat(seat) {
  return http.post('/admin/seats', seat);
}

/**
 * 좌석 수정
 * @param {number} seatId
 * @param {{ seat_number: string, pos_x: number, pos_y: number, condition_status: string }} seat
 */
export function updateSeat(seatId, seat) {
  return http.put(`/admin/seats/${seatId}`, seat);
}

/** 좌석 삭제 */
export function deleteSeat(seatId) {
  return http.delete(`/admin/seats/${seatId}`);
}

/** 좌석 강제 퇴실 */
export function forceCheckOut(seatId) {
  return http.post(`/admin/seats/${seatId}/check-out`);
}

/* ---------------- 시간권 상품 ---------------- */

/** 상품 목록 */
export function getProducts() {
  return http.get('/admin/products');
}

/**
 * 상품 추가
 * @param {{ name: string, provide_minutes: number, price: number }} product
 */
export function createProduct(product) {
  return http.post('/admin/products', product);
}

/** 상품 수정 */
export function updateProduct(productId, product) {
  return http.put(`/admin/products/${productId}`, product);
}

/** 상품 삭제 */
export function deleteProduct(productId) {
  return http.delete(`/admin/products/${productId}`);
}

/* ---------------- 회원 ---------------- */

/** 회원 목록 */
export function getUsers() {
  return http.get('/admin/users');
}

/** 특정 회원의 시간권 목록 */
export function getUserPasses(userId) {
  return http.get(`/admin/users/${userId}/passes`);
}

/** 회원 삭제 (시간권·이용 기록도 함께 삭제됨) */
export function deleteUser(userId) {
  return http.delete(`/admin/users/${userId}`);
}

/* ---------------- 이용 내역 ---------------- */

/** 전체 이용 내역 */
export function getUsages() {
  return http.get('/admin/usages');
}
