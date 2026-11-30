/**
 * 파일: src/pages/LoginPage.jsx
 * 역할: 로그인 화면입니다. 위쪽 탭으로 "회원 로그인 / 관리자 로그인"을 고릅니다.
 *
 *  - 회원 탭   → POST /api/auth/login/user  (users 테이블 확인) → 성공 시 /user 로 이동
 *  - 관리자 탭 → POST /api/auth/login/admin (admins 테이블 확인) → 성공 시 /admin 으로 이동
 */
import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const ROLE_TABS = [
  { role: 'user', label: '회원' },
  { role: 'admin', label: '관리자' },
];

/**
 * 로그인 페이지
 */
export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [role, setRole] = useState('user');
  // 회원가입 직후라면 가입한 아이디를 미리 채워 둡니다.
  const [loginId, setLoginId] = useState(location.state?.loginId || '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // 이미 로그인한 상태로 /login 에 오면 자기 화면으로 보냅니다.
  if (user) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/user'} replace />;
  }

  /**
   * 탭을 바꾸면 입력값과 에러를 비웁니다.
   * @param {'user'|'admin'} nextRole
   */
  function changeRole(nextRole) {
    setRole(nextRole);
    setError('');
    setPassword('');
  }

  /**
   * 로그인 버튼(폼 제출) 처리: 로그인 성공 시 역할에 맞는 첫 화면으로 이동합니다.
   * @param {React.FormEvent} event
   */
  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const loggedInUser = await login(role, loginId.trim(), password);
      navigate(loggedInUser.role === 'admin' ? '/admin' : '/user', { replace: true });
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-hero" aria-hidden="true">
        <div className="auth-hero__seats">
          {/* 장식용 미니 좌석 배치도: 불 켜진 자리 = 누군가 공부 중 */}
          {['lit', '', 'lit', '', 'lit', 'lit', '', '', 'lit'].map((state, index) => (
            <span key={index} className={`mini-seat ${state ? 'mini-seat--lit' : ''}`} style={{ '--i': index }} />
          ))}
        </div>
        <p className="auth-hero__title">스터디카페</p>
        <p className="auth-hero__text">빈 자리를 확인하고, 바로 입실하세요.</p>
      </section>

      <section className="auth-card">
        <div className="role-switch" role="tablist" aria-label="로그인 종류">
          {ROLE_TABS.map((tab) => (
            <button
              key={tab.role}
              type="button"
              role="tab"
              aria-selected={role === tab.role}
              className={`role-switch__tab ${role === tab.role ? 'is-active' : ''}`}
              onClick={() => changeRole(tab.role)}
            >
              {tab.label} 로그인
            </button>
          ))}
        </div>

        <h1 className="auth-card__title">{role === 'admin' ? '관리자 로그인' : '회원 로그인'}</h1>
        <p className="auth-card__desc">
          {role === 'admin'
            ? '좌석, 시간권 상품, 회원을 관리합니다.'
            : '좌석을 고르고 입실·퇴실·좌석 이동을 할 수 있습니다.'}
        </p>

        {location.state?.signedUp && role === 'user' && (
          <p className="notice notice--success">회원가입이 완료되었습니다. 로그인해 주세요.</p>
        )}

        <form className="form" onSubmit={handleSubmit}>
          <label className="field">
            <span className="field__label">아이디</span>
            <input
              className="input"
              value={loginId}
              onChange={(e) => setLoginId(e.target.value)}
              autoComplete="username"
              required
            />
          </label>
          <label className="field">
            <span className="field__label">비밀번호</span>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </label>

          {error && <p className="field-error" role="alert">{error}</p>}

          <button type="submit" className={`btn btn--block ${role === 'admin' ? 'btn--dark' : 'btn--primary'}`} disabled={submitting}>
            {submitting ? '로그인 중…' : '로그인'}
          </button>
        </form>

        {role === 'user' ? (
          <p className="auth-card__foot">
            처음 오셨나요? <Link to="/signup">회원가입</Link>
          </p>
        ) : (
          <p className="auth-card__foot">관리자 계정은 DB 의 admins 테이블에 등록된 계정만 사용할 수 있습니다.</p>
        )}
      </section>
    </div>
  );
}
