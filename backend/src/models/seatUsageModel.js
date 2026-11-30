/**
 * 파일: src/models/seatUsageModel.js
 * 역할: seat_usages 테이블(좌석 입실·퇴실·이동 이력)에 대한 SQL 을 모아 둔 모델입니다.
 *       사용 컬럼: usage_id, seat_id, user_pass_id, check_in_at, check_out_at, deducted_minutes
 *
 * 핵심 개념
 *  - check_out_at 이 NULL 이면 "아직 앉아 있는(이용 중인)" 기록입니다.
 *  - 함수 인덱스 uq_seat_usages_one_active_per_seat (UNIQUE)
 *      식: CASE WHEN check_out_at IS NULL THEN seat_id END
 *      이용 중인 기록끼리만 seat_id 가 겹치지 않게 막아서, 한 좌석에 두 명이 입실하는 것을 DB 가 차단합니다.
 *  - 인덱스 idx_seat_usages_active (seat_id, check_out_at)
 *      "이 좌석에 지금 앉은 사람" 을 찾는 조건 seat_id = ? AND check_out_at IS NULL 에 쓰입니다.
 */
import pool from '../config/db.js';

/**
 * 입실 후 지난 시간(분)을 계산하는 SQL 조각입니다. 1분 미만도 1분으로 올림 처리합니다.
 * (DB 서버의 NOW() 로 계산하므로 Node 와 DB 의 시간대가 달라도 정확합니다.)
 * seatModel 에서도 같은 계산을 쓰기 때문에 export 합니다.
 */
export const ELAPSED_MINUTES_SQL = 'GREATEST(0, (TIMESTAMPDIFF(SECOND, su.check_in_at, NOW()) + 59) DIV 60)';

/**
 * 이용 기록을 조회할 때 공통으로 쓰는 SELECT 문입니다.
 * 좌석 번호, 회원 이름, 시간권 이름까지 JOIN 해서 화면에 바로 보여줄 수 있게 합니다.
 * elapsed_minutes 는 이용 중일 때만 값이 있고, 퇴실한 기록은 NULL 입니다.
 */
const USAGE_SELECT = `
  SELECT su.usage_id,
         su.seat_id,
         s.seat_number,
         su.user_pass_id,
         up.user_id,
         u.name       AS user_name,
         u.login_id   AS user_login_id,
         up.product_id,
         p.name       AS product_name,
         up.remaining_minutes,
         su.check_in_at,
         su.check_out_at,
         su.deducted_minutes,
         CASE WHEN su.check_out_at IS NULL THEN ${ELAPSED_MINUTES_SQL} END AS elapsed_minutes
    FROM seat_usages su
    JOIN seats s        ON s.seat_id = su.seat_id
    JOIN user_passes up ON up.user_pass_id = su.user_pass_id
    JOIN users u        ON u.user_id = up.user_id
    JOIN products p     ON p.product_id = up.product_id
`;

/**
 * 이용 기록 1건을 usage_id 로 찾습니다.
 * @param {number} usageId
 * @returns {Promise<object|null>}
 */
export async function findById(usageId, db = pool) {
  const [rows] = await db.query(`${USAGE_SELECT} WHERE su.usage_id = ?`, [usageId]);
  return rows[0] || null;
}

/**
 * 특정 회원이 지금 이용 중인 기록(퇴실 전)을 찾습니다. 없으면 null.
 * (user_passes 는 idx_user_passes_active 의 user_id 로, seat_usages 는 user_pass_id FK 인덱스로 찾습니다)
 * @param {number} userId
 * @returns {Promise<object|null>}
 */
export async function findActiveByUserId(userId, db = pool) {
  const [rows] = await db.query(
    `${USAGE_SELECT} WHERE up.user_id = ? AND su.check_out_at IS NULL LIMIT 1`,
    [userId],
  );
  return rows[0] || null;
}

/**
 * 특정 좌석에 지금 앉아 있는 이용 기록을 찾습니다. 없으면 null.
 * 조건 seat_id = ? AND check_out_at IS NULL 이 인덱스 idx_seat_usages_active (seat_id, check_out_at) 와
 * 그대로 맞아서 빠르게 찾습니다.
 * @param {number} seatId
 * @returns {Promise<object|null>}
 */
export async function findActiveBySeatId(seatId, db = pool) {
  const [rows] = await db.query(
    `${USAGE_SELECT} WHERE su.seat_id = ? AND su.check_out_at IS NULL`,
    [seatId],
  );
  return rows[0] || null;
}

/**
 * 특정 회원의 전체 이용 내역(최신순)을 가져옵니다.
 * @param {number} userId
 * @returns {Promise<object[]>}
 */
export async function findByUserId(userId, db = pool) {
  const [rows] = await db.query(
    `${USAGE_SELECT} WHERE up.user_id = ? ORDER BY su.check_in_at DESC, su.usage_id DESC`,
    [userId],
  );
  return rows;
}

/**
 * [관리자] 전체 회원의 이용 내역(최신순)을 가져옵니다.
 * @param {number} [limit=300] 최대 몇 건까지 가져올지
 * @returns {Promise<object[]>}
 */
export async function findAll(limit = 300, db = pool) {
  const [rows] = await db.query(
    `${USAGE_SELECT} ORDER BY su.check_in_at DESC, su.usage_id DESC LIMIT ?`,
    [limit],
  );
  return rows;
}

/**
 * 입실 기록을 새로 만듭니다. (check_in_at 은 DB 기본값 CURRENT_TIMESTAMP 로 자동 입력)
 * 같은 좌석에 이미 이용 중인 기록이 있으면 함수 인덱스 uq_seat_usages_one_active_per_seat 의
 * UNIQUE 위반(ER_DUP_ENTRY) 에러가 납니다.
 * @param {{ seatId: number, userPassId: number }} usage
 * @returns {Promise<number>} 새 usage_id
 */
export async function create({ seatId, userPassId }, db = pool) {
  const [result] = await db.query(
    'INSERT INTO seat_usages (seat_id, user_pass_id) VALUES (?, ?)',
    [seatId, userPassId],
  );
  return result.insertId;
}

/**
 * 이용을 종료(퇴실)합니다. check_out_at 에 현재 시각, deducted_minutes 에 차감한 시간을 기록합니다.
 * check_out_at 이 채워지면 이 기록은 UNIQUE 함수 인덱스 검사에서 빠지므로, 좌석이 비게 됩니다.
 * @param {number} usageId
 * @param {number} deductedMinutes 시간권에서 차감한 분
 * @returns {Promise<number>} 변경된 행 수 (0 이면 이미 퇴실된 기록)
 */
export async function close(usageId, deductedMinutes, db = pool) {
  const [result] = await db.query(
    `UPDATE seat_usages
        SET check_out_at = NOW(), deducted_minutes = ?
      WHERE usage_id = ? AND check_out_at IS NULL`,
    [deductedMinutes, usageId],
  );
  return result.affectedRows;
}
