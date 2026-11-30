/**
 * 파일: src/pages/SignupPage.jsx
 * 역할: 일반 회원 가입 화면입니다. (POST /api/auth/signup → users 테이블에 저장)
 *       관리자 계정은 화면에서 만들 수 없습니다.
 */
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as authApi from '../api/authApi.js';

const INITIAL_FORM = { login_id: '', password: '', passwordConfirm: '', name: '' };

/**
 * 회원가입 페이지
 */
export default function SignupPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  /**
   * 입력칸 값이 바뀔 때 form 상태의 해당 항목만 바꿉니다. (input 의 name 속성 = form 의 key)
   * @param {React.ChangeEvent<HTMLInputElement>} event
   */
  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  /**
   * 가입 버튼 처리: 비밀번호 확인 후 가입 API 를 호출하고, 성공하면 로그인 화면으로 이동합니다.
   * @param {React.FormEvent} event
   */
  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (form.password !== form.passwordConfirm) {
      setError('비밀번호 확인이 일치하지 않습니다.');
      return;
    }

    setSubmitting(true);
    try {
      await authApi.signup({ login_id: form.login_id.trim(), password: form.password, name: form.name.trim() });
      navigate('/login', { replace: true, state: { signedUp: true, loginId: form.login_id.trim() } });
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page auth-page--single">
      <section className="auth-card">
        <h1 className="auth-card__title">회원가입</h1>
        <p className="auth-card__desc">가입 후 시간권을 구매하면 바로 좌석을 이용할 수 있습니다.</p>

        <form className="form" onSubmit={handleSubmit}>
          <label className="field">
            <span className="field__label">이름</span>
            <input className="input" name="name" value={form.name} onChange={handleChange} maxLength={50} autoComplete="name" required />
          </label>
          <label className="field">
            <span className="field__label">아이디</span>
            <input className="input" name="login_id" value={form.login_id} onChange={handleChange} minLength={4} maxLength={50} autoComplete="username" required />
            <span className="field__hint">4~50자</span>
          </label>
          <label className="field">
            <span className="field__label">비밀번호</span>
            <input className="input" type="password" name="password" value={form.password} onChange={handleChange} minLength={4} autoComplete="new-password" required />
            <span className="field__hint">4자 이상</span>
          </label>
          <label className="field">
            <span className="field__label">비밀번호 확인</span>
            <input className="input" type="password" name="passwordConfirm" value={form.passwordConfirm} onChange={handleChange} autoComplete="new-password" required />
          </label>

          {error && <p className="field-error" role="alert">{error}</p>}

          <button type="submit" className="btn btn--primary btn--block" disabled={submitting}>
            {submitting ? '가입 중…' : '가입하기'}
          </button>
        </form>

        <p className="auth-card__foot">
          이미 계정이 있나요? <Link to="/login">로그인</Link>
        </p>
      </section>
    </div>
  );
}
