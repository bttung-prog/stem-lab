/**
 * KHÔNG GIAN CODE RIÊNG — THÀNH VIÊN PHỤ TRÁCH LỚP 6
 *
 * Đăng ký toàn bộ 10 bài thí nghiệm mô phỏng Lớp 6 (8 bài KHTN 6 + 2 bài Toán 6).
 * Khớp 100% với mã `id` trong `src/constants/grade6.js`.
 */

import Khtn6ChuyenTheSim from "./Khtn6ChuyenTheSim";
import Khtn6HoaTanTachChatSim from "./Khtn6HoaTanTachChatSim";
import Khtn6KinhHienViSim from "./Khtn6KinhHienViSim";
import Khtn6LucNangLuongSim from "./Khtn6LucNangLuongSim";
import Khtn6OxygenKhongKhiSim from "./Khtn6OxygenKhongKhiSim";
import Khtn6PhepDoSim from "./Khtn6PhepDoSim";
import Khtn6QuanSatTeBaoSim from "./Khtn6QuanSatTeBaoSim";
import Khtn6ViKhuanNguyenSinhSim from "./Khtn6ViKhuanNguyenSinhSim";
import Toan6TinhDoiXungSim from "./Toan6TinhDoiXungSim";
import Toan6XacSuatThucNghiemSim from "./Toan6XacSuatThucNghiemSim";

export const GRADE_6_SIMULATIONS = {
  // KHTN 6 — Vật lý
  "khtn6-phep-do": Khtn6PhepDoSim,
  "khtn6-chuyen-the": Khtn6ChuyenTheSim,
  "khtn6-luc-nang-luong": Khtn6LucNangLuongSim,

  // KHTN 6 — Hóa học
  "khtn6-oxygen-khong-khi": Khtn6OxygenKhongKhiSim,
  "khtn6-hoa-tan-tach-chat": Khtn6HoaTanTachChatSim,

  // KHTN 6 — Sinh học
  "khtn6-kinh-hien-vi": Khtn6KinhHienViSim,
  "khtn6-quan-sat-te-bao": Khtn6QuanSatTeBaoSim,
  "khtn6-vi-khuan-nguyen-sinh": Khtn6ViKhuanNguyenSinhSim,

  // Toán 6 — Hình học & Thống kê - Xác suất
  "toan6-tinh-doi-xung": Toan6TinhDoiXungSim,
  "toan6-xac-suat-thuc-nghiem": Toan6XacSuatThucNghiemSim,
};
