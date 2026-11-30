/**
 * 파일: vite.config.js
 * 역할: Vite(React 개발 서버/빌드 도구) 설정입니다.
 *
 * proxy 설정이 중요합니다.
 *  - React 화면은 http://localhost:5173 에서, API 서버는 http://localhost:4000 에서 실행됩니다.
 *  - 화면 코드에서 fetch('/api/...') 로 요청하면, Vite 가 그 요청을 4000번 포트(백엔드)로 대신 전달합니다.
 *  - 덕분에 주소를 하드코딩하지 않아도 되고, CORS 설정도 필요 없습니다.
 */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },
});
