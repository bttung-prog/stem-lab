"use client";

import { useState } from "react";
import {
  MeasurementTable,
  MetricCard,
  MetricGrid,
  ParamSlider,
  SimulationShell,
} from "@/components/simulations/common";

const STEPS = [
  {
    title: "Bước 1: Cho hỗn hợp muối ăn & cát vào nước",
    text: "Đổ hỗn hợp gồm muối ăn và cát sạch vào cốc chứa 100 mL nước cất tạo hỗn hợp không đồng nhất.",
  },
  {
    title: "Bước 2: Khuấy đều bằng đũa thủy tinh",
    text: "Muối ăn là chất tan sẽ hòa tan hoàn toàn vào nước; cát là chất không tan lắng xuống đáy cốc.",
  },
  {
    title: "Bước 3: Lọc qua phễu lót giấy lọc",
    text: "Rót từ từ hỗn hợp dọc theo đũa thủy tinh vào phễu lọc: cát bị giữ lại trên giấy lọc, dung dịch nước muối trong suốt chảy xuống bình hứng.",
  },
  {
    title: "Bước 4: Đun cô cạn dung dịch nước lọc",
    text: "Đun dịch lọc trong bát sứ trên lưới tản nhiệt và khuấy đều lúc gần cạn: nước bay hơi hết, thu hồi muối ăn kết tinh trong bát sứ.",
  },
];

export default function Khtn6HoaTanTachChatSim({ experiment }) {
  const [saltG, setSaltG] = useState(15);
  const [sandG, setSandG] = useState(10);
  const [stepIndex, setStepIndex] = useState(0); // 0..3
  const [records, setRecords] = useState([]);

  const totalMixG = saltG + sandG;
  // Hao hụt thực nghiệm nhỏ khi bám giấy lọc/thành cốc (~2%) để học sinh hiểu thực tế thực nghiệm
  const recoveredSandG = stepIndex >= 2 ? sandG.toFixed(1) : "0.0";
  const recoveredSaltG = stepIndex === 3 ? (saltG * 0.98).toFixed(1) : "0.0";

  const handleReset = () => {
    setStepIndex(0);
  };

  const handleRecord = () => {
    setRecords((prev) => [
      {
        id: Date.now(),
        mix: `${saltG} g muối + ${sandG} g cát`,
        stepName: STEPS[stepIndex].title,
        sandOut: `${recoveredSandG} g`,
        saltOut: `${recoveredSaltG} g`,
      },
      ...prev,
    ]);
  };

  return (
    <SimulationShell
      title={experiment.title}
      subtitle="Phân biệt chất tan – chất không tan và tách riêng cát, muối ăn bằng phương pháp lọc kết hợp cô cạn."
      badge="KHTN 6 • Tách chất"
      onRecord={handleRecord}
      onReset={handleReset}
      steps={STEPS}
      currentStep={stepIndex}
      completedSteps={Array.from({ length: stepIndex }, (_, i) => i)}
      onSelectStep={setStepIndex}
      safetyNote={experiment.safetyNote}
      controls={
        <>
          <ParamSlider
            label="Lượng muối ăn ban đầu (chất tan)"
            symbol="m_muối"
            value={saltG}
            min={5}
            max={25}
            step={5}
            unit="g"
            disabled={stepIndex > 0}
            onChange={setSaltG}
          />

          <ParamSlider
            label="Lượng cát sạch ban đầu (không tan)"
            symbol="m_cát"
            value={sandG}
            min={5}
            max={25}
            step={5}
            unit="g"
            disabled={stepIndex > 0}
            onChange={setSandG}
          />

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              disabled={stepIndex === 0}
              onClick={() => setStepIndex((s) => Math.max(0, s - 1))}
              className="cursor-pointer rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold text-text-secondary disabled:opacity-40"
            >
              ← Bước trước
            </button>
            <button
              type="button"
              disabled={stepIndex === 3}
              onClick={() => setStepIndex((s) => Math.min(3, s + 1))}
              className="flex-1 cursor-pointer rounded-xl bg-primary px-3 py-2 text-xs font-bold text-white shadow-xs hover:bg-primary-hover disabled:opacity-40"
            >
              {stepIndex < 3 ? "Thực hiện bước tiếp →" : "✓ Đã hoàn tất"}
            </button>
          </div>
        </>
      }
      metrics={
        <MetricGrid columns={3}>
          <MetricCard
            label="Khối lượng hỗn hợp đầu"
            symbol="m_hh"
            value={totalMixG}
            unit="g"
            subtext="Trong 100 mL nước cất"
            tone="sky"
          />
          <MetricCard
            label="Cát giữ trên giấy lọc"
            symbol="m_cát_thu"
            value={recoveredSandG}
            unit="g"
            subtext="Phương pháp lọc"
            tone="orange"
          />
          <MetricCard
            label="Muối ăn kết tinh thu hồi"
            symbol="m_muối_thu"
            value={recoveredSaltG}
            unit="g"
            subtext="Phương pháp cô cạn"
            tone="primary"
          />
        </MetricGrid>
      }
      bottomPanel={
        <MeasurementTable
          columns={[
            { key: "mix", label: "Hỗn hợp ban đầu" },
            { key: "stepName", label: "Bước thực hiện" },
            { key: "sandOut", label: "Cát tách được", align: "right" },
            { key: "saltOut", label: "Muối kết tinh", align: "right" },
          ]}
          rows={records}
          onRemoveRow={(id) =>
            setRecords((prev) => prev.filter((r) => r.id !== id))
          }
          onClear={() => setRecords([])}
        />
      }
    >
      <svg
        viewBox="0 0 540 240"
        className="h-60 w-full rounded-xl bg-linear-to-b from-amber-50/40 to-background"
        role="img"
        aria-label="Mô phỏng hòa tan, lọc và cô cạn tách muối với cát"
      >
        {/* BƯỚC 0 & 1: Cốc hòa tan */}
        {(stepIndex === 0 || stepIndex === 1) && (
          <g>
            <rect
              x={195}
              y={70}
              width={150}
              height={136}
              rx={10}
              fill="#ffffff"
              stroke="#0284c7"
              strokeWidth="2.8"
            />
            <rect
              x={199}
              y={104}
              width={142}
              height={98}
              rx={6}
              fill={stepIndex === 1 ? "#bae6fd" : "#e0f2fe"}
              opacity="0.8"
            />
            {/* Đũa thủy tinh khuấy ở bước 1 */}
            {stepIndex === 1 && (
              <line
                x1={295}
                y1={36}
                x2={250}
                y2={192}
                stroke="#0369a1"
                strokeWidth="4"
                strokeLinecap="round"
              />
            )}
            {/* Lớp cát nâu dưới đáy */}
            <ellipse cx={270} cy={195} rx={52} ry={8} fill="#b45309" />
            {/* Các hạt muối trắng (chỉ còn thấy khi chưa khuấy tan ở bước 0) */}
            {stepIndex === 0 &&
              Array.from({ length: 14 }).map((_, i) => (
                <circle
                  key={i}
                  cx={226 + (i * 19) % 90}
                  cy={175 + (i % 3) * 6}
                  r={2.8}
                  fill="#ffffff"
                  stroke="#94a3b8"
                />
              ))}
            <text
              x={270}
              y={52}
              textAnchor="middle"
              fill="#0f172a"
              fontSize="12"
              fontWeight="800"
            >
              {stepIndex === 0
                ? "Hỗn hợp muối ăn + cát trong nước (Chưa khuấy)"
                : "Đã khuấy đều: Muối tan hết, cát không tan lắng dưới đáy"}
            </text>
          </g>
        )}

        {/* BƯỚC 2: Lọc qua phễu giấy lọc */}
        {stepIndex === 2 && (
          <g>
            {/* Giá đỡ phễu */}
            <line x1={185} y1={32} x2={185} y2={216} stroke="#475569" strokeWidth="5" />
            <line x1={165} y1={216} x2={345} y2={216} stroke="#475569" strokeWidth="5" />
            <line x1={185} y1={96} x2={245} y2={96} stroke="#475569" strokeWidth="4" />

            {/* Phễu thủy tinh + giấy lọc */}
            <polygon
              points="220,66 310,66 272,120 272,152 258,152 258,120"
              fill="#ffffff"
              stroke="#0284c7"
              strokeWidth="2.4"
            />
            <polygon
              points="228,70 302,70 265,116"
              fill="#fefce8"
              stroke="#eab308"
              strokeWidth="1.5"
            />
            {/* Cát đọng trên giấy lọc */}
            <polygon points="246,96 284,96 265,115" fill="#b45309" />
            <text x={368} y={96} fontSize="11" fontWeight="700" fill="#92400e">
              ← Cát giữ lại trên giấy lọc
            </text>

            {/* Bình hứng dịch lọc trong suốt */}
            <rect
              x={222}
              y={146}
              width={86}
              height={66}
              rx={8}
              fill="#ffffff"
              stroke="#0284c7"
              strokeWidth="2.4"
            />
            <rect
              x={225}
              y={172}
              width={80}
              height={37}
              rx={5}
              fill="#bae6fd"
            />
            <circle cx={265} cy={160} r={3} fill="#0ea5e9" />
            <text x={368} y={188} fontSize="11" fontWeight="700" fill="#0369a1">
              ← Nước lọc (dung dịch muối)
            </text>
          </g>
        )}

        {/* BƯỚC 3: Cô cạn trong bát sứ trên lưới tản nhiệt */}
        {stepIndex === 3 && (
          <g>
            {/* Hơi nước bay lên */}
            {[240, 270, 300].map((hx) => (
              <path
                key={hx}
                d={`M${hx} 92 Q${hx - 8} 72 ${hx + 4} 52`}
                stroke="#94a3b8"
                strokeWidth="2.2"
                fill="none"
                strokeDasharray="4 3"
              />
            ))}
            <text
              x={270}
              y={38}
              textAnchor="middle"
              fontSize="11.5"
              fontWeight="800"
              fill="#166534"
            >
              Nước bay hơi hết — Thu được muối ăn kết tinh trắng trong bát sứ
            </text>

            {/* Bát sứ */}
            <path
              d="M196 108 Q270 162 344 108 Z"
              fill="#ffffff"
              stroke="#475569"
              strokeWidth="2.6"
            />
            {/* Muối ăn kết tinh trong lòng bát sứ */}
            <ellipse
              cx={270}
              cy={122}
              rx={46}
              ry={9}
              fill="#f8fafc"
              stroke="#cbd5e1"
              strokeWidth="1.8"
            />

            {/* Kiềng đun + lưới tản nhiệt + đèn cồn */}
            <line x1={182} y1={140} x2={358} y2={140} stroke="#334155" strokeWidth="3.5" />
            <line x1={202} y1={140} x2={192} y2={212} stroke="#475569" strokeWidth="3" />
            <line x1={338} y1={140} x2={348} y2={212} stroke="#475569" strokeWidth="3" />

            <rect
              x={244}
              y={180}
              width={52}
              height={32}
              rx={6}
              fill="#e2e8f0"
              stroke="#64748b"
              strokeWidth="2"
            />
            <path
              d="M270 145 C279 160 279 175 270 178 C261 175 261 160 270 145 Z"
              fill="#f97316"
            />
          </g>
        )}
      </svg>
    </SimulationShell>
  );
}
