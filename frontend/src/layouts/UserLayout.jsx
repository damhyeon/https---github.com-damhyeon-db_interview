/**
 * 파일: src/layouts/UserLayout.jsx
 * 역할: 회원 화면의 공통 틀입니다. 위에는 회원용 메뉴 헤더, 아래 <Outlet /> 자리에 각 페이지가 그려집니다.
 *       (App.jsx 의 /user 하위 라우트들이 Outlet 에 들어감)
 */
import { Outlet } from 'react-router-dom';
import AppHeader from '../components/AppHeader.jsx';

const USER_LINKS = [
  { to: '/user', label: '좌석', end: true },
  { to: '/user/passes', label: '시간권' },
  { to: '/user/history', label: '이용 내역' },
];

/**
 * 회원 레이아웃
 */
export default function UserLayout() {
  return (
    <div className="app-shell">
      <AppHeader links={USER_LINKS} roleLabel="회원" />
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
