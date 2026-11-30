/**
 * 파일: src/main.jsx
 * 역할: React 앱의 시작점(entry point)입니다. index.html 의 <div id="root"> 에 앱을 그립니다.
 *
 * 감싸는 순서 (바깥 → 안쪽)
 *  - BrowserRouter : 주소(URL)에 따라 다른 페이지를 보여주는 라우팅 기능 제공
 *  - AuthProvider  : "누가 로그인했는지"를 모든 화면에서 꺼내 쓸 수 있게 공유
 *  - App           : 실제 페이지 목록(라우트 표)
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import App from './App.jsx';
import './styles/global.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
