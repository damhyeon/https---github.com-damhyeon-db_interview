/**
 * 파일: src/pages/admin/SeatManagePage.jsx
 * 역할: [관리자] 좌석(seats) 추가 / 수정 / 삭제 화면입니다.
 *
 *  - 배치도에서 좌석을 누르면 오른쪽 폼에 그 좌석 정보가 채워지고 수정할 수 있습니다.
 *  - "새 좌석" 버튼을 누르면 빈 폼이 나오고, 비어 있는 칸 위치를 자동으로 제안합니다.
 *  - pos_x / pos_y 를 바꾸면 배치도에서 좌석 위치가 바뀝니다.
 *  - 이용 기록이 있는 좌석은 삭제할 수 없으니 상태를 '사용 불가'로 바꾸세요. (DB 의 FK RESTRICT)
 */
import { useCallback, useEffect, useState } from 'react';
import * as adminApi from '../../api/adminApi.js';
import SeatMap from '../../components/SeatMap.jsx';
import Notice from '../../components/Notice.jsx';
import { CONDITION_LABELS } from '../../utils/format.js';

/**
 * 배치도에서 비어 있는 칸을 찾아 새 좌석 위치로 제안합니다.
 * 현재 배치 범위 안에 빈 칸이 없으면 오른쪽에 새 열을 엽니다.
 * @param {object[]} seats
 * @returns {{ pos_x: number, pos_y: number }}
 */
function findEmptyPosition(seats) {
  if (seats.length === 0) return { pos_x: 1, pos_y: 1 };
  const taken = new Set(seats.map((seat) => `${seat.pos_x},${seat.pos_y}`));
  const xs = seats.map((seat) => seat.pos_x);
  const ys = seats.map((seat) => seat.pos_y);
  for (let y = Math.min(...ys); y <= Math.max(...ys); y += 1) {
    for (let x = Math.min(...xs); x <= Math.max(...xs); x += 1) {
      if (!taken.has(`${x},${y}`)) return { pos_x: x, pos_y: y };
    }
  }
  return { pos_x: Math.max(...xs) + 1, pos_y: Math.min(...ys) };
}

/**
 * 새 좌석용 빈 폼 값을 만듭니다.
 * @param {object[]} seats 현재 좌석 목록 (빈 위치 제안용)
 */
function createEmptyForm(seats) {
  return { seat_number: '', ...findEmptyPosition(seats), condition_status: 'NORMAL' };
}

/**
 * 좌석 관리 페이지
 */
export default function SeatManagePage() {
  const [seats, setSeats] = useState([]);
  const [editingSeatId, setEditingSeatId] = useState(null); // null 이면 "새 좌석 추가" 모드
  const [form, setForm] = useState(createEmptyForm([]));
  const [notice, setNotice] = useState(null);
  const [saving, setSaving] = useState(false);

  /**
   * 좌석 목록을 불러옵니다.
   * @returns {Promise<object[]>} 불러온 좌석 목록
   */
  const loadSeats = useCallback(async () => {
    try {
      const seatList = await adminApi.getSeats();
      setSeats(seatList);
      return seatList;
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
      return [];
    }
  }, []);

  // 처음 들어올 때 좌석을 불러오고, 빈 위치를 제안하는 새 좌석 폼을 준비합니다.
  useEffect(() => {
    loadSeats().then((seatList) => setForm(createEmptyForm(seatList)));
  }, [loadSeats]);

  const editingSeat = seats.find((seat) => seat.seat_id === editingSeatId) || null;

  /**
   * 배치도에서 좌석을 누르면 수정 모드로 바꾸고 폼을 채웁니다.
   * @param {object} seat
   */
  function selectSeat(seat) {
    setEditingSeatId(seat.seat_id);
    setForm({
      seat_number: seat.seat_number,
      pos_x: seat.pos_x,
      pos_y: seat.pos_y,
      condition_status: seat.condition_status,
    });
  }

  /** "새 좌석" 모드로 바꿉니다. */
  function startCreate() {
    setEditingSeatId(null);
    setForm(createEmptyForm(seats));
  }

  /**
   * 입력칸 변경 처리 (input/select 의 name = form 의 key)
   * @param {React.ChangeEvent<HTMLInputElement|HTMLSelectElement>} event
   */
  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  /**
   * 저장: 수정 모드면 PUT, 새 좌석이면 POST
   * @param {React.FormEvent} event
   */
  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setNotice(null);
    const payload = {
      seat_number: form.seat_number.trim(),
      pos_x: Number(form.pos_x),
      pos_y: Number(form.pos_y),
      condition_status: form.condition_status,
    };
    try {
      if (editingSeatId) {
        await adminApi.updateSeat(editingSeatId, payload);
        setNotice({ type: 'success', text: `${payload.seat_number} 좌석을 저장했습니다.` });
        await loadSeats();
      } else {
        const created = await adminApi.createSeat(payload);
        setNotice({ type: 'success', text: `${created.seat_number} 좌석을 추가했습니다.` });
        const seatList = await loadSeats();
        setForm(createEmptyForm(seatList));
      }
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  }

  /**
   * 삭제: 확인 창 → 삭제 API → 새 좌석 모드로 돌아감
   */
  async function handleDelete() {
    if (!window.confirm(`${editingSeat.seat_number} 좌석을 삭제할까요?`)) return;
    setSaving(true);
    try {
      const result = await adminApi.deleteSeat(editingSeatId);
      setNotice({ type: 'success', text: result.message });
      const seatList = await loadSeats();
      setEditingSeatId(null);
      setForm(createEmptyForm(seatList));
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page">
      <div className="page-head">
        <h1>좌석 관리</h1>
        <p>배치도에서 좌석을 눌러 수정하거나, 새 좌석을 추가합니다. 위치는 가로(pos_x)·세로(pos_y) 칸 번호입니다.</p>
      </div>

      <Notice notice={notice} onClose={() => setNotice(null)} />

      <div className="split">
        <section className="split__main">
          <SeatMap
            seats={seats}
            selectedSeatId={editingSeatId}
            onSeatClick={selectSeat}
            renderCaption={(seat) => (seat.is_occupied ? `${seat.user_name} 이용 중` : CONDITION_LABELS[seat.condition_status])}
          />
        </section>

        <aside className="split__side">
          <section className="panel">
            <div className="panel__head">
              <h2 className="panel__title">{editingSeat ? `${editingSeat.seat_number} 수정` : '새 좌석 추가'}</h2>
              {editingSeat && (
                <button type="button" className="btn btn--ghost btn--sm" onClick={startCreate}>
                  새 좌석
                </button>
              )}
            </div>

            <form className="form" onSubmit={handleSubmit}>
              <label className="field">
                <span className="field__label">좌석 번호</span>
                <input className="input" name="seat_number" value={form.seat_number} onChange={handleChange} maxLength={20} placeholder="예: D-01" required />
              </label>
              <div className="field-row">
                <label className="field">
                  <span className="field__label">가로 위치</span>
                  <input className="input" type="number" name="pos_x" value={form.pos_x} onChange={handleChange} min={0} max={50} required />
                </label>
                <label className="field">
                  <span className="field__label">세로 위치</span>
                  <input className="input" type="number" name="pos_y" value={form.pos_y} onChange={handleChange} min={0} max={50} required />
                </label>
              </div>
              <label className="field">
                <span className="field__label">상태</span>
                <select className="input" name="condition_status" value={form.condition_status} onChange={handleChange}>
                  {Object.entries(CONDITION_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label} ({value})
                    </option>
                  ))}
                </select>
              </label>

              {editingSeat?.is_occupied && (
                <p className="small muted">지금 {editingSeat.user_name} 회원이 이용 중이라 상태를 바꾸거나 삭제할 수 없습니다.</p>
              )}

              <div className="button-row">
                <button type="submit" className="btn btn--primary" disabled={saving}>
                  {editingSeat ? '저장' : '좌석 추가'}
                </button>
                {editingSeat && (
                  <button type="button" className="btn btn--danger-outline" disabled={saving} onClick={handleDelete}>
                    삭제
                  </button>
                )}
              </div>
            </form>
          </section>
        </aside>
      </div>
    </div>
  );
}
