/**
 * 파일: src/api/userApi.js
 * 역할: 회원 화면에서 쓰는 백엔드 API 호출 함수 모음입니다.
 *       (백엔드: routes/seatRoutes.js, productRoutes.js, passRoutes.js, usageRoutes.js)
 */
import { http } from './client.js';

/** 좌석 배치도 (각 좌석의 is_occupied, is_mine 포함) */
export function getSeats() {
  return http.get('/seats');
}

/** 시간권 상품 목록 */
export function getProducts() {
  return http.get('/products');
}

/** 내 시간권 목록 (전체) */
export function getMyPasses() {
  return http.get('/passes/me');
}

/** 남은 시간이 있는 내 시간권 (입실할 때 고를 수 있는 것만) */
export function getUsablePasses() {
  return http.get('/passes/me/usable');
}

/**
 * 시간권 구매
 * @param {number} productId
 */
export function purchasePass(productId) {
  return http.post('/passes', { product_id: productId });
}

/** 지금 이용 중인 좌석 → { usage: {...} | null } */
export function getCurrentUsage() {
  return http.get('/usages/me/current');
}

/** 내 전체 이용 내역 */
export function getMyUsages() {
  return http.get('/usages/me');
}

/**
 * 입실
 * @param {number} seatId 앉을 좌석
 * @param {number} userPassId 사용할 시간권
 */
export function checkIn(seatId, userPassId) {
  return http.post('/usages/check-in', { seat_id: seatId, user_pass_id: userPassId });
}

/** 퇴실 */
export function checkOut() {
  return http.post('/usages/check-out');
}

/**
 * 좌석 이동
 * @param {number} seatId 옮겨 갈 좌석
 */
export function moveSeat(seatId) {
  return http.post('/usages/move', { seat_id: seatId });
}
