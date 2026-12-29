/**
 * File gộp tự động toàn bộ mô phỏng của 4 khối lớp (6, 7, 8, 9).
 * Các thành viên KHÔNG cần sửa file này — chỉ cần đăng ký bài trong `grade6..9/index.js` của riêng mình
 * để tránh hoàn toàn xung đột Git (merge conflict).
 */

import { GRADE_6_SIMULATIONS } from "./grade6";
import { GRADE_7_SIMULATIONS } from "./grade7";
import { GRADE_8_SIMULATIONS } from "./grade8";
import { GRADE_9_SIMULATIONS } from "./grade9";

export const SIMULATION_REGISTRY = {
  ...GRADE_6_SIMULATIONS,
  ...GRADE_7_SIMULATIONS,
  ...GRADE_8_SIMULATIONS,
  ...GRADE_9_SIMULATIONS,
};

export function getSimulationComponent(experimentId) {
  return SIMULATION_REGISTRY[experimentId] || null;
}

export function hasSimulation(experimentId) {
  return Boolean(SIMULATION_REGISTRY[experimentId]);
}
