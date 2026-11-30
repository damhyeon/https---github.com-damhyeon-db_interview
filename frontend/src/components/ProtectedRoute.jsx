/**
 * 파일: src/components/ProtectedRoute.jsx
 * 역할: 로그인 + 역할(role) 검사를 통과해야만 안쪽 화면을 보여주는 "문지기" 컴포넌트입니다.
 *
 *   <ProtectedRoute role="admin"> ... </ProtectedRoute>
 *    - 로그인 안 함        → /login 으로 이동
 *    - 역할이 다름          → 자기 역할의 첫 화면으로 이동 (회원이 /admin 접근 시 /user 로)
 *    - 통과                → children 을 그대로 보여줌
 *
 * ※ 화면만 막는 것이고, 진짜 보안은 백엔드의 requireRole 미들웨어가 담당합니다.
 */
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

/**
 * @param {{ role: 'user'|'admin', children: React.ReactNode }} props
 */
export default function ProtectedRoute({ role, children }) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (user.role !== role) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/user'} replace />;
  }
  return children;
}
