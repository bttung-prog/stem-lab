"use client";

import { useState } from "react";
import {
  MeasurementTable,
  MetricCard,
  MetricGrid,
  SafetyBanner,
  SimulationShell,
} from "@/components/simulations/common";

const ORGANELLE_INFO = {
  wall: {
    name: "Thành tế bào (Chỉ có ở tế bào thực vật)",
    desc: "Bao bên ngoài màng tế bào, cấu tạo chủ yếu từ cellulose giúp quy định hình đa giác cứng cáp và bảo vệ tế bào biểu bì hành.",
  },
  membrane: {
    name: "Màng tế bào",
    desc: "Bao bọc tế bào chất (ở tế bào thực vật nằm sát phía trong thành tế bào), kiểm soát sự trao đổi chất ra vào tế bào.",
  },
  cytoplasm: {
    name: "Tế bào chất",
    desc: "Chất keo lỏng nằm giữa màng tế bào và nhân, là nơi diễn ra hầu hết các hoạt động sống cơ bản của tế bào. Lưu ý: tế bào biểu bì vảy hành tây không có lục lạp!",
  },
  nucleus: {
    name: "Nhân tế bào",
    desc: "Bào quan bắt màu đậm nhất khi nhuộm bằng dung dịch iodine loãng hoặc xanh methylene; chứa vật chất di truyền điều khiển hoạt động sống của tế bào.",
  },
};

export default function Khtn6QuanSatTeBaoSim({ experiment }) {
  const [activityId, setActivityId] = useState("te-bao-thuc-vat");
  const [stained, setStained] = useState(true);
  const [lamenAngle, setLamenAngle] = useState("45"); // "45" chuẩn | "0" tạo bọt khí
  const [mag, setMag] = useState(400); // 100 | 400
  const [selectedPart, setSelectedPart] = useState("nucleus");
  const [records, setRecords] = useState([]);

  const isPlant = activityId === "te-bao-thuc-vat";
  const activePartKey =
    !isPlant && selectedPart === "wall" ? "membrane" : selectedPart;
  const partMeta = ORGANELLE_INFO[activePartKey];

  const handleReset = () => {
    setStained(true);
    setLamenAngle("45");
    setMag(400);
    setSelectedPart("nucleus");
  };

  const handleRecord = () => {
    setRecords((prev) => [
      {
        id: Date.now(),
        sample: isPlant
          ? "Biểu bì vảy hành tây (Thực vật)"
          : "Niêm mạc miệng cố định (Động vật)",
        stain: !stained
          ? "Chưa nhuộm (nhân mờ)"
          : isPlant
            ? "Dung dịch iodine loãng"
            : "Dung dịch xanh methylene",
        mag: `${mag}x`,
        feature: isPlant
          ? "Hình đa giác xếp khít, có thành tế bào, không có lục lạp"
          : "Hình bầu dục mềm mại, không có thành tế bào",
      },
      ...prev,
    ]);
  };

  return (
    <SimulationShell
      title={experiment.title}
      subtitle="Làm tiêu bản, chọn đúng thuốc nhuộm và bấm trực tiếp vào từng bộ phận trên tế bào để đối chiếu tế bào thực vật – động vật."
      badge="KHTN 6 • Tế bào học"
      activities={experiment.activities}
      activeActivityId={activityId}
      onActivityChange={(id) => {
        setActivityId(id);
        if (id === "te-bao-dong-vat" && selectedPart === "wall") {
          setSelectedPart("membrane");
        }
      }}
      onRecord={handleRecord}
      onReset={handleReset}
      safetyNote={experiment.safetyNote}
      controls={
        <>
          <div>
            <label className="block text-xs font-bold text-text-primary">
              Độ phóng đại kính hiển vi
            </label>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {[100, 400].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMag(m)}
                  className={`cursor-pointer rounded-xl border py-2 text-xs font-bold ${
                    mag === m
                      ? "border-primary bg-primary text-white"
                      : "border-border bg-background text-text-secondary"
                  }`}
                >
                  {m}x (10x × {m / 10}x)
                </button>
              ))}
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold text-text-primary">
            <input
              type="checkbox"
              checked={stained}
              onChange={(e) => setStained(e.target.checked)}
              className="accent-primary"
            />
            {isPlant
              ? "Nhuộm dung dịch iodine (lugol) loãng"
              : "Tiêu bản đã nhuộm xanh methylene"}
          </label>

          {isPlant && (
            <div>
              <label className="block text-xs font-bold text-text-primary">
                Kỹ thuật đậy lamen lên giọt tiêu bản
              </label>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setLamenAngle("45")}
                  className={`cursor-pointer rounded-xl border px-2.5 py-2 text-xs font-semibold ${
                    lamenAngle === "45"
                      ? "border-primary bg-secondary-light text-primary-dark"
                      : "border-border bg-background text-text-secondary"
                  }`}
                >
                  ✓ Nghiêng 45° hạ từ từ
                </button>
                <button
                  type="button"
                  onClick={() => setLamenAngle("0")}
                  className={`cursor-pointer rounded-xl border px-2.5 py-2 text-xs font-semibold ${
                    lamenAngle === "0"
                      ? "border-amber-400 bg-amber-50 text-amber-900"
                      : "border-border bg-background text-text-secondary"
                  }`}
                >
                  • Thả sập ngang (bọt khí)
                </button>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-text-primary">
              Bấm chọn thành phần tế bào để tra cứu
            </label>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {isPlant && (
                <button
                  type="button"
                  onClick={() => setSelectedPart("wall")}
                  className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                    activePartKey === "wall"
                      ? "border-primary bg-primary text-white"
                      : "border-border bg-background text-text-secondary"
                  }`}
                >
                  Thành tế bào
                </button>
              )}
              {[
                { k: "membrane", lbl: "Màng tế bào" },
                { k: "cytoplasm", lbl: "Tế bào chất" },
                { k: "nucleus", lbl: "Nhân tế bào" },
              ].map((item) => (
                <button
                  key={item.k}
                  type="button"
                  onClick={() => setSelectedPart(item.k)}
                  className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                    activePartKey === item.k
                      ? "border-primary bg-primary text-white"
                      : "border-border bg-background text-text-secondary"
                  }`}
                >
                  {item.lbl}
                </button>
              ))}
            </div>
          </div>
        </>
      }
      metrics={
        <MetricGrid columns={3}>
          <MetricCard
            label="Mẫu tiêu bản"
            value={isPlant ? "Biểu bì vảy hành" : "Niêm mạc miệng"}
            subtext={isPlant ? "Tế bào thực vật" : "Tế bào động vật"}
            tone="primary"
          />
          <MetricCard
            label="Thuốc nhuộm sử dụng"
            value={
              !stained
                ? "Chưa nhuộm"
                : isPlant
                  ? "Iodine loãng"
                  : "Xanh methylene"
            }
            subtext="Giúp nhân tế bào nổi rõ"
            tone="sky"
          />
          <MetricCard
            label="Thành tế bào & Lục lạp"
            value={isPlant ? "Có thành / Không lục lạp" : "Không có cả hai"}
            tone="orange"
          />
        </MetricGrid>
      }
      bottomPanel={
        <div className="space-y-4">
          <div className="rounded-2xl border border-primary/30 bg-secondary-light/60 p-4 text-xs leading-relaxed">
            <p className="font-extrabold text-primary-dark">
              🔍 {partMeta.name}
            </p>
            <p className="mt-1 text-text-secondary">{partMeta.desc}</p>
          </div>

          <MeasurementTable
            columns={[
              { key: "sample", label: "Mẫu quan sát" },
              { key: "stain", label: "Thuốc nhuộm" },
              { key: "mag", label: "Phóng đại", align: "center" },
              { key: "feature", label: "Đặc điểm nhận dạng" },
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
      <div className="space-y-3">
        {isPlant && lamenAngle === "0" && (
          <SafetyBanner
            variant="warning"
            title="Xuất hiện bọt khí trên tiêu bản!"
            message="Hạ lamen sập ngang làm kẹt các bọt khí hình tròn có viền đen dày che khuất tế bào. Cần đặt cạnh lamen nghiêng 45° chạm mép giọt nước rồi hạ từ từ."
          />
        )}

        <div className="flex flex-col items-center justify-center py-1">
          <div className="relative flex h-60 w-60 items-center justify-center overflow-hidden rounded-full border-8 border-slate-800 bg-amber-50/40 shadow-inner">
            <svg
              viewBox="0 0 220 220"
              className="h-full w-full transition-transform duration-200"
              style={{ transform: `scale(${mag === 400 ? 1.35 : 0.92})` }}
            >
              {isPlant ? (
                <>
                  {/* Mạng lưới tế bào biểu bì vảy hành hình đa giác kéo dài xếp khít */}
                  {[
                    { x: 18, y: 36 },
                    { x: 96, y: 36 },
                    { x: 54, y: 84 },
                    { x: 132, y: 84 },
                    { x: 18, y: 132 },
                    { x: 96, y: 132 },
                  ].map((pos, idx) => (
                    <g key={idx}>
                      {/* Thành tế bào ngoài */}
                      <rect
                        x={pos.x}
                        y={pos.y}
                        width={74}
                        height={44}
                        rx={6}
                        fill={
                          stained ? "#fef3c7" : "#f8fafc"
                        }
                        stroke={
                          activePartKey === "wall" ? "#16a34a" : "#92400e"
                        }
                        strokeWidth={activePartKey === "wall" ? "4" : "2.4"}
                        onClick={() => setSelectedPart("wall")}
                        className="cursor-pointer"
                      />
                      {/* Màng tế bào sát trong & tế bào chất */}
                      <rect
                        x={pos.x + 4}
                        y={pos.y + 4}
                        width={66}
                        height={36}
                        rx={4}
                        fill={
                          activePartKey === "cytoplasm"
                            ? "#fde68a"
                            : stained
                              ? "#fef9c3"
                              : "#ffffff"
                        }
                        stroke={
                          activePartKey === "membrane" ? "#0284c7" : "#d97706"
                        }
                        strokeWidth={activePartKey === "membrane" ? "2.4" : "1"}
                        onClick={() => setSelectedPart("cytoplasm")}
                        className="cursor-pointer"
                      />
                      {/* Nhân tế bào bắt màu nâu vàng của iodine */}
                      <circle
                        cx={pos.x + 36}
                        cy={pos.y + 22}
                        r={6.5}
                        fill={
                          stained ? "#b45309" : "rgba(148,163,184,0.35)"
                        }
                        stroke={
                          activePartKey === "nucleus" ? "#16a34a" : "none"
                        }
                        strokeWidth="2.5"
                        onClick={() => setSelectedPart("nucleus")}
                        className="cursor-pointer"
                      />
                    </g>
                  ))}

                  {/* Bọt khí viền đen đậm nếu đậy lamen sai kỹ thuật */}
                  {lamenAngle === "0" && (
                    <>
                      <circle
                        cx={85}
                        cy={95}
                        r={16}
                        fill="rgba(255,255,255,0.85)"
                        stroke="#0f172a"
                        strokeWidth="4.5"
                      />
                      <circle
                        cx={145}
                        cy={138}
                        r={11}
                        fill="rgba(255,255,255,0.85)"
                        stroke="#0f172a"
                        strokeWidth="4"
                      />
                    </>
                  )}
                </>
              ) : (
                <>
                  {/* Tế bào niêm mạc miệng: hình tròn/bầu dục mềm mại, nằm tách rời, nhuộm xanh methylene */}
                  {[
                    { cx: 74, cy: 78, rx: 32, ry: 25 },
                    { cx: 146, cy: 96, rx: 30, ry: 27 },
                    { cx: 96, cy: 148, rx: 34, ry: 24 },
                  ].map((c, idx) => (
                    <g key={idx}>
                      <ellipse
                        cx={c.cx}
                        cy={c.cy}
                        rx={c.rx}
                        ry={c.ry}
                        fill={
                          activePartKey === "cytoplasm"
                            ? "#bae6fd"
                            : stained
                              ? "#e0f2fe"
                              : "#f8fafc"
                        }
                        stroke={
                          activePartKey === "membrane" ? "#16a34a" : "#0284c7"
                        }
                        strokeWidth={activePartKey === "membrane" ? "3.2" : "1.8"}
                        onClick={() => setSelectedPart("membrane")}
                        className="cursor-pointer"
                      />
                      <circle
                        cx={c.cx + 3}
                        cy={c.cy - 1}
                        r={6.5}
                        fill={
                          stained ? "#1d4ed8" : "rgba(148,163,184,0.35)"
                        }
                        stroke={
                          activePartKey === "nucleus" ? "#f97316" : "none"
                        }
                        strokeWidth="2.5"
                        onClick={() => setSelectedPart("nucleus")}
                        className="cursor-pointer"
                      />
                    </g>
                  ))}
                </>
              )}
            </svg>
          </div>
          <p className="mt-2 text-xs text-text-muted">
            Nhấn trực tiếp vào thành tế bào, màng hoặc nhân trên hình để xem giải
            thích ({mag}x)
          </p>
        </div>
      </div>
    </SimulationShell>
  );
}
