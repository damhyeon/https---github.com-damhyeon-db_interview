/**
 * 파일: src/layouts/AdminLayout.jsx
 * 역할: 관리자 화면의 공통 틀입니다. 위에는 관리자용 메뉴 헤더, 아래 <Outlet /> 자리에 각 페이지가 그려집니다.
 *       (App.jsx 의 /admin 하위 라우트들이 Outlet 에 들어감)
 */
import { Outlet } from 'react-router-dom';
import AppHeader from '../components/AppHeader.jsx';

const ADMIN_LINKS = [
  { to: '/admin', label: '현황', end: true },
  { to: '/admin/seats', label: '좌석 관리' },
  { to: '/admin/products', label: '시간권 상품' },
  { to: '/admin/users', label: '회원' },
  { to: '/admin/usages', label: '이용 내역' },
];

/**
 * 관리자 레이아웃
 */
export default function AdminLayout() {
  return (
    <div className="app-shell app-shell--admin">
      <AppHeader links={ADMIN_LINKS} roleLabel="관리자" />
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
