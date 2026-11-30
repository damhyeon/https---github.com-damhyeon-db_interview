/**
 * 파일: src/components/SeatMap.jsx
 * 역할: 좌석 배치도를 그리는 공통 컴포넌트입니다. 회원 좌석 화면, 관리자 현황/좌석 관리 화면이 함께 사용합니다.
 *
 * 좌석 위치는 DB 의 seats.pos_x(가로 칸), seats.pos_y(세로 줄) 값으로 CSS Grid 칸에 배치합니다.
 *   예) A-01 (pos_x=1, pos_y=1) → 1열 1행,  B-03 (pos_x=3, pos_y=2) → 3열 2행
 * 좌석 색상은 utils/format.js 의 getSeatState() 결과(빈 좌석/사용 중/내 좌석/점검 중/사용 불가)로 정합니다.
 */
import { getSeatState, SEAT_STATE_LABELS } from '../utils/format.js';

/**
 * @param {object} props
 * @param {object[]} props.seats 좌석 목록 (seat_id, seat_number, pos_x, pos_y, condition_status, is_occupied, is_mine)
 * @param {number|null} [props.selectedSeatId] 선택(강조) 표시할 좌석
 * @param {(seat: object) => void} [props.onSeatClick] 좌석을 눌렀을 때 실행할 함수
 * @param {(seat: object) => boolean} [props.isSeatSelectable] false 를 돌려주는 좌석은 누를 수 없게 비활성화
 * @param {(seat: object, state: string) => React.ReactNode} [props.renderCaption] 좌석 번호 아래 작은 글씨 (기본: 상태 이름)
 * @param {(seat: object) => boolean} [props.isSeatWarning] true 이면 경고 테두리 (예: 시간 초과)
 */
export default function SeatMap({
  seats,
  selectedSeatId = null,
  onSeatClick,
  isSeatSelectable = () => true,
  renderCaption,
  isSeatWarning = () => false,
}) {
  if (seats.length === 0) {
    return <p className="empty-text">등록된 좌석이 없습니다.</p>;
  }

  // 좌석들의 위치 범위를 구해서, 가장 왼쪽/위 좌석이 Grid 의 1번 칸에 오도록 맞춥니다.
  const xs = seats.map((seat) => seat.pos_x);
  const ys = seats.map((seat) => seat.pos_y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const columnCount = Math.max(...xs) - minX + 1;
  const rowCount = Math.max(...ys) - minY + 1;

  return (
    <div className="seat-map">
      <div className="seat-map__floor">
        <div
          className="seat-grid"
          style={{
            gridTemplateColumns: `repeat(${columnCount}, var(--seat-size))`,
            gridTemplateRows: `repeat(${rowCount}, var(--seat-size))`,
          }}
        >
          {seats.map((seat) => {
            const state = getSeatState(seat);
            const isSelected = seat.seat_id === selectedSeatId;
            const classNames = [
              'seat',
              `seat--${state}`,
              isSelected ? 'is-selected' : '',
              isSeatWarning(seat) ? 'is-warning' : '',
            ].join(' ');

            return (
              <button
                key={seat.seat_id}
                type="button"
                className={classNames}
                style={{ gridColumn: seat.pos_x - minX + 1, gridRow: seat.pos_y - minY + 1 }}
                disabled={!isSeatSelectable(seat)}
                aria-pressed={isSelected}
                aria-label={`${seat.seat_number} 좌석, ${SEAT_STATE_LABELS[state]}`}
                onClick={() => onSeatClick?.(seat)}
              >
                <span className="seat__lamp" aria-hidden="true" />
                <span className="seat__number">{seat.seat_number}</span>
                <span className="seat__caption">
                  {renderCaption ? renderCaption(seat, state) : SEAT_STATE_LABELS[state]}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <SeatLegend />
    </div>
  );
}

/**
 * 좌석 색상 범례 (빈 좌석 / 사용 중 / 내 좌석 / 점검 중 / 사용 불가)
 */
function SeatLegend() {
  return (
    <ul className="seat-legend" aria-label="좌석 색상 안내">
      {Object.entries(SEAT_STATE_LABELS).map(([state, label]) => (
        <li key={state}>
          <span className={`seat-legend__swatch seat--${state}`} aria-hidden="true" />
          {label}
        </li>
      ))}
    </ul>
  );
}
