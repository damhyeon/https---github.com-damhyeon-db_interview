/**
 * 파일: src/config/db.js
 * 역할: MySQL 연결 풀(pool)을 만들고, 트랜잭션을 쉽게 쓰는 도우미 함수를 제공합니다.
 *
 * - pool: 미리 여러 개의 DB 연결을 만들어 두고 돌려 쓰는 객체. 모델(models)에서 SQL 실행에 사용합니다.
 * - withTransaction: "입실/퇴실/이동"처럼 여러 테이블을 한 번에 바꿔야 할 때,
 *   중간에 실패하면 전부 취소(rollback)되도록 묶어 주는 함수입니다.
 */
import mysql from 'mysql2/promise';
import config from './index.js';

const pool = mysql.createPool({
  ...config.db,
  waitForConnections: true,
  connectionLimit: 10,
  // DATETIME 컬럼을 JS Date 로 바꾸지 않고 'YYYY-MM-DD HH:mm:ss' 문자열 그대로 받습니다. (시간대 혼동 방지)
  dateStrings: true,
  // SUM() 같은 DECIMAL 결과를 문자열이 아닌 숫자로 받습니다.
  decimalNumbers: true,
});

/**
 * 트랜잭션 안에서 work 함수를 실행합니다.
 * - work(conn) 이 정상 종료되면 COMMIT, 에러가 나면 ROLLBACK 합니다.
 * - work 안에서는 반드시 전달받은 conn 으로 SQL 을 실행해야 같은 트랜잭션에 묶입니다.
 * @param {(conn: import('mysql2/promise').PoolConnection) => Promise<any>} work
 * @returns {Promise<any>} work 함수가 돌려준 값
 */
export async function withTransaction(work) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await work(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * 서버 시작 시 DB 에 실제로 접속되는지 확인합니다. 실패하면 에러를 던집니다.
 */
export async function checkConnection() {
  const conn = await pool.getConnection();
  conn.release();
}

export default pool;
