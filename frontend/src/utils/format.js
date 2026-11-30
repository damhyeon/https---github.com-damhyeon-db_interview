/**
 * 파일: src/utils/format.js
 * 역할: 화면에 숫자/날짜/상태를 보기 좋게 표시하는 함수와 상수 모음입니다.
 */

/** seats.condition_status 값 → 화면 표시 이름 */
export const CONDITION_LABELS = {
  NORMAL: '정상',
  MAINTENANCE: '점검 중',
  DISABLED: '사용 불가',
};

/**
 * 분 단위 숫자를 '2시간 10분' 같은 글자로 바꿉니다.
 * @param {number|null|undefined} minutes
 * @returns {string}
 */
export function formatMinutes(minutes) {
  if (minutes === null || minutes === undefined) return '-';
  const total = Math.max(0, Math.round(minutes));
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  if (hours === 0) return `${rest}분`;
  if (rest === 0) return `${hours}시간`;
  return `${hours}시간 ${rest}분`;
}

/**
 * 금액을 '12,000원' 형식으로 바꿉니다.
 * @param {number} won
 * @returns {string}
 */
export function formatPrice(won) {
  return `${Number(won || 0).toLocaleString('ko-KR')}원`;
}

/**
 * DB 의 'YYYY-MM-DD HH:mm:ss' 문자열을 'YYYY-MM-DD HH:mm' 까지만 잘라서 보여줍니다.
 * (백엔드 db.js 에서 dateStrings: true 로 받아서 이미 문자열입니다)
 * @param {string|null} value
 * @returns {string}
 */
export function formatDateTime(value) {
  if (!value) return '-';
  return String(value).slice(0, 16);
}

/**
 * 이용 중인 기록의 "실제 남은 시간"을 계산합니다.
 * remaining_minutes 는 퇴실할 때 차감되므로, 이용 중에는 지난 시간(elapsed_minutes)을 빼서 보여줍니다.
 * @param {{ remaining_minutes: number, elapsed_minutes: number }} usage
 * @returns {number} 남은 분 (0 이하이면 시간 초과)
 */
export function getLeftMinutes(usage) {
  return (usage?.remaining_minutes ?? 0) - (usage?.elapsed_minutes ?? 0);
}

/**
 * 좌석 하나의 화면 상태를 정합니다. (SeatMap 색상 결정에 사용)
 *  - 'disabled'    : condition_status = DISABLED
 *  - 'maintenance' : condition_status = MAINTENANCE
 *  - 'mine'        : 내가 앉아 있는 좌석
 *  - 'occupied'    : 다른 사람이 앉아 있는 좌석
 *  - 'available'   : 앉을 수 있는 빈 좌석
 * @param {object} seat
 * @returns {'disabled'|'maintenance'|'mine'|'occupied'|'available'}
 */
export function getSeatState(seat) {
  if (seat.condition_status === 'DISABLED') return 'disabled';
  if (seat.condition_status === 'MAINTENANCE') return 'maintenance';
  if (seat.is_mine) return 'mine';
  if (seat.is_occupied) return 'occupied';
  return 'available';
}

/** getSeatState 결과 → 화면 표시 이름 */
export const SEAT_STATE_LABELS = {
  available: '빈 좌석',
  occupied: '사용 중',
  mine: '내 좌석',
  maintenance: '점검 중',
  disabled: '사용 불가',
};
