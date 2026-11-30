/**
 * 파일: scripts/createAdmin.js
 * 역할: 관리자 계정을 새로 추가하는 스크립트입니다.
 *       관리자는 화면에서 가입할 수 없고, 비밀번호는 bcrypt 해시로 저장해야 해서
 *       SQL 로 직접 INSERT 하는 대신 이 스크립트를 사용합니다.
 *
 * 실행: backend 폴더에서
 *   npm run create-admin -- <아이디> <비밀번호>
 *   예) npm run create-admin -- manager mypassword
 */
import bcrypt from 'bcryptjs';
import pool from '../src/config/db.js';
import * as adminModel from '../src/models/adminModel.js';

/**
 * 명령줄에서 받은 아이디/비밀번호를 검사한 뒤, 비밀번호를 해시해서 admins 테이블에 추가합니다.
 * 문제가 있으면 안내 메시지를 출력하고 종료 코드 1 로 끝냅니다.
 */
async function main() {
  const [loginId, password] = process.argv.slice(2);

  if (!loginId || !password) {
    console.log('사용법: npm run create-admin -- <아이디> <비밀번호>');
    process.exitCode = 1;
    return;
  }
  if (loginId.length > 50) {
    console.log('아이디는 50자 이하로 입력해 주세요. (admins.login_id 는 VARCHAR(50))');
    process.exitCode = 1;
    return;
  }
  if (password.length < 4) {
    console.log('비밀번호는 4자 이상으로 입력해 주세요.');
    process.exitCode = 1;
    return;
  }

  if (await adminModel.findByLoginId(loginId)) {
    console.log(`이미 존재하는 관리자 아이디입니다: ${loginId}`);
    process.exitCode = 1;
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const adminId = await adminModel.create({ loginId, passwordHash });
  console.log(`관리자 계정을 추가했습니다. (admin_id=${adminId}, login_id=${loginId})`);
}

main()
  .catch((err) => {
    console.error('관리자 추가 실패:', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
