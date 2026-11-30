/**
 * 파일: src/pages/user/HistoryPage.jsx
 * 역할: [회원] 내 좌석 이용 내역(seat_usages) 화면입니다. 입실·퇴실·이동 기록이 최신순으로 나옵니다.
 *       좌석 이동을 하면 "이전 좌석 퇴실" + "새 좌석 입실" 두 줄이 생깁니다.
 */
import { useEffect, useState } from 'react';
import * as userApi from '../../api/userApi.js';
import Notice from '../../components/Notice.jsx';
import { formatDateTime, formatMinutes } from '../../utils/format.js';

/**
 * 이용 내역 페이지
 */
export default function HistoryPage() {
  const [usages, setUsages] = useState([]);
  const [notice, setNotice] = useState(null);
  const [loading, setLoading] = useState(true);

  // 화면에 처음 들어올 때 한 번 내 이용 내역을 불러옵니다.
  useEffect(() => {
    userApi
      .getMyUsages()
      .then(setUsages)
      .catch((err) => setNotice({ type: 'error', text: err.message }))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="muted">이용 내역을 불러오는 중…</p>;

  // 퇴실 완료된 기록의 차감 시간 합계
  const totalUsedMinutes = usages.reduce((sum, usage) => sum + usage.deducted_minutes, 0);

  return (
    <div className="page">
      <div className="page-head">
        <h1>이용 내역</h1>
        <p>지금까지 이용한 시간은 모두 {formatMinutes(totalUsedMinutes)}입니다.</p>
      </div>

      <Notice notice={notice} onClose={() => setNotice(null)} />

      {usages.length === 0 ? (
        <p className="empty-text">아직 이용 기록이 없습니다.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>좌석</th>
                <th>시간권</th>
                <th>입실</th>
                <th>퇴실</th>
                <th className="num">차감 시간</th>
                <th>상태</th>
              </tr>
            </thead>
            <tbody>
              {usages.map((usage) => {
                const isActive = usage.check_out_at === null; // 퇴실 시각이 없으면 이용 중
                return (
                  <tr key={usage.usage_id}>
                    <td className="strong">{usage.seat_number}</td>
                    <td>{usage.product_name}</td>
                    <td>{formatDateTime(usage.check_in_at)}</td>
                    <td>{formatDateTime(usage.check_out_at)}</td>
                    <td className="num">
                      {isActive ? <span className="muted">{formatMinutes(usage.elapsed_minutes)} 이용 중</span> : formatMinutes(usage.deducted_minutes)}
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
