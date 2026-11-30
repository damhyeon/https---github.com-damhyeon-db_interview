/**
 * 파일: src/utils/validate.js
 * 역할: 요청 값(req.body, req.params)을 검사하는 도우미 함수 모음입니다.
 *       값이 잘못되면 400 HttpError 를 던지므로, 컨트롤러는 "검사 통과한 값"만 받아서 쓰면 됩니다.
 */
import HttpError from './HttpError.js';

/**
 * 문자열 값을 검사하고 앞뒤 공백을 제거해서 돌려줍니다.
 * @param {unknown} value 검사할 값
 * @param {string} label  에러 메시지에 보여줄 항목 이름 (예: '아이디')
 * @param {{ min?: number, max?: number }} [range] 허용 글자 수
 * @returns {string}
 */
export function requireText(value, label, { min = 1, max = 255 } = {}) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new HttpError(400, `${label} 값을 입력해 주세요.`);
  }
  const text = value.trim();
  if (text.length < min || text.length > max) {
    throw new HttpError(400, `${label}은(는) ${min}~${max}자로 입력해 주세요.`);
  }
  return text;
}

/**
 * 정수 값을 검사해서 number 로 돌려줍니다. ('12' 같은 문자열 숫자도 허용)
 * @param {unknown} value 검사할 값
 * @param {string} label  에러 메시지에 보여줄 항목 이름
 * @param {{ min?: number, max?: number }} [range] 허용 범위
 * @returns {number}
 */
export function requireInt(value, label, { min = Number.MIN_SAFE_INTEGER, max = Number.MAX_SAFE_INTEGER } = {}) {
  const num = Number(value);
  if (value === '' || value === null || value === undefined || !Number.isInteger(num)) {
    throw new HttpError(400, `${label}은(는) 정수로 입력해 주세요.`);
  }
  if (num < min || num > max) {
    throw new HttpError(400, `${label}은(는) ${min} 이상 ${max} 이하로 입력해 주세요.`);
  }
  return num;
}

/**
 * 값이 허용된 목록 중 하나인지 검사합니다. (예: 좌석 상태 'NORMAL' | 'MAINTENANCE' | 'DISABLED')
 * @param {unknown} value 검사할 값
 * @param {string} label  에러 메시지에 보여줄 항목 이름
 * @param {string[]} allowed 허용되는 값 목록
 * @returns {string}
 */
export function requireOneOf(value, label, allowed) {
  if (!allowed.includes(value)) {
    throw new HttpError(400, `${label}은(는) ${allowed.join(', ')} 중 하나여야 합니다.`);
  }
  return value;
}
