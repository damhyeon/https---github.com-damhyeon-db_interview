/**
 * 파일: src/middlewares/requestLogger.js
 * 역할: 들어온 요청을 터미널에 한 줄씩 기록합니다. (공부할 때 "어떤 API 가 호출됐는지" 보기 쉽게)
 *       예) POST /api/usages/check-in → 201 (12ms)
 */

/**
 * 응답이 끝나는 시점(finish)에 메서드, 주소, 상태코드, 걸린 시간을 출력합니다.
 */
export function requestLogger(req, res, next) {
  const startedAt = Date.now();
  res.on('finish', () => {
    console.log(`${req.method} ${req.originalUrl} → ${res.statusCode} (${Date.now() - startedAt}ms)`);
  });
  next();
}
