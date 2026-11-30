/**
 * 파일: src/models/dashboardModel.js
 * 역할: 관리자 대시보드에 보여줄 통계(좌석 현황, 회원 수, 매출 등)를 한 번에 계산하는 SQL 입니다.
 *       여러 테이블(seats, seat_usages, users, user_passes, products)을 읽기만 합니다.
 */
import pool from '../config/db.js';

/**
 * 대시보드 요약 숫자들을 가져옵니다.
 *  - 매출은 "판매된 시간권(user_passes) × 상품 가격(products.price)" 으로 계산합니다.
 *    (스키마에 결제 금액 컬럼이 따로 없어서, 상품 가격을 바꾸면 과거 매출 합계도 같이 바뀝니다.)
 * @returns {Promise<object>}
 */
export async function getSummary(db = pool) {
  const [rows] = await db.query(`
    SELECT
      (SELECT COUNT(*) FROM seats)                                           AS total_seats,
      (SELECT COUNT(*) FROM seats WHERE condition_status = 'NORMAL')         AS normal_seats,
      (SELECT COUNT(*) FROM seats WHERE condition_status = 'MAINTENANCE')    AS maintenance_seats,
      (SELECT COUNT(*) FROM seats WHERE condition_status = 'DISABLED')       AS disabled_seats,
      (SELECT COUNT(*) FROM seat_usages WHERE check_out_at IS NULL)          AS active_usages,
      (SELECT COUNT(*) FROM users)                                           AS total_users,
      (SELECT COUNT(*) FROM user_passes)                                     AS total_passes_sold,
      (SELECT COALESCE(SUM(p.price), 0)
         FROM user_passes up JOIN products p ON p.product_id = up.product_id) AS total_sales,
      (SELECT COALESCE(SUM(p.price), 0)
         FROM user_passes up JOIN products p ON p.product_id = up.product_id
        WHERE DATE(up.created_at) = CURDATE())                               AS today_sales,
      (SELECT COUNT(*) FROM seat_usages WHERE DATE(check_in_at) = CURDATE()) AS today_check_ins
  `);
  return rows[0];
}
