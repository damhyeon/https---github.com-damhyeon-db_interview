/**
 * 파일: src/controllers/dashboardController.js
 * 역할: [관리자] 대시보드 요약 통계 요청을 처리합니다.
 */
import * as dashboardModel from '../models/dashboardModel.js';

/**
 * GET /api/admin/dashboard  — 좌석 현황, 회원 수, 판매 현황 숫자 모음
 */
export async function getDashboard(req, res) {
  res.json(await dashboardModel.getSummary());
}
