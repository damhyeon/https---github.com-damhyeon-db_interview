/**
 * 파일: scripts/initSamplePasswords.js
 * 역할: schema.sql 샘플 데이터의 password_hash('hashed_admin_pw' 같은 임시 문자열)를
 *       실제로 로그인 가능한 bcrypt 해시로 바꿔 주는 1회용 스크립트입니다.
 *
 * 실행: backend 폴더에서  npm run init-passwords
 *
 * 바뀌는 계정 (이미 bcrypt 해시로 바뀐 계정은 건드리지 않으므로 여러 번 실행해도 안전합니다)
 *   관리자  admin / 1234
 *   회원    user1 / user1234
 *   회원    user2 / user1234
 */
import bcrypt from 'bcryptjs';
import pool from '../src/config/db.js';

const SAMPLE_ACCOUNTS = [
  { table: 'admins', loginId: 'admin', password: '1234' },
  { table: 'users', loginId: 'user1', password: 'user1234' },
  { table: 'users', loginId: 'user2', password: 'user1234' },
];

/**
 * 샘플 계정마다 비밀번호를 bcrypt 로 해시해서 password_hash 를 업데이트합니다.
 * bcrypt 해시는 항상 '$2' 로 시작하므로, 그렇지 않은 (임시 문자열) 계정만 바꿉니다.
 */
async function main() {
  for (const account of SAMPLE_ACCOUNTS) {
    const hash = await bcrypt.hash(account.password, 10);
    // 테이블 이름은 위 목록의 고정값이라 문자열로 넣어도 안전합니다.
    const [result] = await pool.query(
      `UPDATE ${account.table} SET password_hash = ? WHERE login_id = ? AND password_hash NOT LIKE '$2%'`,
      [hash, account.loginId],
    );
    const status = result.affectedRows > 0 ? '변경 완료' : '건너뜀(계정 없음 또는 이미 해시됨)';
    console.log(`[${account.table}] ${account.loginId} → ${status}`);
  }
  console.log('\n로그인 정보: 관리자 admin / 1234, 회원 user1·user2 / user1234');
}

main()
  .catch((err) => {
    console.error('비밀번호 초기화 실패:', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
