/**
 * 파일: src/utils/authStorage.js
 * 역할: 로그인 토큰과 사용자 정보를 브라우저 localStorage 에 저장/조회/삭제합니다.
 *       새로고침해도 로그인이 유지되는 이유가 바로 이 저장소 덕분입니다.
 */
const TOKEN_KEY = 'study_cafe_token';
const USER_KEY = 'study_cafe_user';

/**
 * 저장된 로그인 토큰을 돌려줍니다. 없으면 null.
 * @returns {string|null}
 */
export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

/**
 * 저장된 사용자 정보 { id, role, login_id, name } 를 돌려줍니다. 없으면 null.
 * @returns {object|null}
 */
export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw && getToken() ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * 로그인 성공 시 토큰과 사용자 정보를 저장합니다.
 * @param {string} token
 * @param {object} user
 */
export function saveAuth(token, user) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // 저장소를 쓸 수 없는 환경(시크릿 모드 제한 등)에서는 새로고침 시 로그인이 풀릴 뿐 동작에는 문제 없음
  }
}

/**
 * 로그아웃 시 저장된 로그인 정보를 지웁니다.
 */
export function clearAuth() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    // 무시
  }
}
