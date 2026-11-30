/**
 * 파일: src/app.js
 * 역할: Express 앱을 만들고 "미들웨어 → 라우터 → 에러 처리" 순서로 조립합니다.
 *       (서버를 실제로 켜는 일은 server.js 가 담당합니다.)
 *
 * 요청 하나가 지나가는 순서:
 *   1. express.json()    : 요청 body 의 JSON 을 req.body 객체로 변환
 *   2. requestLogger     : 터미널에 요청 기록
 *   3. /api 라우터        : 주소에 맞는 컨트롤러 함수 실행 (routes/index.js)
 *   4. notFoundHandler   : 어떤 라우터에도 안 걸린 요청 → 404
 *   5. errorHandler      : 위 과정에서 발생한 에러 → JSON 에러 응답
 */
import express from 'express';
import apiRouter from './routes/index.js';
import { requestLogger } from './middlewares/requestLogger.js';
import { notFoundHandler, errorHandler } from './middlewares/errorHandler.js';

const app = express();

app.use(express.json());
app.use(requestLogger);

app.use('/api', apiRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
