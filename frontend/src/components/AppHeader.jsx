/**
 * 파일: src/components/AppHeader.jsx
 * 역할: 화면 맨 위의 공통 헤더(로고, 메뉴, 로그인한 사람 이름, 로그아웃 버튼)입니다.
 *       회원 화면과 관리자 화면이 메뉴(links)만 다르게 넘겨서 함께 사용합니다.
 */
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

/**
 * @param {{ links: { to: string, label: string, end?: boolean }[], roleLabel: string }} props
 *   links     : 메뉴 목록 (end=true 이면 정확히 그 주소일 때만 활성 표시)
 *   roleLabel : '회원' 또는 '관리자' 표시
 */
export default function AppHeader({ links, roleLabel }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  /** 로그아웃 후 로그인 화면으로 이동합니다. */
  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <header className="app-header">
      <div className="app-header__inner">
        <div className="brand">
          <span className="brand__mark" aria-hidden="true" />
          <span className="brand__name">스터디카페</span>
          <span className={`role-tag role-tag--${user?.role}`}>{roleLabel}</span>
        </div>

        <nav className="app-nav" aria-label="주요 메뉴">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className="app-nav__link">
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="app-header__user">
          <span className="app-header__name">{user?.name}님</span>
          <button type="button" className="btn btn--ghost btn--sm" onClick={handleLogout}>
            로그아웃
          </button>
        </div>
      </div>
    </header>
  );
}
