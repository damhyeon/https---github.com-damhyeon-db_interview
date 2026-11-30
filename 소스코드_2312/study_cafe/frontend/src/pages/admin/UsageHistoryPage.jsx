/**
 * 파일: src/pages/admin/UsageHistoryPage.jsx
 * 역할: [관리자] 전체 회원의 좌석 이용 내역(seat_usages) 화면입니다. (최신 300건)
 *
 *  - 상태 필터: 전체 / 이용 중 / 퇴실
 *  - 검색: 회원 이름, 아이디, 좌석 번호
 *  - 상태 판단에는 check_out_at 컬럼을 사용합니다. (NULL 이면 이용 중, 값이 있으면 퇴실)
 */
import { useEffect, useState } from 'react';
import * as adminApi from '../../api/adminApi.js';
import Notice from '../../components/Notice.jsx';
import { formatDateTime, formatMinutes } from '../../utils/format.js';

const STATUS_FILTERS = [
  { value: 'all', label: '전체' },
  { value: 'active', label: '이용 중' },
  { value: 'done', label: '퇴실' },
];

/**
 * 전체 이용 내역 페이지
 */
export default function UsageHistoryPage() {
  const [usages, setUsages] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [keyword, setKeyword] = useState('');
  const [notice, setNotice] = useState(null);
  const [loading, setLoading] = useState(true);

  // 화면에 처음 들어올 때 이용 내역을 불러옵니다.
  useEffect(() => {
    adminApi
      .getUsages()
      .then(setUsages)
      .catch((err) => setNotice({ type: 'error', text: err.message }))
      .finally(() => setLoading(false));
  }, []);

  // 필터와 검색어를 적용한 목록
  const search = keyword.trim().toLowerCase();
  const filtered = usages.filter((usage) => {
    const isActive = usage.check_out_at === null;
    if (statusFilter === 'active' && !isActive) return false;
    if (statusFilter === 'done' && isActive) return false;
    if (!search) return true;
    return [usage.user_name, usage.user_login_id, usage.seat_number].some((text) => text.toLowerCase().includes(search));
  });

  if (loading) return <p className="muted">이용 내역을 불러오는 중…</p>;

  return (
    <div className="page">
      <div className="page-head">
        <h1>이용 내역</h1>
        <p>입실·퇴실·좌석 이동 기록입니다. 좌석 이동은 이전 좌석 퇴실과 새 좌석 입실 두 줄로 남습니다.</p>
      </div>

      <Notice notice={notice} onClose={() => setNotice(null)} />

      <div className="toolbar">
        <div className="segmented" role="group" aria-label="상태 필터">
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              className={`segmented__item ${statusFilter === filter.value ? 'is-active' : ''}`}
              aria-pressed={statusFilter === filter.value}
              onClick={() => setStatusFilter(filter.value)}
            >
              {filter.label}
            </button>
          ))}
        </div>
        <input
          className="input toolbar__search"
          type="search"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="이름, 아이디, 좌석 번호 검색"
          aria-label="이용 내역 검색"
        />
        <span className="muted small">{filtered.length}건</span>
      </div>

      {filtered.length === 0 ? (
        <p className="empty-text">조건에 맞는 이용 기록이 없습니다.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th className="num">번호</th>
                <th>좌석</th>
                <th>회원</th>
                <th>시간권</th>
                <th>입실</th>
                <th>퇴실</th>
                <th className="num">차감 시간</th>
                <th>상태</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((usage) => {
                const isActive = usage.check_out_at === null;
                return (
                  <tr key={usage.usage_id}>
                    <td className="num muted">{usage.usage_id}</td>
                    <td className="strong">{usage.seat_number}</td>
                    <td>
                      {usage.user_name} <span className="muted small">{usage.user_login_id}</span>
                    </td>
                    <td>
                      {usage.product_name} <span className="muted small">#{usage.user_pass_id}</span>
                    </td>
                    <td>{formatDateTime(usage.check_in_at)}</td>
                    <td>{formatDateTime(usage.check_out_at)}</td>
                    <td className="num">
                      {isActive ? <span className="muted">{formatMinutes(usage.elapsed_minutes)} 경과</span> : formatMinutes(usage.deducted_minutes)}
                    </td>
                    <td>
                      <span className={`badge ${isActive ? 'badge--lamp' : 'badge--muted'}`}>{isActive ? '이용 중' : '퇴실'}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
