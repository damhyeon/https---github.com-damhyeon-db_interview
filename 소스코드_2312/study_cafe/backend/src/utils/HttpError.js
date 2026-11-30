/**
 * 파일: src/utils/HttpError.js
 * 역할: "HTTP 상태코드 + 사용자에게 보여줄 메시지"를 함께 담는 에러 클래스입니다.
 *
 * 컨트롤러/서비스에서 `throw new HttpError(404, '좌석이 없습니다.')` 처럼 던지면
 * middlewares/errorHandler.js 가 받아서 { message } 형태의 JSON 응답으로 바꿔 줍니다.
 */
export default class HttpError extends Error {
  /**
   * @param {number} status  HTTP 상태코드 (400 잘못된 요청, 401 로그인 필요, 403 권한 없음, 404 없음, 409 충돌)
   * @param {string} message 사용자에게 보여줄 에러 메시지
   */
  constructor(status, message) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}
