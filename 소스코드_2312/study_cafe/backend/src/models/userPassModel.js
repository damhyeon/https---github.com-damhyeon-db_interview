/**
 * 파일: src/models/userPassModel.js
 * 역할: user_passes 테이블(회원이 보유한 시간권)에 대한 SQL 을 모아 둔 모델입니다.
 *       사용 컬럼: user_pass_id, user_id, product_id, remaining_minutes, created_at
 *
 * 회원이 시간권을 구매하면 products.provide_minutes 값이 remaining_minutes 로 복사되고,
 * 퇴실할 때마다 이용한 시간만큼 remaining_minutes 가 줄어듭니다.
 */
import pool from '../config/db.js';

/**
 * 특정 회원의 시간권 목록을 최신 구매순으로 가져옵니다.
 *  - product_name, provide_minutes: 상품 정보 (products JOIN)
 *  - is_in_use: 이 시간권으로 지금 좌석을 이용 중이면 1, 아니면 0
 * @param {number} userId
 * @returns {Promise<object[]>}
 */
export async function findByUserId(userId, db = pool) {
  const [rows] = await db.query(
    `SELECT up.user_pass_id,
            up.user_id,
            up.product_id,
            p.name AS product_name,
            p.provide_minutes,
            up.remaining_minutes,
            up.created_at,
            EXISTS (
              SELECT 1 FROM seat_usages su
               WHERE su.user_pass_id = up.user_pass_id AND su.check_out_at IS NULL
            ) AS is_in_use
       FROM user_passes up
       JOIN products p ON p.product_id = up.product_id
      WHERE up.user_id = ?
      ORDER BY up.created_at DESC, up.user_pass_id DESC`,
    [userId],
  );
  return rows;
}

/**
 * 특정 회원의 "남은 시간이 있는" 시간권만 가져옵니다. (입실할 때 고를 수 있는 시간권)
 * 조건 user_id = ? AND remaining_minutes > 0 이 인덱스 idx_user_passes_active (user_id, remaining_minutes)
 * 두 컬럼을 그대로 사용합니다.
 * @param {number} userId
 * @returns {Promise<object[]>}
 */
export async function findUsableByUserId(userId, db = pool) {
  const [rows] = await db.query(
    `SELECT up.user_pass_id,
            up.user_id,
            up.product_id,
            p.name AS product_name,
            p.provide_minutes,
            up.remaining_minutes,
            up.created_at
       FROM user_passes up
       JOIN products p ON p.product_id = up.product_id
      WHERE up.user_id = ? AND up.remaining_minutes > 0
      ORDER BY up.created_at, up.user_pass_id`,
    [userId],
  );
  return rows;
}

/**
 * 시간권 1개를 찾으면서 행을 잠급니다(FOR UPDATE). 트랜잭션 안에서 사용합니다.
 * 남은 시간을 확인한 뒤 바로 차감할 때, 다른 요청이 끼어들지 못하게 합니다.
 * @param {number} userPassId
 * @param {import('mysql2/promise').PoolConnection} conn 트랜잭션 연결
 * @returns {Promise<object|null>}
 */
export async function findByIdForUpdate(userPassId, conn) {
  const [rows] = await conn.query(
    `SELECT user_pass_id, user_id, product_id, remaining_minutes, created_at
       FROM user_passes
      WHERE user_pass_id = ?
      FOR UPDATE`,
    [userPassId],
  );
  return rows[0] || null;
}

/**
 * 시간권을 새로 발급(구매)하고 user_pass_id 를 돌려줍니다. created_at 은 DB 가 자동으로 채웁니다.
 * @param {{ userId: number, productId: number, remainingMinutes: number }} pass
 * @returns {Promise<number>} user_pass_id
 */
export async function create({ userId, productId, remainingMinutes }, db = pool) {
  const [result] = await db.query(
    'INSERT INTO user_passes (user_id, product_id, remaining_minutes) VALUES (?, ?, ?)',
    [userId, productId, remainingMinutes],
  );
  return result.insertId;
}

/**
 * 시간권의 남은 시간에서 minutes 만큼 차감합니다. (퇴실·좌석 이동 시 호출)
 * remaining_minutes 가 0 보다 작아지면 CHECK 제약조건 에러가 납니다.
 * @param {number} userPassId
 * @param {number} minutes 차감할 분
 * @returns {Promise<number>} 변경된 행 수
 */
export async function deductMinutes(userPassId, minutes, db = pool) {
  const [result] = await db.query(
    'UPDATE user_passes SET remaining_minutes = remaining_minutes - ? WHERE user_pass_id = ?',
    [minutes, userPassId],
  );
  return result.affectedRows;
}
