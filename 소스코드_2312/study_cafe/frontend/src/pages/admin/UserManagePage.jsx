/**
 * 파일: src/pages/admin/UserManagePage.jsx
 * 역할: [관리자] 회원(users) 목록과 회원별 보유 시간권(user_passes)을 보고, 회원을 삭제하는 화면입니다.
 *
 *  - "시간권 보기"를 누르면 그 회원의 시간권 목록이 표 아래에 펼쳐집니다.
 *  - 회원을 삭제하면 ON DELETE CASCADE 로 그 회원의 시간권과 이용 기록도 함께 삭제됩니다.
 */
import { Fragment, useCallback, useEffect, useState } from 'react';
import * as adminApi from '../../api/adminApi.js';
import Notice from '../../components/Notice.jsx';
import { formatDateTime, formatMinutes } from '../../utils/format.js';

/**
 * 회원 관리 페이지
 */
export default function UserManagePage() {
  const [users, setUsers] = useState([]);
  const [openUserId, setOpenUserId] = useState(null); // 시간권 목록을 펼친 회원
  const [userPasses, setUserPasses] = useState([]);
  const [notice, setNotice] = useState(null);
  const [loading, setLoading] = useState(true);

  /** 회원 목록을 불러옵니다. */
  const loadUsers = useCallback(async () => {
    try {
      setUsers(await adminApi.getUsers());
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  /**
   * "시간권 보기" 버튼: 펼치기/접기. 펼칠 때 그 회원의 시간권 목록을 불러옵니다.
   * @param {number} userId
   */
  async function togglePasses(userId) {
    if (openUserId === userId) {
      setOpenUserId(null);
      return;
    }
    try {
      setUserPasses(await adminApi.getUserPasses(userId));
      setOpenUserId(userId);
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    }
  }

  /**
   * 회원 삭제: 확인 창 → 삭제 API → 목록 새로고침
   * @param {object} user
   */
  async function handleDelete(user) {
    const message = `${user.name}(${user.login_id}) 회원을 삭제할까요?\n보유 시간권 ${user.pass_count}개와 이용 기록도 모두 함께 삭제되며 되돌릴 수 없습니다.`;
    if (!window.confirm(message)) return;
    try {
      const result = await adminApi.deleteUser(user.user_id);
      setNotice({ type: 'success', text: result.message });
      if (openUserId === user.user_id) setOpenUserId(null);
      await loadUsers();
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    }
  }

  if (loading) return <p className="muted">회원 목록을 불러오는 중…</p>;

  return (
    <div className="page">
      <div className="page-head">
        <h1>회원</h1>
        <p>가입한 회원 {users.length}명의 보유 시간과 현재 좌석입니다.</p>
      </div>

      <Notice notice={notice} onClose={() => setNotice(null)} />

      {users.length === 0 ? (
        <p className="empty-text">가입한 회원이 없습니다.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th className="num">ID</th>
                <th>이름</th>
                <th>아이디</th>
                <th className="num">시간권</th>
                <th className="num">남은 시간 합계</th>
                <th>현재 좌석</th>
                <th aria-label="관리" />
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <Fragment key={user.user_id}>
                  <tr className={openUserId === user.user_id ? 'is-editing' : ''}>
                    <td className="num muted">{user.user_id}</td>
                    <td className="strong">{user.name}</td>
                    <td>{user.login_id}</td>
                    <td className="num">{user.pass_count}개</td>
                    <td className="num">{formatMinutes(user.total_remaining_minutes)}</td>
                    <td>{user.current_seat_number ? <span className="badge badge--lamp">{user.current_seat_number}</span> : <span className="muted">-</span>}</td>
                    <td className="actions">
                      <button type="button" className="btn btn--ghost btn--sm" onClick={() => togglePasses(user.user_id)} aria-expanded={openUserId === user.user_id}>
                        {openUserId === user.user_id ? '접기' : '시간권 보기'}
                      </button>
                      <button type="button" className="btn btn--danger-outline btn--sm" onClick={() => handleDelete(user)}>
                        삭제
                      </button>
                    </td>
                  </tr>

                  {openUserId === user.user_id && (
                    <tr className="sub-row">
                      <td colSpan={7}>
                        <UserPassTable passes={userPasses} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/**
 * 회원 한 명의 시간권 목록 (펼친 행 안에 표시)
 * @param {{ passes: object[] }} props
 */
function UserPassTable({ passes }) {
  if (passes.length === 0) return <p className="muted small">보유한 시간권이 없습니다.</p>;

  return (
    <table className="table table--compact">
      <thead>
        <tr>
          <th className="num">시간권 ID</th>
          <th>상품</th>
          <th className="num">제공 시간</th>
          <th className="num">남은 시간</th>
          <th>구매 일시</th>
          <th>상태</th>
        </tr>
      </thead>
      <tbody>
        {passes.map((pass) => (
          <tr key={pass.user_pass_id}>
            <td className="num muted">{pass.user_pass_id}</td>
            <td>{pass.product_name}</td>
            <td className="num">{formatMinutes(pass.provide_minutes)}</td>
            <td className="num strong">{formatMinutes(pass.remaining_minutes)}</td>
            <td>{formatDateTime(pass.created_at)}</td>
            <td>{pass.is_in_use ? '사용 중' : pass.remaining_minutes > 0 ? '사용 가능' : '소진'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
