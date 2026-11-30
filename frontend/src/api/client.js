/**
 * 파일: src/api/client.js
 * 역할: 백엔드 API 를 호출하는 공통 함수입니다. 다른 api/*.js 파일은 아래의 http 도우미를 가져다 씁니다.
 *
 *  - 주소 앞에 '/api' 를 붙입니다. (vite.config.js 의 proxy 가 백엔드 4000번 포트로 전달)
 *  - 로그인 토큰이 있으면 Authorization 헤더에 자동으로 넣습니다.
 *  - 응답이 실패(4xx, 5xx)면 서버가 보낸 message 로 Error 를 던집니다.
 *    → 화면에서는 try/catch 로 받아서 err.message 를 보여주기만 하면 됩니다.
 */
import { getToken, clearAuth } from '../utils/authStorage.js';

/**
 * API 요청을 보내고 JSON 응답을 돌려줍니다. (이 파일 안에서 http 도우미만 사용합니다)
 * @param {string} path '/seats' 처럼 /api 뒤의 주소
 * @param {{ method?: string, body?: object }} [options]
 * @returns {Promise<any>} 응답 JSON
 */
async function request(path, { method = 'GET', body } = {}) {
  const token = getToken();
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('서버에 연결할 수 없습니다. 인터넷 연결이나 백엔드 서버 실행 여부를 확인하세요.');
  }

  // 응답 본문을 JSON 으로 읽습니다. (본문이 비어 있거나 JSON 이 아니면 null)
  const data = await response.json().catch(() => null);

  // 토큰이 만료/위조되어 401 이 오면 저장된 로그인 정보를 지우고 로그인 화면으로 보냅니다.
  if (response.status === 401 && token) {
    clearAuth();
    window.location.href = '/login';
  }

  if (!response.ok) {
    if (!data) throw new Error(`백엔드 서버가 응답하지 않습니다. (${response.status}) backend 폴더에서 npm run dev 를 실행했는지 확인하세요.`);
    throw new Error(data.message || `요청에 실패했습니다. (${response.status})`);
  }
  return data;
}

/** GET/POST/PUT/DELETE 를 짧게 쓰기 위한 도우미 */
export const http = {
  get: (path) => request(path),
  post: (path, body = {}) => request(path, { method: 'POST', body }),
  put: (path, body = {}) => request(path, { method: 'PUT', body }),
  delete: (path) => request(path, { method: 'DELETE' }),
};
