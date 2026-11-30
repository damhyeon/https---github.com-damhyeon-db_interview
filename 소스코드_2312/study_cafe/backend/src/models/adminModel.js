/**
 * 파일: src/models/adminModel.js
 * 역할: admins 테이블(관리자 계정)에 대한 SQL 을 모아 둔 모델입니다.
 *       사용 컬럼: admin_id, login_id, password_hash
 *
 * 관리자 계정은 화면에서 가입할 수 없고, DB 에 직접 INSERT 한 계정만 로그인할 수 있습니다.
 */
import pool from '../config/db.js';

/**
 * 로그인 아이디로 관리자 1명을 찾습니다. (비밀번호 비교를 위해 password_hash 포함)
 * @param {string} loginId
 * @returns {Promise<object|null>}
 */
export async function findByLoginId(loginId, db = pool) {
  const [rows] = await db.query(
    'SELECT admin_id, login_id, password_hash FROM admins WHERE login_id = ?',
    [loginId],
  );
  return rows[0] || null;
}

/**
 * 관리자번호(admin_id)로 관리자 1명을 찾습니다. (비밀번호 해시는 제외)
 * @param {number} adminId
 * @returns {Promise<object|null>}
 */
export async function findById(adminId, db = pool) {
  const [rows] = await db.query('SELECT admin_id, login_id FROM admins WHERE admin_id = ?', [adminId]);
  return rows[0] || null;
}

/**
 * 새 관리자 계정을 추가하고 admin_id 를 돌려줍니다. (scripts/createAdmin.js 에서 사용)
 * login_id 가 중복이면 UNIQUE 위반(ER_DUP_ENTRY) 에러가 납니다.
 * @param {{ loginId: string, passwordHash: string }} admin
 * @returns {Promise<number>} admin_id
 */
export async function create({ loginId, passwordHash }, db = pool) {
  const [result] = await db.query(
    'INSERT INTO admins (login_id, password_hash) VALUES (?, ?)',
    [loginId, passwordHash],
  );
  return result.insertId;
}
