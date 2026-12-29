"use client";

import { useEffect, useState } from "react";
import {
  MeasurementTable,
  MetricCard,
  MetricGrid,
  SafetyBanner,
  SimulationShell,
} from "@/components/simulations/common";

const STAGES = [
  "Chuẩn bị chậu dung dịch & ống chia 5 vạch",
  "Đốt nến cháy sáng ngoài không khí",
  "Úp kín ống thủy tinh chia 5 vạch lên nến",
  "Nến tắt & hệ nguội — Đọc vạch mực nước dâng",
];

export default function Khtn6OxygenKhongKhiSim({ experiment }) {
  const [solutionType, setSolutionType] = useState("alkali"); // "alkali" | "water"
  const [stage, setStage] = useState(0); // 0..3
  const [progress, setProgress] = useState(0); // 0..100 trong stage 2->3
  const [records, setRecords] = useState([]);

  useEffect(() => {
    if (stage !== 2) return undefined;
    const id = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          setStage(3);
          return 100;
        }
        return prev + 4;
      });
    }, 110);
    return () => clearInterval(id);
  }, [stage]);

  // Tỉ lệ nước dâng thực nghiệm gần đúng:
  // - Dùng dung dịch kiềm loãng hấp thụ CO2: dâng xấp xỉ ~19.5% (~1/5 ống)
  // - Dùng nước thường (CO2 ít tan hết): chỉ dâng khoảng ~15.5%
  const targetRisePct = solutionType === "alkali" ? 19.6 : 15.8;
  const currentRisePct =
    stage < 2
      ? 0
      : stage === 2
        ? Number(((progress / 100) * targetRisePct).toFixed(1))
        : targetRisePct;

  // Nến tắt khi O2 giảm từ 21% xuống khoảng ~14.5% (khi progress đạt ~65%)
  const flameAlive = stage === 1 || (stage === 2 && progress < 68);
  const flameScale =
    stage === 1 ? 1 : stage === 2 ? Math.max(0.2, 1 - progress / 72) : 0;

  const remainingO2Pct =
    stage < 2
      ? 21.0
      : Number((21.0 - Math.min(1, progress / 68) * 6.4).toFixed(1));

  const handleReset = () => {
    setStage(0);
    setProgress(0);
  };

  const handleRecord = () => {
    setRecords((prev) => [
      {
        id: Date.now(),
        solution:
          solutionType === "alkali"
            ? "Dung dịch kiềm loãng pha màu (hấp thụ CO₂)"
            : "Nước màu thông thường (còn dư CO₂)",
        stageLabel: STAGES[stage],
        rise: `${currentRisePct.toFixed(1)}% (~${(currentRisePct / 20).toFixed(2)}/5 ống)`,
        note:
          stage === 3
            ? "Ước lượng gần đúng ~1/5 thể tích không khí"
            : "Chưa kết thúc quá trình nguội",
      },
      ...prev,
    ]);
  };

  return (
    <SimulationShell
      title={experiment.title}
      subtitle="Mô phỏng thí nghiệm đốt nến trong ống chia 5 phần thể tích bằng nhau và phân tích các yếu tố ảnh hưởng đến độ chính xác."
      badge="KHTN 6 • Không khí"
      onRecord={handleRecord}
      onReset={handleReset}
      steps={STAGES}
      currentStep={stage}
      completedSteps={Array.from({ length: stage }, (_, i) => i)}
      safetyNote={experiment.safetyNote}
      controls={
        <>
          <div>
            <label className="block text-xs font-bold text-text-primary">
              Chất lỏng trong chậu thí nghiệm
            </label>
            <div className="mt-1.5 space-y-1.5">
              <button
                type="button"
                disabled={stage === 2}
                onClick={() => {
                  setSolutionType("alkali");
                  handleReset();
                }}
                className={`w-full cursor-pointer rounded-xl border px-3 py-2 text-left text-xs font-semibold ${
                  solutionType === "alkali"
                    ? "border-primary bg-secondary-light text-primary-dark"
                    : "border-border bg-background text-text-secondary"
                }`}
              >
                ✓ Dung dịch kiềm loãng pha màu (Hấp thụ bớt khí CO₂)
              </button>
              <button
                type="button"
                disabled={stage === 2}
                onClick={() => {
                  setSolutionType("water");
                  handleReset();
                }}
                className={`w-full cursor-pointer rounded-xl border px-3 py-2 text-left text-xs font-semibold ${
                  solutionType === "water"
                    ? "border-amber-400 bg-amber-50 text-amber-900"
                    : "border-border bg-background text-text-secondary"
                }`}
              >
                • Nước pha màu thường (Đối chiếu sai số do CO₂)
              </button>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            {stage === 0 && (
              <button
                type="button"
                onClick={() => setStage(1)}
                className="w-full cursor-pointer rounded-xl bg-accent-orange px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-orange-600"
              >
                🔥 Bước 1: Châm lửa đốt nến
              </button>
            )}
            {stage === 1 && (
              <button
                type="button"
                onClick={() => {
                  setProgress(0);
                  setStage(2);
                }}
                className="w-full cursor-pointer rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-primary-hover"
              >
                ⬇ Bước 2: Úp kín ống chia 5 vạch lên nến
              </button>
            )}
            {stage === 2 && (
              <div className="rounded-xl border border-primary/30 bg-secondary-light px-3 py-2 text-center text-xs font-semibold text-primary-dark">
                Đang diễn ra phản ứng cháy &amp; làm nguội ({progress}%)...
              </div>
            )}
            {stage === 3 && (
              <button
                type="button"
                onClick={handleReset}
                className="w-full cursor-pointer rounded-xl border border-border bg-background px-4 py-2 text-xs font-bold text-text-primary hover:bg-surface"
              >
                ↺ Thực hiện lại thí nghiệm
              </button>
            )}
          </div>
        </>
      }
      metrics={
        <MetricGrid columns={3}>
          <MetricCard
            label="Mực chất lỏng dâng trong ống"
            symbol="V_dâng"
            value={currentRisePct.toFixed(1)}
            unit="%"
            subtext={`Xấp xỉ ${(currentRisePct / 20).toFixed(2)} / 5 thể tích ống`}
            tone="primary"
          />
          <MetricCard
            label="Thành phần O₂ thực tế (không khí khô)"
            value="~21%"
            subtext="~78% Nitrogen, ~1% khí khác"
            tone="sky"
          />
          <MetricCard
            label="Lượng O₂ còn lại trong ống"
            value={remainingO2Pct.toFixed(1)}
            unit="%"
            subtext="Nến tắt khi O₂ giảm xuống ~14–15%"
            tone="orange"
          />
        </MetricGrid>
      }
      bottomPanel={
        <div className="space-y-4">
          <SafetyBanner
            variant="info"
            title="Vì sao thí nghiệm úp ống lên nến chỉ cho kết quả gần đúng (~1/5)?"
            message="1) Nến cháy sinh ra khí CO₂ và hơi nước chiếm thể tích (nếu dùng nước thường thay vì dung dịch kiềm, CO₂ còn dư làm nước dâng ít hơn 1/5). 2) Ngọn nến tắt ngay khi nồng độ O₂ giảm xuống khoảng 14–15% chứ không tiêu thụ hết sạch 100% O₂. 3) Không khí nóng lên khi nến cháy rồi co lại khi nguội làm thay đổi áp suất trong ống."
          />

          <MeasurementTable
            columns={[
              { key: "solution", label: "Chất lỏng trong chậu" },
              { key: "stageLabel", label: "Giai đoạn" },
              { key: "rise", label: "Mực chất lỏng dâng", align: "right" },
              { key: "note", label: "Nhận xét khoa học" },
            ]}
            rows={records}
            onRemoveRow={(id) =>
              setRecords((prev) => prev.filter((r) => r.id !== id))
            }
            onClear={() => setRecords([])}
          />
        </div>
      }
    >
      <svg
        viewBox="0 0 520 250"
        className="h-64 w-full rounded-xl bg-linear-to-b from-sky-50/50 to-background"
        role="img"
        aria-label="Mô phỏng úp ống thủy tinh chia 5 vạch lên ngọn nến"
      >
        {/* Chậu thủy tinh */}
        <rect
          x={110}
          y={170}
          width={300}
          height={62}
          rx={10}
          fill="#ffffff"
          stroke="#0284c7"
          strokeWidth="2.8"
        />
        <rect
          x={114}
          y={192}
          width={292}
          height={36}
          rx={6}
          fill={solutionType === "alkali" ? "#38bdf8" : "#60a5fa"}
          opacity="0.65"
        />

        {/* Đế nổi + cây nến */}
        <rect x={238} y={184} width={44} height={10} rx={4} fill="#94a3b8" />
        <rect
          x={251}
          y={144}
          width={18}
          height={40}
          rx={3}
          fill="#fef08a"
          stroke="#ca8a04"
          strokeWidth="1.6"
        />
        <line x1={260} y1={138} x2={260} y2={144} stroke="#1e293b" strokeWidth="2" />

        {/* Ngọn lửa nến */}
        {flameAlive && (
          <g
            transform={`translate(260, 138) scale(${flameScale}) translate(-260, -138)`}
          >
            <path
              d="M260 112 C268 124 268 136 260 138 C252 136 252 124 260 112 Z"
              fill="#f97316"
            />
            <path
              d="M260 120 C264 127 264 135 260 137 C256 135 256 127 260 120 Z"
              fill="#fde047"
            />
          </g>
        )}

        {/* Ống thủy tinh chia 5 phần bằng nhau (cao 150 px từ y = 42 đến y = 192) */}
        <g transform={`translate(0, ${stage >= 2 ? 0 : -26})`}>
          {/* Phần chất lỏng dâng lên bên trong ống */}
          {stage >= 2 && currentRisePct > 0 && (
            <rect
              x={214}
              y={192 - (currentRisePct / 100) * 150}
              width={92}
              height={(currentRisePct / 100) * 150}
              fill={solutionType === "alkali" ? "#0ea5e9" : "#3b82f6"}
              opacity="0.55"
            />
          )}

          <rect
            x={212}
            y={42}
            width={96}
            height={165}
            rx={6}
            fill="rgba(255,255,255,0.22)"
            stroke="#0369a1"
            strokeWidth="2.6"
          />
          {/* Nắp kín trên đỉnh ống */}
          <rect x={206} y={34} width={108} height={10} rx={4} fill="#334155" />

          {/* 5 vạch chia thể tích đều nhau (từ mặt thoáng y = 192 lên y = 42, mỗi vạch 30 px = 1/5) */}
          {[1, 2, 3, 4, 5].map((v) => {
            const y = 192 - v * 30;
            return (
              <g key={v}>
                <line
                  x1={290}
                  y1={y}
                  x2={308}
                  y2={y}
                  stroke="#0f172a"
                  strokeWidth="2"
                />
                <text
                  x={316}
                  y={y + 4}
                  fontSize="10.5"
                  fontWeight="800"
                  fill="#0369a1"
                >
                  {v}/5
                </text>
              </g>
            );
          })}
        </g>
      </svg>
    </SimulationShell>
  );
}
