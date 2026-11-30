/**
 * 파일: src/App.jsx
 * 역할: 주소(URL)와 페이지 컴포넌트를 연결하는 "라우트 표"입니다.
 *
 *   /login            로그인 (회원/관리자 탭으로 구분)
 *   /signup           회원가입
 *   /user             [회원] 좌석 선택·입실·퇴실·이동
 *   /user/passes      [회원] 시간권 구매 / 내 시간권
 *   /user/history     [회원] 내 이용 내역
 *   /admin            [관리자] 대시보드 (실시간 좌석 현황)
 *   /admin/seats      [관리자] 좌석 관리
 *   /admin/products   [관리자] 시간권 상품 관리
 *   /admin/users      [관리자] 회원 관리
 *   /admin/usages     [관리자] 전체 이용 내역
 *
 * ProtectedRoute 가 로그인 여부와 역할(user/admin)을 검사해서,
 * 회원은 /admin 에, 관리자는 /user 에 들어갈 수 없게 막습니다.
 */
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import UserLayout from './layouts/UserLayout.jsx';
import AdminLayout from './layouts/AdminLayout.jsx';

import LoginPage from './pages/LoginPage.jsx';
import SignupPage from './pages/SignupPage.jsx';

import SeatsPage from './pages/user/SeatsPage.jsx';
import PassesPage from './pages/user/PassesPage.jsx';
import HistoryPage from './pages/user/HistoryPage.jsx';

import DashboardPage from './pages/admin/DashboardPage.jsx';
import SeatManagePage from './pages/admin/SeatManagePage.jsx';
import ProductManagePage from './pages/admin/ProductManagePage.jsx';
import UserManagePage from './pages/admin/UserManagePage.jsx';
import UsageHistoryPage from './pages/admin/UsageHistoryPage.jsx';

/**
 * 주소 "/" 로 들어왔을 때 로그인 상태에 맞는 첫 화면으로 보내 줍니다.
 */
function HomeRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'admin' ? '/admin' : '/user'} replace />;
}

/**
 * 앱 전체의 라우트 구성. 중첩 라우트(<Route> 안의 <Route>)는 Layout 의 <Outlet /> 자리에 그려집니다.
 */
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />

      {/* 회원 전용 화면 */}
      <Route
        path="/user"
        element={
          <ProtectedRoute role="user">
            <UserLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<SeatsPage />} />
        <Route path="passes" element={<PassesPage />} />
        <Route path="history" element={<HistoryPage />} />
      </Route>

      {/* 관리자 전용 화면 */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute role="admin">
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="seats" element={<SeatManagePage />} />
        <Route path="products" element={<ProductManagePage />} />
        <Route path="users" element={<UserManagePage />} />
        <Route path="usages" element={<UsageHistoryPage />} />
      </Route>

      {/* 그 밖의 주소는 첫 화면으로 */}
      <Route path="*" element={<HomeRedirect />} />
    </Routes>
  );
}
