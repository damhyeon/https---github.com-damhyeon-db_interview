/**
 * 파일: src/controllers/authController.js
 * 역할: 회원가입, 회원 로그인, 관리자 로그인, 내 정보 조회 요청을 처리합니다.
 *
 * 로그인 흐름
 *  1. users(또는 admins) 테이블에서 login_id 로 계정을 찾고
 *  2. 입력한 비밀번호와 password_hash 를 bcrypt 로 비교한 뒤
 *  3. 맞으면 role('user' 또는 'admin')이 담긴 토큰(JWT)을 만들어 돌려줍니다.
 *  프론트엔드는 이 role 을 보고 회원 화면 / 관리자 화면으로 이동합니다.
 */
import bcrypt from 'bcryptjs';
import HttpError from '../utils/HttpError.js';
import { signToken } from '../utils/token.js';
import { requireText } from '../utils/validate.js';
import * as userModel from '../models/userModel.js';
import * as adminModel from '../models/adminModel.js';

// 비밀번호 해시 계산 강도 (숫자가 클수록 안전하지만 느려짐)
const BCRYPT_ROUNDS = 10;

/**
 * 로그인 요청 body 에서 아이디/비밀번호를 꺼내 검사합니다.
 * @param {object} body req.body
 */
function readLoginBody(body) {
  const loginId = requireText(body.login_id, '아이디', { max: 50 });
  if (typeof body.password !== 'string' || body.password === '') {
    throw new HttpError(400, '비밀번호 값을 입력해 주세요.');
  }
  return { loginId, password: body.password };
}

/**
 * POST /api/auth/signup  — 일반 회원 가입
 * body: { login_id, password, name }
 */
export async function signup(req, res) {
  const body = req.body || {};
  const loginId = requireText(body.login_id, '아이디', { min: 4, max: 50 });
  const name = requireText(body.name, '이름', { max: 50 });
  if (typeof body.password !== 'string' || body.password.length < 4) {
    throw new HttpError(400, '비밀번호는 4자 이상으로 입력해 주세요.');
  }

  if (await userModel.findByLoginId(loginId)) {
    throw new HttpError(409, '이미 사용 중인 아이디입니다.');
  }

  // 비밀번호는 원문 그대로 저장하지 않고 bcrypt 해시로 바꿔서 password_hash 에 저장합니다.
  const passwordHash = await bcrypt.hash(body.password, BCRYPT_ROUNDS);
  const userId = await userModel.create({ loginId, passwordHash, name });

  res.status(201).json({ message: '회원가입이 완료되었습니다.', user_id: userId });
}

/**
 * POST /api/auth/login/user  — 일반 회원 로그인 (users 테이블)
 * body: { login_id, password }
 * 응답: { token, user: { id, role: 'user', login_id, name } }
 */
export async function loginUser(req, res) {
  const { loginId, password } = readLoginBody(req.body || {});

  const user = await userModel.findByLoginId(loginId);
  const isMatch = user ? await bcrypt.compare(password, user.password_hash) : false;
  if (!isMatch) {
    throw new HttpError(401, '아이디 또는 비밀번호가 올바르지 않습니다.');
  }

  const profile = { id: user.user_id, role: 'user', login_id: user.login_id, name: user.name };
  res.json({ token: signToken(profile), user: profile });
}

/**
 * POST /api/auth/login/admin  — 관리자 로그인 (admins 테이블)
 * body: { login_id, password }
 * 응답: { token, user: { id, role: 'admin', login_id, name } }
 */
export async function loginAdmin(req, res) {
  const { loginId, password } = readLoginBody(req.body || {});

  const admin = await adminModel.findByLoginId(loginId);
  const isMatch = admin ? await bcrypt.compare(password, admin.password_hash) : false;
  if (!isMatch) {
    throw new HttpError(401, '관리자 아이디 또는 비밀번호가 올바르지 않습니다.');
  }

  // admins 테이블에는 name 컬럼이 없어서, 화면 표시용 이름은 login_id 로 대신합니다.
  const profile = { id: admin.admin_id, role: 'admin', login_id: admin.login_id, name: admin.login_id };
  res.json({ token: signToken(profile), user: profile });
}

/**
 * GET /api/auth/me  — 지금 로그인한 계정 정보 조회 (토큰 필요)
 * 토큰의 role 에 따라 users 또는 admins 테이블에서 최신 정보를 읽어 옵니다.
 */
export async function getMe(req, res) {
  const { id, role } = req.auth;

  if (role === 'admin') {
    const admin = await adminModel.findById(id);
    if (!admin) throw new HttpError(404, '관리자 계정을 찾을 수 없습니다.');
    return res.json({ id: admin.admin_id, role, login_id: admin.login_id, name: admin.login_id });
  }

  const user = await userModel.findById(id);
  if (!user) throw new HttpError(404, '회원 정보를 찾을 수 없습니다.');
  return res.json({ id: user.user_id, role, login_id: user.login_id, name: user.name });
}
