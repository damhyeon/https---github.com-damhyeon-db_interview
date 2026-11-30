/**
 * 파일: src/models/seatModel.js
 * 역할: seats 테이블(개별 좌석)에 대한 SQL 을 모아 둔 모델입니다.
 *       사용 컬럼: seat_id, seat_number, pos_x, pos_y, condition_status
 *
 * pos_x(가로), pos_y(세로)는 화면의 좌석 배치도에서 좌석이 놓일 칸을 뜻합니다.
 * condition_status 는 'NORMAL'(정상) / 'MAINTENANCE'(점검 중) / 'DISABLED'(사용 불가) 중 하나입니다.
 */
import pool from '../config/db.js';
import { ELAPSED_MINUTES_SQL } from './seatUsageModel.js';

/**
 * 좌석 배치도용 전체 좌석 목록을 가져옵니다.
 * 각 좌석에 "지금 앉아 있는 이용 기록"을 LEFT JOIN 해서 함께 돌려줍니다.
 *  - JOIN 조건 su.seat_id = s.seat_id AND su.check_out_at IS NULL 로 "이용 중인 기록"만 붙습니다.
 *    (이 조건은 인덱스 idx_seat_usages_active (seat_id, check_out_at) 를 사용합니다)
 *  - 빈 좌석이면 usage_id, user_id 등이 NULL 입니다.
 * @returns {Promise<object[]>}
 */
export async function findAllWithUsage(db = pool) {
  const [rows] = await db.query(`
    SELECT s.seat_id,
           s.seat_number,
           s.pos_x,
           s.pos_y,
           s.condition_status,
           su.usage_id,
           su.check_in_at,
           ${ELAPSED_MINUTES_SQL} AS elapsed_minutes,
           up.user_pass_id,
           up.remaining_minutes,
           u.user_id,
           u.name     AS user_name,
           u.login_id AS user_login_id
      FROM seats s
      LEFT JOIN seat_usages su ON su.seat_id = s.seat_id AND su.check_out_at IS NULL
      LEFT JOIN user_passes up ON up.user_pass_id = su.user_pass_id
      LEFT JOIN users u        ON u.user_id = up.user_id
     ORDER BY s.pos_y, s.pos_x, s.seat_id
  `);
  return rows;
}

/**
 * 좌석 1개를 seat_id 로 찾습니다.
 * @param {number} seatId
 * @returns {Promise<object|null>}
 */
export async function findById(seatId, db = pool) {
  const [rows] = await db.query(
    'SELECT seat_id, seat_number, pos_x, pos_y, condition_status FROM seats WHERE seat_id = ?',
    [seatId],
  );
  return rows[0] || null;
}

/**
 * 배치도의 특정 칸(pos_x, pos_y)에 이미 놓인 좌석을 찾습니다. (좌석 겹침 방지용)
 * @param {number} posX
 * @param {number} posY
 * @returns {Promise<object|null>}
 */
export async function findByPosition(posX, posY, db = pool) {
  const [rows] = await db.query(
    'SELECT seat_id, seat_number FROM seats WHERE pos_x = ? AND pos_y = ? LIMIT 1',
    [posX, posY],
  );
  return rows[0] || null;
}

/**
 * 새 좌석을 추가하고 seat_id 를 돌려줍니다.
 * seat_number 가 중복이면 UNIQUE 위반(ER_DUP_ENTRY) 에러가 납니다.
 * @param {{ seatNumber: string, posX: number, posY: number, conditionStatus: string }} seat
 * @returns {Promise<number>} seat_id
 */
export async function create({ seatNumber, posX, posY, conditionStatus }, db = pool) {
  const [result] = await db.query(
    'INSERT INTO seats (seat_number, pos_x, pos_y, condition_status) VALUES (?, ?, ?, ?)',
    [seatNumber, posX, posY, conditionStatus],
  );
  return result.insertId;
}

/**
 * 좌석 정보(번호, 위치, 상태)를 수정합니다.
 * @param {number} seatId
 * @param {{ seatNumber: string, posX: number, posY: number, conditionStatus: string }} seat
 * @returns {Promise<number>} 변경된 행 수
 */
export async function update(seatId, { seatNumber, posX, posY, conditionStatus }, db = pool) {
  const [result] = await db.query(
    `UPDATE seats
        SET seat_number = ?, pos_x = ?, pos_y = ?, condition_status = ?
      WHERE seat_id = ?`,
    [seatNumber, posX, posY, conditionStatus, seatId],
  );
  return result.affectedRows;
}

/**
 * 좌석을 삭제합니다.
 * seat_usages 가 이 좌석을 ON DELETE RESTRICT 로 참조하므로,
 * 이용 기록이 한 번이라도 있는 좌석은 ER_ROW_IS_REFERENCED_2 에러가 나며 삭제되지 않습니다.
 * @param {number} seatId
 * @returns {Promise<number>} 삭제된 행 수
 */
export async function deleteById(seatId, db = pool) {
  const [result] = await db.query('DELETE FROM seats WHERE seat_id = ?', [seatId]);
  return result.affectedRows;
}
