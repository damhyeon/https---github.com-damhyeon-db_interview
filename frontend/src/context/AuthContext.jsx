/**
 * 파일: src/context/AuthContext.jsx
 * 역할: "지금 누가 로그인했는지"를 앱 전체에서 공유하는 React Context 입니다.
 *
 * 사용법 (아무 컴포넌트에서나)
 *   const { user, login, logout } = useAuth();
 *   user        → { id, role: 'user'|'admin', login_id, name } 또는 로그아웃 상태면 null
 *   login(...)  → 로그인 API 호출 + 토큰 저장 + user 상태 변경
 *   logout()    → 저장된 토큰 삭제 + user 를 null 로
 */
import { createContext, useContext, useState } from 'react';
import * as authApi from '../api/authApi.js';
import { getStoredUser, saveAuth, clearAuth } from '../utils/authStorage.js';

const AuthContext = createContext(null);

/**
 * 하위 컴포넌트 전체에 로그인 상태를 제공하는 컴포넌트입니다. (main.jsx 에서 App 을 감쌈)
 */
export function AuthProvider({ children }) {
  // 새로고침해도 로그인이 유지되도록 localStorage 에 저장된 사용자로 시작합니다.
  const [user, setUser] = useState(() => getStoredUser());

  /**
   * 로그인합니다. 성공하면 사용자 정보를 돌려주고, 실패하면 에러를 던집니다.
   * @param {'user'|'admin'} role 로그인 화면에서 고른 탭
   * @param {string} loginId
   * @param {string} password
   */
  async function login(role, loginId, password) {
    const { token, user: loggedInUser } = await authApi.login(role, loginId, password);
    saveAuth(token, loggedInUser);
    setUser(loggedInUser);
    return loggedInUser;
  }

  /**
   * 로그아웃합니다.
   */
  function logout() {
    clearAuth();
    setUser(null);
  }

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
}

/**
 * 로그인 상태를 꺼내 쓰는 훅(hook)입니다.
 * @returns {{ user: object|null, login: Function, logout: Function }}
 */
export function useAuth() {
  return useContext(AuthContext);
}
