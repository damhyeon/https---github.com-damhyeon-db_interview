/**
 * 파일: src/server.js
 * 역할: 백엔드 프로그램의 시작점(entry point)입니다.
 *       1) MySQL 접속을 확인하고  2) app.js 에서 만든 Express 앱을 지정한 포트로 실행합니다.
 *
 * 실행: npm run dev  (코드 수정 시 자동 재시작)  /  npm start
 */
import app from './app.js';
import config from './config/index.js';
import { checkConnection } from './config/db.js';

/**
 * DB 연결을 확인한 뒤 HTTP 서버를 켭니다.
 * DB 연결에 실패해도 서버는 켜 두고, 어떤 설정을 확인해야 하는지 안내 메시지를 출력합니다.
 */
async function startServer() {
  try {
    await checkConnection();
    console.log(`MySQL 연결 성공 (${config.db.user}@${config.db.host}:${config.db.port}/${config.db.database})`);
  } catch (err) {
    console.error('MySQL 연결 실패:', err.message);
    console.error('→ backend/.env 의 DB_USER / DB_PASSWORD / DB_NAME 값을 확인하세요.');
  }

  app.listen(config.port, () => {
    console.log(`API 서버 실행 중: http://localhost:${config.port}/api`);
  });
}

startServer();
