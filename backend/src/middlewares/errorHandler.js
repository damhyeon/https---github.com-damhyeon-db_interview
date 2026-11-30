/**
 * 파일: src/middlewares/errorHandler.js
 * 역할: 서버에서 발생한 모든 에러를 한곳에서 받아 { message } 형태의 JSON 응답으로 바꿔 줍니다.
 *
 * Express 5 에서는 async 컨트롤러에서 throw 한 에러도 자동으로 여기까지 전달됩니다.
 * 그래서 컨트롤러마다 try/catch 를 쓰지 않아도 됩니다.
 */
import HttpError from '../utils/HttpError.js';

/**
 * 어떤 라우트에도 걸리지 않은 요청(없는 주소)을 404 에러로 만듭니다.
 */
export function notFoundHandler(req, res, next) {
  next(new HttpError(404, `요청한 API 를 찾을 수 없습니다: ${req.method} ${req.originalUrl}`));
}

/**
 * 에러 종류에 따라 알맞은 상태코드와 메시지로 응답합니다.
 * (Express 는 인자가 4개인 함수를 "에러 처리 미들웨어"로 인식하므로 next 를 지우면 안 됩니다.)
 */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  // 1) 우리가 직접 던진 HttpError → 그대로 응답
  if (err instanceof HttpError) {
    return res.status(err.status).json({ message: err.message });
  }

  // 2) 요청 body 의 JSON 형식이 잘못된 경우
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: '요청 데이터(JSON) 형식이 올바르지 않습니다.' });
  }

  // 3) MySQL 제약조건(UNIQUE, FOREIGN KEY, CHECK) 위반
  switch (err.code) {
    case 'ER_DUP_ENTRY': // UNIQUE 중복 (login_id, seat_number, 좌석당 이용 중 1건 함수 인덱스 등)
      return res.status(409).json({ message: '이미 존재하는 값입니다. (중복)' });
    case 'ER_ROW_IS_REFERENCED_2': // ON DELETE RESTRICT 때문에 삭제 불가
      return res.status(409).json({ message: '다른 데이터에서 사용 중이라 삭제할 수 없습니다.' });
    case 'ER_NO_REFERENCED_ROW_2': // 존재하지 않는 외래키 값
      return res.status(400).json({ message: '참조하는 데이터가 존재하지 않습니다.' });
    case 'ER_CHECK_CONSTRAINT_VIOLATED': // CHECK 제약조건 위반 (예: price < 0)
      return res.status(400).json({ message: '입력값이 허용 범위를 벗어났습니다.' });
    case 'ECONNREFUSED':
    case 'ER_ACCESS_DENIED_ERROR':
    case 'ER_BAD_DB_ERROR':
      console.error('[DB 연결 오류]', err.message);
      return res.status(500).json({ message: '데이터베이스에 연결할 수 없습니다. backend/.env 의 DB 설정을 확인하세요.' });
    default:
      break;
  }

  // 4) 그 밖의 예상하지 못한 에러 → 콘솔에 자세히 찍고, 사용자에게는 간단히 알림
  console.error(err);
  return res.status(500).json({ message: '서버 내부 오류가 발생했습니다.' });
}
