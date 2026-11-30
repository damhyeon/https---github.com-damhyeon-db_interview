/**
 * 파일: src/api/authApi.js
 * 역할: 회원가입/로그인 관련 백엔드 API 호출 함수 모음입니다. (백엔드: routes/authRoutes.js)
 */
import { http } from './client.js';

/**
 * 회원가입
 * @param {{ login_id: string, password: string, name: string }} form
 */
export function signup(form) {
  return http.post('/auth/signup', form);
}

/**
 * 로그인. role 에 따라 회원(users) 또는 관리자(admins) 로그인 API 를 호출합니다.
 * @param {'user'|'admin'} role
 * @param {string} loginId
 * @param {string} password
 * @returns {Promise<{ token: string, user: object }>}
 */
export function login(role, loginId, password) {
  return http.post(`/auth/login/${role}`, { login_id: loginId, password });
}

/**
 * 현재 토큰의 계정 정보 조회
 */
export function getMe() {
  return http.get('/auth/me');
}
