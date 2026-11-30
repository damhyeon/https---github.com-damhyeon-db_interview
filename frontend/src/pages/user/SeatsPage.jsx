/**
 * 파일: src/pages/user/SeatsPage.jsx
 * 역할: [회원] 메인 화면. 좌석 배치도를 보고 입실 / 퇴실 / 좌석 이동을 합니다.
 *
 * 화면 구성
 *  - 왼쪽: 좌석 배치도 (빈 좌석만 누를 수 있음)
 *  - 오른쪽 위: 지금 이용 중인 좌석 정보 + 퇴실 버튼
 *  - 오른쪽 아래: 선택한 좌석에 입실(시간권 선택) 또는 좌석 이동
 *
 * 30초마다 데이터를 다시 불러와서 이용 시간과 다른 사람의 좌석 상태를 갱신합니다.
 */
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import * as userApi from '../../api/userApi.js';
import SeatMap from '../../components/SeatMap.jsx';
import Notice from '../../components/Notice.jsx';
import { formatDateTime, formatMinutes, getLeftMinutes, getSeatState } from '../../utils/format.js';

const REFRESH_INTERVAL_MS = 30_000;

/**
 * 회원 좌석 페이지
 */
export default function SeatsPage() {
  const [seats, setSeats] = useState([]);
  const [usage, setUsage] = useState(null); // 지금 이용 중인 기록 (없으면 null)
  const [usablePasses, setUsablePasses] = useState([]); // 남은 시간이 있는 시간권만
  const [selectedSeatId, setSelectedSeatId] = useState(null);
  const [selectedPassId, setSelectedPassId] = useState('');
  const [notice, setNotice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false); // 입실/퇴실 요청 중에는 버튼을 잠급니다.

  /**
   * 좌석 배치도, 현재 이용 정보, 사용 가능한 시간권을 한 번에 불러옵니다.
   */
  const loadData = useCallback(async () => {
    try {
      const [seatList, current, passList] = await Promise.all([
        userApi.getSeats(),
        userApi.getCurrentUsage(),
        userApi.getUsablePasses(),
      ]);
      setSeats(seatList);
      setUsage(current.usage);
      setUsablePasses(passList);
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }, []);

  // 처음 화면에 들어올 때 + 30초마다 데이터 새로고침
  useEffect(() => {
    loadData();
    const timer = setInterval(loadData, REFRESH_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [loadData]);

  const selectedSeat = seats.find((seat) => seat.seat_id === selectedSeatId) || null;
  // 고른 시간권이 아직 사용 가능하면 그것을, 아니면 첫 번째 사용 가능 시간권을 씁니다.
  const passIdToUse = usablePasses.some((pass) => pass.user_pass_id === Number(selectedPassId))
    ? Number(selectedPassId)
    : usablePasses[0]?.user_pass_id;

  /**
   * 입실/퇴실/이동 요청을 공통으로 처리합니다. (버튼 잠금 → 요청 → 메시지 표시 → 데이터 새로고침)
   * @param {() => Promise<{ message: string }>} action 실행할 API 호출
   */
  async function runAction(action) {
    setBusy(true);
    setNotice(null);
    try {
      const result = await action();
      setNotice({ type: 'success', text: result.message });
      setSelectedSeatId(null);
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      await loadData();
      setBusy(false);
    }
  }

  /** 선택한 좌석에 입실 */
  function handleCheckIn() {
    runAction(() => userApi.checkIn(selectedSeat.seat_id, passIdToUse));
  }

  /** 선택한 좌석으로 이동 */
  function handleMove() {
    runAction(() => userApi.moveSeat(selectedSeat.seat_id));
  }

  /** 퇴실 (확인 창을 띄운 뒤 진행) */
  function handleCheckOut() {
    if (!window.confirm('퇴실할까요? 이용한 시간만큼 시간권에서 차감됩니다.')) return;
    runAction(async () => {
      const { message, result } = await userApi.checkOut();
      return {
        message: `${message} ${formatMinutes(result.deducted_minutes)} 차감, 남은 시간 ${formatMinutes(result.remaining_minutes)}.`,
      };
    });
  }

  /**
   * 좌석을 누르면 선택/선택 해제합니다.
   * @param {object} seat
   */
  function handleSeatClick(seat) {
    setSelectedSeatId((prev) => (prev === seat.seat_id ? null : seat.seat_id));
  }

  if (loading) return <p className="muted">좌석 정보를 불러오는 중…</p>;

  return (
    <div className="page">
      <div className="page-head">
        <h1>좌석</h1>
        <p>배치도에서 빈 좌석을 눌러 입실하거나, 이용 중이라면 다른 좌석으로 옮길 수 있습니다.</p>
      </div>

      <Notice notice={notice} onClose={() => setNotice(null)} />

      <div className="split">
        <section className="split__main">
          <SeatMap
            seats={seats}
            selectedSeatId={selectedSeatId}
            onSeatClick={handleSeatClick}
            isSeatSelectable={(seat) => getSeatState(seat) === 'available'}
          />
        </section>

        <aside className="split__side">
          {usage ? (
            <CurrentUsagePanel usage={usage} busy={busy} onCheckOut={handleCheckOut} />
          ) : (
            <section className="panel">
              <h2 className="panel__title">이용 중인 좌석 없음</h2>
              <p className="muted">
                보유 시간권 {usablePasses.length}개
                {usablePasses.length === 0 && (
                  <>
                    {' · '}
                    <Link to="/user/passes">시간권 구매</Link>
                  </>
                )}
              </p>
            </section>
          )}

          <section className="panel">
            {!selectedSeat && (
              <>
                <h2 className="panel__title">좌석 선택</h2>
                <p className="muted">배치도에서 빈 좌석을 누르세요.</p>
              </>
            )}

            {/* 이용 중일 때 다른 좌석을 고르면 → 좌석 이동 */}
            {selectedSeat && usage && (
              <>
                <h2 className="panel__title">{selectedSeat.seat_number} 좌석으로 이동</h2>
                <p className="muted">
                  {usage.seat_number} 좌석은 퇴실 처리되고, 지금까지 이용한 {formatMinutes(usage.elapsed_minutes)}이 차감됩니다.
                  같은 시간권으로 새 좌석에 입실합니다.
                </p>
                <button type="button" className="btn btn--primary btn--block" disabled={busy} onClick={handleMove}>
                  이 좌석으로 이동
                </button>
              </>
            )}

            {/* 이용 중이 아닐 때 좌석을 고르면 → 시간권 선택 후 입실 */}
            {selectedSeat && !usage && (
              <>
                <h2 className="panel__title">{selectedSeat.seat_number} 좌석 입실</h2>
                {usablePasses.length > 0 ? (
                  <>
                    <label className="field">
                      <span className="field__label">사용할 시간권</span>
                      <select className="input" value={passIdToUse} onChange={(e) => setSelectedPassId(e.target.value)}>
                        {usablePasses.map((pass) => (
                          <option key={pass.user_pass_id} value={pass.user_pass_id}>
                            {pass.product_name} (남은 {formatMinutes(pass.remaining_minutes)})
                          </option>
                        ))}
                      </select>
                    </label>
                    <button type="button" className="btn btn--primary btn--block" disabled={busy} onClick={handleCheckIn}>
                      입실하기
                    </button>
                  </>
                ) : (
                  <p className="muted">
                    남은 시간이 있는 시간권이 없습니다. <Link to="/user/passes">시간권을 먼저 구매해 주세요.</Link>
                  </p>
                )}
              </>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

/**
 * 지금 이용 중인 좌석 정보 카드 (좌석 번호, 입실 시각, 이용 시간, 남은 시간, 퇴실 버튼)
 * @param {{ usage: object, busy: boolean, onCheckOut: () => void }} props
 */
function CurrentUsagePanel({ usage, busy, onCheckOut }) {
  const leftMinutes = getLeftMinutes(usage);
  const usedRatio = usage.remaining_minutes > 0 ? Math.min(1, usage.elapsed_minutes / usage.remaining_minutes) : 1;
  const isOvertime = leftMinutes <= 0;

  return (
    <section className="panel panel--current">
      <p className="panel__eyebrow">이용 중</p>
      <p className="current-seat">{usage.seat_number}</p>

      <div className={`time-meter ${isOvertime ? 'is-over' : ''}`} aria-hidden="true">
        <span style={{ width: `${usedRatio * 100}%` }} />
      </div>

      <dl className="info-list">
        <div>
          <dt>남은 시간</dt>
          <dd className={isOvertime ? 'text-danger' : ''}>{isOvertime ? '시간 초과' : formatMinutes(leftMinutes)}</dd>
        </div>
        <div>
          <dt>이용 시간</dt>
          <dd>{formatMinutes(usage.elapsed_minutes)}</dd>
        </div>
        <div>
          <dt>입실 시각</dt>
          <dd>{formatDateTime(usage.check_in_at)}</dd>
        </div>
        <div>
          <dt>시간권</dt>
          <dd>{usage.product_name}</dd>
        </div>
      </dl>

      {isOvertime && <p className="text-danger small">남은 시간을 모두 사용했습니다. 퇴실해 주세요.</p>}

      <button type="button" className="btn btn--dark btn--block" disabled={busy} onClick={onCheckOut}>
        퇴실하기
      </button>
    </section>
  );
}
