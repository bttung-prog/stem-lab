"use client";

import { useState } from "react";
import {
  MeasurementTable,
  MetricCard,
  MetricGrid,
  ParamSlider,
  SafetyBanner,
  SimulationShell,
} from "@/components/simulations/common";

const LENS_POWERS = [
  { power: 5, idealCm: 10 },
  { power: 10, idealCm: 6 },
];

const OBJECTIVES = [
  { power: 4, idealCoarse: 55, label: "4x (Ngắn - Quét mẫu)" },
  { power: 10, idealCoarse: 48, label: "10x (Trung bình)" },
  { power: 40, idealCoarse: 36, label: "40x (Dài - Chi tiết)" },
];

export default function Khtn6KinhHienViSim({ experiment }) {
  const [activityId, setActivityId] = useState("su-dung-kinh-lup");
  const [records, setRecords] = useState([]);

  // Tab 1: Kính lúp cầm tay
  const [magnifierPower, setMagnifierPower] = useState(5);
  const [distanceCm, setDistanceCm] = useState(10);

  // Tab 2: Kính hiển vi quang học (thị kính 10x)
  const eyepiecePower = 10;
  const [lampOn, setLampOn] = useState(true);
  const [slideClamped, setSlideClamped] = useState(true);
  const [objPower, setObjPower] = useState(4);
  const [coarseKnob, setCoarseKnob] = useState(54); // 0..100 (càng nhỏ càng hạ sát tiêu bản)
  const [fineKnob, setFineKnob] = useState(0); // -10..10 (lý tưởng = +2)

  const lensMeta =
    LENS_POWERS.find((l) => l.power === magnifierPower) || LENS_POWERS[0];
  const lensBlurPx = Number(
    Math.min(7, Math.abs(distanceCm - lensMeta.idealCm) * 0.85).toFixed(1)
  );

  const objMeta =
    OBJECTIVES.find((o) => o.power === objPower) || OBJECTIVES[0];
  const totalMag = eyepiecePower * objPower;

  // Nguy cơ chạm vỡ lamen nếu vật kính 40x mà vặn ốc sơ cấp hạ xuống < 15
  const slideCracked = objPower === 40 && coarseKnob < 15;
  const focusDiff = Math.abs(coarseKnob + fineKnob * 0.4 - objMeta.idealCoarse);
  const microscopeBlurPx = !lampOn
    ? 0
    : Number(Math.min(9, focusDiff * 0.35).toFixed(1));
  const isSharp =
    activityId === "su-dung-kinh-lup"
      ? lensBlurPx <= 0.9
      : lampOn && !slideCracked && microscopeBlurPx <= 1.1;

  const handleReset = () => {
    setMagnifierPower(5);
    setDistanceCm(10);
    setLampOn(true);
    setSlideClamped(true);
    setObjPower(4);
    setCoarseKnob(55);
    setFineKnob(0);
  };

  const handleRecord = () => {
    if (activityId === "su-dung-kinh-lup") {
      setRecords((prev) => [
        {
          id: Date.now(),
          device: `Kính lúp cầm tay ${magnifierPower}x`,
          mag: `${magnifierPower}x`,
          setting: `Khoảng cách kính – lá = ${distanceCm} cm`,
          quality: lensBlurPx <= 0.9 ? "Ảnh rõ nét" : `Ảnh mờ (blur ${lensBlurPx}px)`,
        },
        ...prev,
      ]);
    } else {
      setRecords((prev) => [
        {
          id: Date.now(),
          device: `Kính hiển vi (Thị kính 10x × Vật kính ${objPower}x)`,
          mag: `${totalMag}x`,
          setting: `Ốc sơ cấp ${coarseKnob}, vi cấp ${fineKnob}`,
          quality: slideCracked
            ? "LỖI: Chạm vỡ lamen!"
            : !lampOn
              ? "Tối (chưa bật đèn)"
              : isSharp
                ? "Ảnh sắc nét"
                : "Chưa đúng tiêu cự",
        },
        ...prev,
      ]);
    }
  };

  return (
    <SimulationShell
      title={experiment.title}
      subtitle="Phân biệt phạm vi phóng đại và quy trình lấy nét giữa kính lúp cầm tay với kính hiển vi quang học."
      badge="KHTN 6 • Quang cụ Sinh học"
      activities={experiment.activities}
      activeActivityId={activityId}
      onActivityChange={setActivityId}
      onRecord={handleRecord}
      onReset={handleReset}
      safetyNote={experiment.safetyNote}
      controls={
        activityId === "su-dung-kinh-lup" ? (
          <>
            <div>
              <label className="block text-xs font-bold text-text-primary">
                Chọn kính lúp cầm tay
              </label>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {LENS_POWERS.map((lp) => (
                  <button
                    key={lp.power}
                    type="button"
                    onClick={() => setMagnifierPower(lp.power)}
                    className={`cursor-pointer rounded-xl border py-2 text-xs font-bold ${
                      magnifierPower === lp.power
                        ? "border-primary bg-primary text-white"
                        : "border-border bg-background text-text-secondary"
                    }`}
                  >
                    Kính lúp {lp.power}x
                  </button>
                ))}
              </div>
            </div>

            <ParamSlider
              label="Khoảng cách từ kính lúp tới gân lá"
              symbol="d"
              value={distanceCm}
              min={2}
              max={20}
              step={0.5}
              unit="cm"
              onChange={setDistanceCm}
              hint="Đặt kính gần mẫu vật rồi từ từ đưa kính ra xa cho tới khi nhìn thấy hệ gân lá rõ nét nhất."
            />
          </>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setLampOn((v) => !v)}
                className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-bold ${
                  lampOn
                    ? "border-amber-400 bg-amber-50 text-amber-900"
                    : "border-border bg-background text-text-muted"
                }`}
              >
                {lampOn ? "💡 Đèn: Đang bật" : "💡 Đèn: Đang tắt"}
              </button>

              <button
                type="button"
                onClick={() => setSlideClamped((v) => !v)}
                className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-bold ${
                  slideClamped
                    ? "border-primary bg-secondary-light text-primary-dark"
                    : "border-rose-300 bg-rose-50 text-rose-800"
                }`}
              >
                {slideClamped ? "✓ Đã kẹp tiêu bản" : "Chưa kẹp tiêu bản"}
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-text-primary">
                Xoay mâm chọn vật kính (luôn chọn 4x trước)
              </label>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                {OBJECTIVES.map((o) => (
                  <button
                    key={o.power}
                    type="button"
                    onClick={() => setObjPower(o.power)}
                    className={`cursor-pointer rounded-xl border py-2 text-xs font-bold ${
                      objPower === o.power
                        ? "border-primary bg-primary text-white"
                        : "border-border bg-background text-text-secondary"
                    }`}
                  >
                    {o.power}x
                  </button>
                ))}
              </div>
            </div>

            <ParamSlider
              label="Ốc sơ cấp (chỉnh thô khoảng cách)"
              value={coarseKnob}
              min={5}
              max={90}
              step={1}
              onChange={setCoarseKnob}
              hint="Không hạ quá thấp (< 15) khi đang dùng vật kính dài 40x!"
            />

            <ParamSlider
              label="Ốc vi cấp (tinh chỉnh sắc nét)"
              value={fineKnob}
              min={-10}
              max={10}
              step={1}
              onChange={setFineKnob}
            />
          </>
        )
      }
      metrics={
        activityId === "su-dung-kinh-lup" ? (
          <MetricGrid columns={3}>
            <MetricCard
              label="Độ phóng đại kính lúp"
              value={`${magnifierPower}x`}
              subtext="Quan sát hình thái bề mặt"
              tone="sky"
            />
            <MetricCard
              label="Khoảng cách kính – mẫu"
              symbol="d"
              value={distanceCm.toFixed(1)}
              unit="cm"
              tone="orange"
            />
            <MetricCard
              label="Độ nét hình ảnh"
              value={isSharp ? "Rõ nét ✓" : "Đang mờ"}
              tone={isSharp ? "primary" : "rose"}
            />
          </MetricGrid>
        ) : (
          <MetricGrid columns={3}>
            <MetricCard
              label="Độ phóng đại toàn phần"
              value={`${totalMag}x`}
              subtext={`Thị kính ${eyepiecePower}x × Vật kính ${objPower}x`}
              tone="violet"
            />
            <MetricCard
              label="Nguồn sáng bàn kính"
              value={lampOn ? "Đủ sáng" : "Tối đen"}
              tone={lampOn ? "primary" : "rose"}
            />
            <MetricCard
              label="Chất lượng tiêu cự"
              value={
                slideCracked
                  ? "Vỡ lamen!"
                  : !lampOn
                    ? "Chưa bật đèn"
                    : isSharp
                      ? "Sắc nét ✓"
                      : "Cần lấy nét"
              }
              tone={slideCracked ? "rose" : isSharp ? "primary" : "orange"}
            />
          </MetricGrid>
        )
      }
      bottomPanel={
        <MeasurementTable
          columns={[
            { key: "device", label: "Dụng cụ sử dụng" },
            { key: "mag", label: "Độ phóng đại", align: "center" },
            { key: "setting", label: "Thông số điều chỉnh" },
            { key: "quality", label: "Trạng thái ảnh" },
          ]}
          rows={records}
          onRemoveRow={(id) =>
            setRecords((prev) => prev.filter((r) => r.id !== id))
          }
          onClear={() => setRecords([])}
        />
      }
    >
      {activityId === "su-dung-kinh-lup" ? (
        <div className="flex flex-col items-center justify-center py-2">
          <div className="relative flex h-56 w-56 items-center justify-center overflow-hidden rounded-full border-8 border-slate-700 bg-emerald-50 shadow-inner">
            <svg
              viewBox="0 0 200 200"
              className="h-full w-full transition-transform duration-150"
              style={{
                transform: `scale(${magnifierPower === 10 ? 1.45 : 1.1})`,
                filter: `blur(${lensBlurPx}px)`,
              }}
            >
              {/* Hình chiếc lá và hệ gân lá mạng lưới */}
              <path
                d="M35 160 C35 70 110 30 170 40 C160 100 120 165 35 160 Z"
                fill="#4ade80"
                stroke="#15803d"
                strokeWidth="2.5"
              />
              <path
                d="M35 160 Q100 100 170 40"
                stroke="#166534"
                strokeWidth="2.8"
                fill="none"
              />
              {[65, 90, 115, 140].map((p, idx) => (
                <g key={p}>
                  <line
                    x1={p}
                    y1={195 - p}
                    x2={p - 18}
                    y2={195 - p - 24}
                    stroke="#15803d"
                    strokeWidth="1.6"
                  />
                  <line
                    x1={p}
                    y1={195 - p}
                    x2={p + 24}
                    y2={195 - p + 12}
                    stroke="#15803d"
                    strokeWidth="1.6"
                  />
                  <circle
                    cx={p + 6}
                    cy={192 - p - idx * 2}
                    r="1.8"
                    fill="#14532d"
                  />
                </g>
              ))}
            </svg>
          </div>
          <p className="mt-2 text-xs font-semibold text-text-secondary">
            Khung nhìn qua mặt kính lúp cầm tay ({magnifierPower}x)
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {slideCracked && (
            <SafetyBanner
              variant="danger"
              title="CẢNH BÁO: VẬT KÍNH 40x ĐÃ CHẠM LÀM VỠ LAMEN TIÊU BẢN!"
              message="Khi dùng vật kính dài (40x), khoảng cách làm việc rất nhỏ. Không được vặn ốc sơ cấp hạ quá sâu; chỉ dùng ốc vi cấp để tinh chỉnh độ nét!"
            />
          )}
          {!slideClamped && (
            <SafetyBanner
              variant="warning"
              title="Chưa cố định tiêu bản trên bàn kính"
              message="Tiêu bản đang bị lệch vì chưa gài kẹp giữ trên bàn kính."
            />
          )}

          <div className="flex flex-col items-center justify-center py-1">
            <div
              className={`relative flex h-56 w-56 items-center justify-center overflow-hidden rounded-full border-8 border-slate-800 shadow-inner ${
                lampOn ? "bg-amber-50/90" : "bg-slate-950"
              }`}
            >
              {lampOn && (
                <svg
                  viewBox="0 0 200 200"
                  className="h-full w-full transition-transform duration-200"
                  style={{
                    transform: `scale(${
                      objPower === 4 ? 0.85 : objPower === 10 ? 1.25 : 2.1
                    }) translate(${slideClamped ? "0px, 0px" : "24px, -18px"})`,
                    filter: `blur(${microscopeBlurPx}px)`,
                  }}
                >
                  {/* Các ô mô tế bào trên tiêu bản mẫu */}
                  {Array.from({ length: 5 }).map((_, r) =>
                    Array.from({ length: 4 }).map((__, c) => {
                      const x = 16 + c * 44 + (r % 2) * 14;
                      const y = 20 + r * 34;
                      return (
                        <g key={`${r}-${c}`}>
                          <rect
                            x={x}
                            y={y}
                            width={40}
                            height={30}
                            rx={5}
                            fill="#dcfce7"
                            stroke="#15803d"
                            strokeWidth="2"
                          />
                          <circle
                            cx={x + 20}
                            cy={y + 15}
                            r={4.5}
                            fill="#166534"
                          />
                        </g>
                      );
                    })
                  )}
                </svg>
              )}

              {slideCracked && (
                <svg
                  viewBox="0 0 200 200"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                >
                  <path
                    d="M100 100 L30 40 M100 100 L175 55 M100 100 L150 175 M100 100 L45 160"
                    stroke="#e11d48"
                    strokeWidth="3"
                  />
                </svg>
              )}
            </div>
            <p className="mt-2 text-xs font-semibold text-text-secondary">
              Thị trường kính hiển vi ({eyepiecePower}x × {objPower}x ={" "}
              <strong>{totalMag}x</strong>)
            </p>
          </div>
        </div>
      )}
    </SimulationShell>
  );
}
