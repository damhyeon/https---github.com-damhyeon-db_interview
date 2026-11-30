/**
 * 파일: src/utils/token.js
 * 역할: 로그인 토큰(JWT)을 만들고(sign) 검증(verify)하는 함수 모음입니다.
 *
 * 토큰 안에는 { id, role, login_id, name } 이 들어갑니다.
 *  - role 이 'user'  이면 id 는 users.user_id
 *  - role 이 'admin' 이면 id 는 admins.admin_id
 */
import jwt from 'jsonwebtoken';
import config from '../config/index.js';

/**
 * 로그인 성공 시 토큰 문자열을 만듭니다.
 * @param {{ id: number, role: 'user'|'admin', login_id: string, name: string }} payload
 * @returns {string} JWT 토큰
 */
export function signToken(payload) {
  return jwt.sign(payload, config.jwt.secret, { expiresIn: config.jwt.expiresIn });
}

/**
 * 요청에 담겨 온 토큰을 검증하고, 안에 들어 있던 payload 를 돌려줍니다.
 * 위조되었거나 만료된 토큰이면 에러를 던집니다.
 * @param {string} token
 */
export function verifyToken(token) {
  return jwt.verify(token, config.jwt.secret);
}
