/**
 * 파일: src/pages/admin/DashboardPage.jsx
 * 역할: [관리자] 첫 화면. 오늘의 숫자(이용 중 좌석, 매출 등)와 실시간 좌석 현황을 보여줍니다.
 *       좌석을 누르면 오른쪽에 이용 중인 회원 정보가 나오고, 강제 퇴실을 할 수 있습니다.
 *       30초마다 자동으로 새로고침합니다.
 */
import { useCallback, useEffect, useState } from 'react';
import * as adminApi from '../../api/adminApi.js';
import SeatMap from '../../components/SeatMap.jsx';
import Notice from '../../components/Notice.jsx';
import {
  CONDITION_LABELS,
  SEAT_STATE_LABELS,
  formatDateTime,
  formatMinutes,
  formatPrice,
  getLeftMinutes,
} from '../../utils/format.js';

const REFRESH_INTERVAL_MS = 30_000;

/**
 * 이용 중인데 남은 시간이 0 이하인 좌석인지 확인합니다. (시간 초과)
 * @param {object} seat
 */
function isOvertime(seat) {
  return seat.is_occupied && getLeftMinutes(seat) <= 0;
}

/**
 * 관리자 대시보드 페이지
 */
export default function DashboardPage() {
  const [summary, setSummary] = useState(null);
  const [seats, setSeats] = useState([]);
  const [selectedSeatId, setSelectedSeatId] = useState(null);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);

  /**
   * 통계와 좌석 현황을 함께 불러옵니다.
   */
  const loadData = useCallback(async () => {
    try {
      const [summaryData, seatList] = await Promise.all([adminApi.getDashboard(), adminApi.getSeats()]);
      setSummary(summaryData);
      setSeats(seatList);
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    }
  }, []);

  useEffect(() => {
    loadData();
    const timer = setInterval(loadData, REFRESH_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [loadData]);

  const selectedSeat = seats.find((seat) => seat.seat_id === selectedSeatId) || null;
  const overtimeCount = seats.filter(isOvertime).length;

  /**
   * 선택한 좌석의 회원을 강제 퇴실시킵니다.
   */
  async function handleForceCheckOut() {
    if (!window.confirm(`${selectedSeat.seat_number} 좌석의 ${selectedSeat.user_name} 회원을 퇴실 처리할까요?`)) return;
    setBusy(true);
    try {
      const { message, result } = await adminApi.forceCheckOut(selectedSeat.seat_id);
      setNotice({ type: 'success', text: `${message} (${formatMinutes(result.deducted_minutes)} 차감)` });
      await loadData();
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  }

  if (!summary) {
    return (
      <div className="page">
        <Notice notice={notice} />
        {!notice && <p className="muted">현황을 불러오는 중…</p>}
      </div>
    );
  }

  const emptySeats = summary.normal_seats - summary.active_usages;

  return (
    <div className="page">
      <div className="page-head">
        <h1>현황</h1>
        <p>
          지금 {summary.active_usages}명이 이용 중이고, 빈 좌석은 {Math.max(0, emptySeats)}석입니다.
          {overtimeCount > 0 && <strong className="text-danger"> 시간 초과 {overtimeCount}석</strong>}
        </p>
      </div>

      <Notice notice={notice} onClose={() => setNotice(null)} />

      <dl className="stat-strip">
        <div>
          <dt>이용 중</dt>
          <dd>
            {summary.active_usages}
            <small> / {summary.normal_seats}석</small>
          </dd>
        </div>
        <div>
          <dt>점검·사용 불가</dt>
          <dd>{summary.maintenance_seats + summary.disabled_seats}석</dd>
        </div>
        <div>
          <dt>오늘 입실</dt>
          <dd>{summary.today_check_ins}회</dd>
        </div>
        <div>
          <dt>회원</dt>
          <dd>{summary.total_users}명</dd>
        </div>
        <div>
          <dt>오늘 판매</dt>
          <dd>{formatPrice(summary.today_sales)}</dd>
        </div>
        <div>
          <dt>누적 판매 ({summary.total_passes_sold}건)</dt>
          <dd>{formatPrice(summary.total_sales)}</dd>
        </div>
      </dl>

      <div className="split">
        <section className="split__main">
          <SeatMap
            seats={seats}
            selectedSeatId={selectedSeatId}
            onSeatClick={(seat) => setSelectedSeatId((prev) => (prev === seat.seat_id ? null : seat.seat_id))}
            isSeatWarning={isOvertime}
            renderCaption={(seat, state) =>
              seat.is_occupied ? `${seat.user_name} ${formatMinutes(seat.elapsed_minutes)}` : SEAT_STATE_LABELS[state]
            }
          />
        </section>

        <aside className="split__side">
          <SeatDetailPanel seat={selectedSeat} busy={busy} onForceCheckOut={handleForceCheckOut} />
        </aside>
      </div>
    </div>
  );
}

/**
 * 선택한 좌석의 상세 정보 (좌석 상태, 이용 회원, 입실 시각, 남은 시간, 강제 퇴실 버튼)
 * @param {{ seat: object|null, busy: boolean, onForceCheckOut: () => void }} props
 */
function SeatDetailPanel({ seat, busy, onForceCheckOut }) {
  if (!seat) {
    return (
      <section className="panel">
        <h2 className="panel__title">좌석 상세</h2>
        <p className="muted">배치도에서 좌석을 누르면 이용 중인 회원과 시간을 볼 수 있습니다.</p>
      </section>
    );
  }

  const leftMinutes = getLeftMinutes(seat);

  return (
    <section className="panel">
      <h2 className="panel__title">{seat.seat_number} 좌석</h2>
      <dl className="info-list">
        <div>
          <dt>좌석 상태</dt>
          <dd>{CONDITION_LABELS[seat.condition_status]}</dd>
        </div>
        <div>
          <dt>위치</dt>
          <dd>
            가로 {seat.pos_x}, 세로 {seat.pos_y}
          </dd>
        </div>
        {seat.is_occupied ? (
          <>
            <div>
              <dt>이용 회원</dt>
              <dd>
                {seat.user_name} ({seat.user_login_id})
              </dd>
            </div>
            <div>
              <dt>입실 시각</dt>
              <dd>{formatDateTime(seat.check_in_at)}</dd>
            </div>
            <div>
              <dt>이용 시간</dt>
              <dd>{formatMinutes(seat.elapsed_minutes)}</dd>
            </div>
            <div>
              <dt>남은 시간</dt>
              <dd className={leftMinutes <= 0 ? 'text-danger' : ''}>{leftMinutes <= 0 ? '시간 초과' : formatMinutes(leftMinutes)}</dd>
            </div>
          </>
        ) : (
          <div>
            <dt>이용 회원</dt>
            <dd className="muted">없음</dd>
          </div>
        )}
      </dl>

      {seat.is_occupied && (
        <button type="button" className="btn btn--danger btn--block" disabled={busy} onClick={onForceCheckOut}>
          퇴실 처리
        </button>
      )}
    </section>
  );
}
