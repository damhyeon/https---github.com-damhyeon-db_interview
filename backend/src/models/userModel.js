/**
 * 파일: src/models/userModel.js
 * 역할: users 테이블(일반 회원)에 대한 SQL 을 모아 둔 모델입니다.
 *       사용 컬럼: user_id, login_id, password_hash, name
 *
 * 모든 함수의 마지막 인자 db 는 기본값이 pool 입니다.
 * 트랜잭션 안에서 호출할 때는 withTransaction 이 넘겨준 conn 을 db 자리에 넣어 주면 됩니다.
 */
import pool from '../config/db.js';

/**
 * 로그인 아이디로 회원 1명을 찾습니다. (로그인 시 비밀번호 비교를 위해 password_hash 포함)
 * @param {string} loginId
 * @returns {Promise<object|null>}
 */
export async function findByLoginId(loginId, db = pool) {
  const [rows] = await db.query(
    'SELECT user_id, login_id, password_hash, name FROM users WHERE login_id = ?',
    [loginId],
  );
  return rows[0] || null;
}

/**
 * 회원번호(user_id)로 회원 1명을 찾습니다. (비밀번호 해시는 제외)
 * @param {number} userId
 * @returns {Promise<object|null>}
 */
export async function findById(userId, db = pool) {
  const [rows] = await db.query('SELECT user_id, login_id, name FROM users WHERE user_id = ?', [userId]);
  return rows[0] || null;
}

/**
 * 트랜잭션 안에서 회원 행을 잠급니다(SELECT ... FOR UPDATE).
 * 같은 회원이 동시에 "입실" 버튼을 두 번 눌러도 요청이 한 개씩 차례로 처리되게 합니다.
 * @param {number} userId
 * @param {import('mysql2/promise').PoolConnection} conn 트랜잭션 연결 (필수)
 * @returns {Promise<object|null>}
 */
export async function lockById(userId, conn) {
  const [rows] = await conn.query('SELECT user_id FROM users WHERE user_id = ? FOR UPDATE', [userId]);
  return rows[0] || null;
}

/**
 * 새 회원을 추가하고, 새로 만들어진 user_id 를 돌려줍니다.
 * @param {{ loginId: string, passwordHash: string, name: string }} user
 * @returns {Promise<number>} user_id
 */
export async function create({ loginId, passwordHash, name }, db = pool) {
  const [result] = await db.query(
    'INSERT INTO users (login_id, password_hash, name) VALUES (?, ?, ?)',
    [loginId, passwordHash, name],
  );
  return result.insertId;
}

/**
 * [관리자] 전체 회원 목록 + 회원별 요약 정보를 가져옵니다.
 *  - pass_count: 보유 시간권 개수
 *  - total_remaining_minutes: 보유 시간권들의 남은 시간 합계
 *  - current_seat_number: 지금 앉아 있는 좌석 번호 (없으면 NULL)
 * @returns {Promise<object[]>}
 */
export async function findAllWithSummary(db = pool) {
  const [rows] = await db.query(`
    SELECT u.user_id,
           u.login_id,
           u.name,
           COUNT(up.user_pass_id)                AS pass_count,
           COALESCE(SUM(up.remaining_minutes), 0) AS total_remaining_minutes,
           (SELECT s.seat_number
              FROM seat_usages su
              JOIN user_passes up2 ON up2.user_pass_id = su.user_pass_id
              JOIN seats s         ON s.seat_id = su.seat_id
             WHERE up2.user_id = u.user_id
               AND su.check_out_at IS NULL
             LIMIT 1)                            AS current_seat_number
      FROM users u
      LEFT JOIN user_passes up ON up.user_id = u.user_id
     GROUP BY u.user_id, u.login_id, u.name
     ORDER BY u.user_id
  `);
  return rows;
}

/**
 * 회원을 삭제합니다.
 * FOREIGN KEY ... ON DELETE CASCADE 설정 때문에 그 회원의 user_passes, seat_usages 도 함께 삭제됩니다.
 * @param {number} userId
 * @returns {Promise<number>} 삭제된 행 수 (0 이면 없는 회원)
 */
export async function deleteById(userId, db = pool) {
  const [result] = await db.query('DELETE FROM users WHERE user_id = ?', [userId]);
  return result.affectedRows;
}
