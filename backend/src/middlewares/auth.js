/**
 * 파일: src/middlewares/auth.js
 * 역할: 로그인 여부와 권한(회원/관리자)을 검사하는 미들웨어입니다.
 *
 * 사용 예 (routes 파일에서):
 *   router.get('/me', requireAuth, controller.getMe);                 // 로그인한 사람만
 *   router.use(requireAuth, requireRole('admin'));                     // 관리자만
 *
 * 프론트엔드는 요청 헤더에 `Authorization: Bearer <토큰>` 을 넣어서 보냅니다.
 */
import HttpError from '../utils/HttpError.js';
import { verifyToken } from '../utils/token.js';

/**
 * 요청 헤더의 토큰을 검사해서, 통과하면 req.auth 에 로그인 정보를 넣어 줍니다.
 * 이후 컨트롤러에서는 req.auth.id, req.auth.role 로 "누가 요청했는지" 알 수 있습니다.
 */
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(new HttpError(401, '로그인이 필요합니다.'));
  }

  try {
    req.auth = verifyToken(token); // { id, role, login_id, name }
    return next();
  } catch {
    return next(new HttpError(401, '로그인이 만료되었습니다. 다시 로그인해 주세요.'));
  }
}

/**
 * 특정 역할(role)만 통과시키는 미들웨어를 만들어 줍니다.
 * requireAuth 뒤에 사용해야 합니다. (req.auth 가 있어야 하므로)
 * @param {'user'|'admin'} role 허용할 역할
 */
export function requireRole(role) {
  return (req, res, next) => {
    if (req.auth?.role !== role) {
      return next(new HttpError(403, role === 'admin' ? '관리자만 사용할 수 있는 기능입니다.' : '회원만 사용할 수 있는 기능입니다.'));
    }
    return next();
  };
}
