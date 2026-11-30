/**
 * 파일: src/models/productModel.js
 * 역할: products 테이블(시간권 상품)에 대한 SQL 을 모아 둔 모델입니다.
 *       사용 컬럼: product_id, name, provide_minutes, price
 *
 * 예) '10시간권' / provide_minutes = 600 / price = 12000
 */
import pool from '../config/db.js';

/**
 * 전체 상품 목록을 제공 시간 순으로 가져옵니다.
 * @returns {Promise<object[]>}
 */
export async function findAll(db = pool) {
  const [rows] = await db.query(
    'SELECT product_id, name, provide_minutes, price FROM products ORDER BY provide_minutes, product_id',
  );
  return rows;
}

/**
 * 상품 1개를 product_id 로 찾습니다.
 * @param {number} productId
 * @returns {Promise<object|null>}
 */
export async function findById(productId, db = pool) {
  const [rows] = await db.query(
    'SELECT product_id, name, provide_minutes, price FROM products WHERE product_id = ?',
    [productId],
  );
  return rows[0] || null;
}

/**
 * 새 상품을 추가하고 product_id 를 돌려줍니다.
 * provide_minutes <= 0 이거나 price < 0 이면 CHECK 제약조건 에러가 납니다.
 * @param {{ name: string, provideMinutes: number, price: number }} product
 * @returns {Promise<number>} product_id
 */
export async function create({ name, provideMinutes, price }, db = pool) {
  const [result] = await db.query(
    'INSERT INTO products (name, provide_minutes, price) VALUES (?, ?, ?)',
    [name, provideMinutes, price],
  );
  return result.insertId;
}

/**
 * 상품 정보를 수정합니다.
 * 이미 판매된 시간권(user_passes)의 남은 시간은 바뀌지 않습니다. (구매 시점에 복사해 두었기 때문)
 * @param {number} productId
 * @param {{ name: string, provideMinutes: number, price: number }} product
 * @returns {Promise<number>} 변경된 행 수
 */
export async function update(productId, { name, provideMinutes, price }, db = pool) {
  const [result] = await db.query(
    'UPDATE products SET name = ?, provide_minutes = ?, price = ? WHERE product_id = ?',
    [name, provideMinutes, price, productId],
  );
  return result.affectedRows;
}

/**
 * 상품을 삭제합니다.
 * user_passes 가 ON DELETE RESTRICT 로 참조하므로, 한 번이라도 판매된 상품은 삭제되지 않습니다.
 * @param {number} productId
 * @returns {Promise<number>} 삭제된 행 수
 */
export async function deleteById(productId, db = pool) {
  const [result] = await db.query('DELETE FROM products WHERE product_id = ?', [productId]);
  return result.affectedRows;
}
