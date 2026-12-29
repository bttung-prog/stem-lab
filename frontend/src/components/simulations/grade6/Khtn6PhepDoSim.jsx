"use client";

import { useEffect, useRef, useState } from "react";
import {
  MeasurementTable,
  MetricCard,
  MetricGrid,
  ParamSlider,
  SafetyBanner,
  SimulationShell,
} from "@/components/simulations/common";

const LENGTH_SAMPLES = [
  { id: "pencil", name: "Bút chì gỗ", trueCm: 14.5, color: "#f59e0b" },
  { id: "magnet", name: "Thanh nam châm", trueCm: 8.2, color: "#0284c7" },
  { id: "battery", name: "Pin tiểu AA", trueCm: 5.0, color: "#16a34a" },
  { id: "leaf", name: "Chiếc lá bàng", trueCm: 11.8, color: "#15803d" },
];

const EYE_ANGLES = [
  { id: "left", label: "Nhìn xiên từ trái", errorCm: -0.3 },
  { id: "straight", label: "Nhìn vuông góc (Chuẩn)", errorCm: 0 },
  { id: "right", label: "Nhìn xiên từ phải", errorCm: 0.3 },
];

const MASS_SAMPLES = [
  { id: "w100", name: "Quả cân chuẩn 100 g", massG: 100.0, color: "#64748b" },
  { id: "apple", name: "Quả táo tươi", massG: 135.5, color: "#dc2626" },
  { id: "salt", name: "Túi muối ăn", massG: 62.0, color: "#0ea5e9" },
  { id: "rock", name: "Viên đá cuội", massG: 184.0, color: "#78716c" },
];

const WATER_SAMPLES = [
  { id: "ice", name: "Nước đá đang tan", tempC: 0, color: "#bae6fd" },
  { id: "cool", name: "Nước mát phòng học", tempC: 24, color: "#7dd3fc" },
  { id: "warm", name: "Nước ấm", tempC: 38, color: "#fde68a" },
  { id: "hot", name: "Nước đun nóng", tempC: 76, color: "#fca5a5" },
];

export default function Khtn6PhepDoSim({ experiment }) {
  const [activityId, setActivityId] = useState("do-chieu-dai");
  const [records, setRecords] = useState([]);

  // Tab 1: Chiều dài
  const [lengthSampleId, setLengthSampleId] = useState("pencil");
  const [rulerOffsetCm, setRulerOffsetCm] = useState(0);
  const [eyeMode, setEyeMode] = useState("straight");

  // Tab 2: Khối lượng
  const [massSampleId, setMassSampleId] = useState("apple");
  const [isTared, setIsTared] = useState(false);
  const [onScale, setOnScale] = useState(true);
  const [massUnit, setMassUnit] = useState("g");
  const trayTareG = 15.0;

  // Tab 3: Thời gian
  const [slopeDeg, setSlopeDeg] = useState(20);
  const [swRunning, setSwRunning] = useState(false);
  const [swElapsed, setSwElapsed] = useState(0);
  const [ballFinishedAt, setBallFinishedAt] = useState(null);
  const rafRef = useRef(null);
  const startTsRef = useRef(0);

  // Tab 4: Nhiệt độ
  const [waterId, setWaterId] = useState("warm");
  const [thermometerType, setThermometerType] = useState("lab"); // "lab" | "medical"
  const [touchesBottom, setTouchesBottom] = useState(false);

  const lengthSample =
    LENGTH_SAMPLES.find((s) => s.id === lengthSampleId) || LENGTH_SAMPLES[0];
  const eyeInfo = EYE_ANGLES.find((e) => e.id === eyeMode) || EYE_ANGLES[1];
  const readLengthCm = Number(
    (lengthSample.trueCm - rulerOffsetCm + eyeInfo.errorCm).toFixed(1)
  );

  const massSample =
    MASS_SAMPLES.find((s) => s.id === massSampleId) || MASS_SAMPLES[0];
  const rawScaleG =
    (isTared ? 0 : trayTareG) + (onScale ? massSample.massG : 0);
  const displayedMass =
    massUnit === "kg"
      ? (rawScaleG / 1000).toFixed(4)
      : rawScaleG.toFixed(1);

  const expectedRollTime = Number((3.6 / Math.sqrt(slopeDeg / 10)).toFixed(2));
  const ballProgress = Math.min(1, swElapsed / expectedRollTime);

  useEffect(() => {
    if (!swRunning) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return undefined;
    }
    startTsRef.current = performance.now() - swElapsed * 1000;
    const tick = (now) => {
      const sec = (now - startTsRef.current) / 1000;
      setSwElapsed(sec);
      if (sec >= expectedRollTime) {
        setBallFinishedAt((prev) => (prev === null ? expectedRollTime : prev));
      }
      if (sec < 12) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setSwRunning(false);
      }
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [swRunning, expectedRollTime, swElapsed]);

  const waterSample =
    WATER_SAMPLES.find((w) => w.id === waterId) || WATER_SAMPLES[2];
  const isMedicalOverheat =
    thermometerType === "medical" && waterSample.tempC > 42;
  const isMedicalUnderRange =
    thermometerType === "medical" && waterSample.tempC < 35;

  const bottomHeatBias = touchesBottom && waterSample.tempC > 30 ? 3 : 0;
  const measuredTempC = isMedicalOverheat
    ? null
    : isMedicalUnderRange
      ? 35.0
      : waterSample.tempC + bottomHeatBias;

  const handleReset = () => {
    setRulerOffsetCm(0);
    setEyeMode("straight");
    setIsTared(true);
    setOnScale(true);
    setSwRunning(false);
    setSwElapsed(0);
    setBallFinishedAt(null);
    setThermometerType("lab");
    setTouchesBottom(false);
  };

  const handleRecord = () => {
    let row = null;
    if (activityId === "do-chieu-dai") {
      row = {
        id: Date.now(),
        type: "Chiều dài",
        target: lengthSample.name,
        tool: "Thước mm (ĐCNN 0,1 cm)",
        result: `${readLengthCm} cm (${(readLengthCm * 10).toFixed(0)} mm)`,
        note:
          rulerOffsetCm === 0 && eyeMode === "straight"
            ? "Đúng quy tắc"
            : "Sai số đặt thước / đặt mắt",
      };
    } else if (activityId === "do-khoi-luong") {
      row = {
        id: Date.now(),
        type: "Khối lượng",
        target: onScale ? massSample.name : "Khay rỗng",
        tool: "Cân điện tử (ĐCNN 0,1 g)",
        result: `${displayedMass} ${massUnit}`,
        note: isTared ? "Đã trừ bì về 0" : "Chưa trừ bì (+15 g)",
      };
    } else if (activityId === "do-thoi-gian") {
      row = {
        id: Date.now(),
        type: "Thời gian",
        target: `Bi lăn dốc ${slopeDeg}°`,
        tool: "Đồng hồ bấm giây (0,01 s)",
        result: `${swElapsed.toFixed(2)} s`,
        note: `Thời gian thực: ${expectedRollTime.toFixed(2)} s`,
      };
    } else {
      row = {
        id: Date.now(),
        type: "Nhiệt độ",
        target: waterSample.name,
        tool:
          thermometerType === "lab"
            ? "Nhiệt kế rượu (-10..110 °C)"
            : "Nhiệt kế y tế (35..42 °C)",
        result:
          measuredTempC === null
            ? "Vỡ bầu (> 42 °C)"
            : `${measuredTempC.toFixed(1)} °C (${(measuredTempC + 273.15).toFixed(1)} K)`,
        note: isMedicalOverheat
          ? "Nguy hiểm: Quá GHĐ!"
          : isMedicalUnderRange
            ? "Ngoài thang đo dưới"
            : touchesBottom
              ? "Chạm đáy cốc (+3 °C)"
              : "Đúng quy tắc",
      };
    }
    setRecords((prev) => [row, ...prev]);
  };

  return (
    <SimulationShell
      title={experiment.title}
      subtitle="Thực hành chọn đúng giới hạn đo (GHĐ), độ chia nhỏ nhất (ĐCNN) và thao tác chuẩn cho 4 phép đo cơ bản."
      badge="KHTN 6 • Thực hành đo"
      activities={experiment.activities}
      activeActivityId={activityId}
      onActivityChange={setActivityId}
      onRecord={handleRecord}
      onReset={handleReset}
      safetyNote={experiment.safetyNote}
      controls={
        activityId === "do-chieu-dai" ? (
          <>
            <div>
              <label className="block text-xs font-bold text-text-primary">
                Chọn vật cần đo chiều dài
              </label>
              <select
                value={lengthSampleId}
                onChange={(e) => setLengthSampleId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-xs font-medium text-text-primary outline-none focus:border-primary"
              >
                {LENGTH_SAMPLES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <ParamSlider
              label="Dịch chuyển vạch 0 của thước"
              symbol="Δx"
              value={rulerOffsetCm}
              min={-2}
              max={2}
              step={0.1}
              unit="cm"
              onChange={setRulerOffsetCm}
              hint="Đưa Δx về 0.0 cm để vạch số 0 trùng khít đầu bên trái của vật."
            />

            <div>
              <label className="block text-xs font-bold text-text-primary">
                Hướng đặt mắt đọc kết quả
              </label>
              <div className="mt-1.5 grid grid-cols-1 gap-1.5">
                {EYE_ANGLES.map((e) => (
                  <button
                    key={e.id}
                    type="button"
                    onClick={() => setEyeMode(e.id)}
                    className={`cursor-pointer rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                      eyeMode === e.id
                        ? "border-primary bg-secondary-light text-primary-dark"
                        : "border-border bg-background text-text-secondary hover:border-primary/40"
                    }`}
                  >
                    👁 {e.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : activityId === "do-khoi-luong" ? (
          <>
            <div>
              <label className="block text-xs font-bold text-text-primary">
                Chọn vật mẫu đặt lên cân
              </label>
              <select
                value={massSampleId}
                onChange={(e) => setMassSampleId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-xs font-medium text-text-primary outline-none focus:border-primary"
              >
                {MASS_SAMPLES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIsTared((v) => !v)}
                className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                  isTared
                    ? "border-primary bg-primary text-white"
                    : "border-amber-300 bg-amber-50 text-amber-900"
                }`}
              >
                {isTared ? "✓ Đã trừ bì (0.0)" : "Hiệu chỉnh / Trừ bì"}
              </button>

              <button
                type="button"
                onClick={() => setOnScale((v) => !v)}
                className="cursor-pointer rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold text-text-primary hover:border-primary/40"
              >
                {onScale ? "Nhấc vật ra" : "Đặt vật lên cân"}
              </button>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border bg-background px-3 py-2 text-xs">
              <span className="font-semibold text-text-secondary">
                Đơn vị hiển thị:
              </span>
              <div className="flex gap-1.5">
                {["g", "kg"].map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setMassUnit(u)}
                    className={`cursor-pointer rounded-lg px-2.5 py-1 font-mono font-bold ${
                      massUnit === u
                        ? "bg-primary text-white"
                        : "bg-surface text-text-secondary"
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : activityId === "do-thoi-gian" ? (
          <>
            <ParamSlider
              label="Góc nghiêng máng lăn"
              symbol="α"
              value={slopeDeg}
              min={10}
              max={35}
              step={5}
              unit="°"
              disabled={swRunning}
              onChange={(val) => {
                setSlopeDeg(val);
                setSwElapsed(0);
                setBallFinishedAt(null);
              }}
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  if (!swRunning && swElapsed >= expectedRollTime) {
                    setSwElapsed(0);
                    setBallFinishedAt(null);
                  }
                  setSwRunning((r) => !r);
                }}
                className={`cursor-pointer rounded-xl px-3 py-2.5 text-xs font-bold text-white shadow-xs ${
                  swRunning
                    ? "bg-rose-600 hover:bg-rose-700"
                    : "bg-primary hover:bg-primary-hover"
                }`}
              >
                {swRunning ? "⏹ Dừng bấm giờ" : "▶ Thả bi & Bắt đầu"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setSwRunning(false);
                  setSwElapsed(0);
                  setBallFinishedAt(null);
                }}
                className="cursor-pointer rounded-xl border border-border bg-background px-3 py-2.5 text-xs font-bold text-text-secondary hover:bg-surface"
              >
                Về 00.00 s
              </button>
            </div>
          </>
        ) : (
          <>
            <div>
              <label className="block text-xs font-bold text-text-primary">
                Chọn loại nhiệt kế
              </label>
              <div className="mt-1.5 grid grid-cols-1 gap-1.5">
                <button
                  type="button"
                  onClick={() => setThermometerType("lab")}
                  className={`cursor-pointer rounded-xl border px-3 py-2 text-left text-xs font-semibold ${
                    thermometerType === "lab"
                      ? "border-primary bg-secondary-light text-primary-dark"
                      : "border-border bg-background text-text-secondary"
                  }`}
                >
                  🌡 Nhiệt kế rượu PTN (-10 °C → 110 °C, ĐCNN 1 °C)
                </button>
                <button
                  type="button"
                  onClick={() => setThermometerType("medical")}
                  className={`cursor-pointer rounded-xl border px-3 py-2 text-left text-xs font-semibold ${
                    thermometerType === "medical"
                      ? "border-amber-400 bg-amber-50 text-amber-900"
                      : "border-border bg-background text-text-secondary"
                  }`}
                >
                  🩺 Nhiệt kế y tế (35 °C → 42 °C, ĐCNN 0,1 °C)
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-text-primary">
                Chọn cốc nước cần đo
              </label>
              <select
                value={waterId}
                onChange={(e) => setWaterId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-xs font-medium text-text-primary outline-none focus:border-primary"
              >
                {WATER_SAMPLES.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-background px-3 py-2 text-xs font-medium text-text-secondary">
              <input
                type="checkbox"
                checked={touchesBottom}
                onChange={(e) => setTouchesBottom(e.target.checked)}
                className="accent-primary"
              />
              Để bầu nhiệt kế chạm sát đáy cốc (thao tác sai)
            </label>
          </>
        )
      }
      metrics={
        activityId === "do-chieu-dai" ? (
          <MetricGrid columns={3}>
            <MetricCard
              label="GHĐ / ĐCNN của thước"
              value="20 cm / 1 mm"
              tone="sky"
            />
            <MetricCard
              label="Giá trị mắt đọc được"
              symbol="l"
              value={readLengthCm.toFixed(1)}
              unit="cm"
              subtext={`= ${(readLengthCm * 10).toFixed(0)} mm = ${(readLengthCm / 100).toFixed(3)} m`}
              tone={
                rulerOffsetCm === 0 && eyeMode === "straight"
                  ? "primary"
                  : "orange"
              }
            />
            <MetricCard
              label="Đánh giá thao tác"
              value={
                rulerOffsetCm === 0 && eyeMode === "straight"
                  ? "Chuẩn xác"
                  : "Có sai số"
              }
              subtext={
                rulerOffsetCm !== 0
                  ? "Chưa đặt đầu vật trùng vạch 0"
                  : eyeMode !== "straight"
                    ? "Mắt chưa nhìn vuông góc"
                    : "Đặt thước & mắt đúng quy tắc"
              }
              tone={
                rulerOffsetCm === 0 && eyeMode === "straight"
                  ? "primary"
                  : "rose"
              }
            />
          </MetricGrid>
        ) : activityId === "do-khoi-luong" ? (
          <MetricGrid columns={3}>
            <MetricCard
              label="GHĐ / ĐCNN của cân"
              value="500 g / 0,1 g"
              tone="sky"
            />
            <MetricCard
              label="Số chỉ trên màn hình cân"
              symbol="m"
              value={displayedMass}
              unit={massUnit}
              tone={isTared ? "primary" : "orange"}
            />
            <MetricCard
              label="Trạng thái hiệu chỉnh"
              value={isTared ? "Đã trừ bì (0,0 g)" : "Lệch +15,0 g bì"}
              subtext="Luôn chỉnh cân về 0 trước khi đo"
              tone={isTared ? "primary" : "rose"}
            />
          </MetricGrid>
        ) : activityId === "do-thoi-gian" ? (
          <MetricGrid columns={3}>
            <MetricCard
              label="Số chỉ đồng hồ bấm giây"
              symbol="t"
              value={swElapsed.toFixed(2)}
              unit="s"
              tone="primary"
            />
            <MetricCard
              label="Thời gian bi chạm đích"
              symbol="t_thực"
              value={
                ballFinishedAt !== null ? ballFinishedAt.toFixed(2) : "—"
              }
              unit={ballFinishedAt !== null ? "s" : ""}
              tone="sky"
            />
            <MetricCard
              label="Độ lệch thao tác bấm"
              symbol="Δt"
              value={
                !swRunning && ballFinishedAt !== null
                  ? Math.abs(swElapsed - ballFinishedAt).toFixed(2)
                  : "—"
              }
              unit={!swRunning && ballFinishedAt !== null ? "s" : ""}
              tone="violet"
            />
          </MetricGrid>
        ) : (
          <MetricGrid columns={3}>
            <MetricCard
              label="Thang đo nhiệt kế"
              value={
                thermometerType === "lab"
                  ? "-10 → 110 °C"
                  : "35 → 42 °C"
              }
              subtext={
                thermometerType === "lab"
                  ? "ĐCNN: 1 °C (Phòng thí nghiệm)"
                  : "ĐCNN: 0,1 °C (Đo thân nhiệt)"
              }
              tone="sky"
            />
            <MetricCard
              label="Nhiệt độ đọc được (Celsius)"
              symbol="t"
              value={
                measuredTempC === null ? "LỖI" : measuredTempC.toFixed(1)
              }
              unit={measuredTempC === null ? "" : "°C"}
              tone={isMedicalOverheat ? "rose" : "primary"}
            />
            <MetricCard
              label="Đổi sang đơn vị SI (Kelvin)"
              symbol="T"
              value={
                measuredTempC === null
                  ? "—"
                  : (measuredTempC + 273.15).toFixed(2)
              }
              unit={measuredTempC === null ? "" : "K"}
              subtext="T(K) = t(°C) + 273,15"
              tone="violet"
            />
          </MetricGrid>
        )
      }
      bottomPanel={
        <MeasurementTable
          columns={[
            { key: "type", label: "Đại lượng" },
            { key: "target", label: "Đối tượng đo" },
            { key: "tool", label: "Dụng cụ" },
            { key: "result", label: "Kết quả đo", align: "right" },
            { key: "note", label: "Nhận xét thao tác" },
          ]}
          rows={records}
          onRemoveRow={(id) =>
            setRecords((prev) => prev.filter((r) => r.id !== id))
          }
          onClear={() => setRecords([])}
        />
      }
    >
      {/* ===== SÂN KHẤU TRỰC QUAN ===== */}
      {activityId === "do-chieu-dai" && (
        <div className="space-y-3">
          <svg
            viewBox="0 0 560 200"
            className="h-52 w-full rounded-xl bg-linear-to-b from-sky-50/70 to-background"
            role="img"
            aria-label="Mô phỏng đo chiều dài bằng thước kẻ"
          >
            {/* Vật mẫu cố định tại x = 70 (1 cm = 22 px) */}
            <rect
              x={70}
              y={78}
              width={lengthSample.trueCm * 22}
              height={22}
              rx={4}
              fill={lengthSample.color}
            />
            <text
              x={70 + (lengthSample.trueCm * 22) / 2}
              y={93}
              textAnchor="middle"
              fill="#ffffff"
              fontSize="11"
              fontWeight="700"
            >
              {lengthSample.name}
            </text>

            {/* Thước kẻ dịch chuyển theo rulerOffsetCm */}
            <g transform={`translate(${rulerOffsetCm * 22}, 0)`}>
              <rect
                x={56}
                y={108}
                width={468}
                height={46}
                rx={6}
                fill="#fef9c3"
                stroke="#ca8a04"
                strokeWidth="2"
              />
              {Array.from({ length: 21 }).map((_, cm) => {
                const x = 70 + cm * 22;
                return (
                  <g key={cm}>
                    <line
                      x1={x}
                      y1={108}
                      x2={x}
                      y2={126}
                      stroke="#854d0e"
                      strokeWidth="1.6"
                    />
                    <text
                      x={x}
                      y={142}
                      textAnchor="middle"
                      fill="#713f12"
                      fontSize="10"
                      fontWeight="700"
                    >
                      {cm}
                    </text>
                    {cm < 20 && (
                      <line
                        x1={x + 11}
                        y1={108}
                        x2={x + 11}
                        y2={119}
                        stroke="#a16207"
                        strokeWidth="1.1"
                      />
                    )}
                  </g>
                );
              })}
            </g>

            {/* Con mắt & tia ngắm đọc vạch đầu bên phải của vật */}
            {(() => {
              const objEndX = 70 + lengthSample.trueCm * 22;
              const eyeX =
                eyeMode === "left"
                  ? objEndX - 42
                  : eyeMode === "right"
                    ? objEndX + 42
                    : objEndX;
              const readX = objEndX + eyeInfo.errorCm * 22;
              return (
                <g>
                  <circle
                    cx={eyeX}
                    cy={26}
                    r={12}
                    fill="#ffffff"
                    stroke="#0284c7"
                    strokeWidth="2"
                  />
                  <circle cx={eyeX} cy={28} r={4.5} fill="#0369a1" />
                  <line
                    x1={eyeX}
                    y1={38}
                    x2={readX}
                    y2={108}
                    stroke={eyeMode === "straight" ? "#16a34a" : "#e11d48"}
                    strokeWidth="2"
                    strokeDasharray="4 3"
                  />
                  <circle
                    cx={readX}
                    cy={108}
                    r={4}
                    fill={eyeMode === "straight" ? "#16a34a" : "#e11d48"}
                  />
                </g>
              );
            })()}
          </svg>
        </div>
      )}

      {activityId === "do-khoi-luong" && (
        <div className="space-y-3">
          {!isTared && (
            <SafetyBanner
              variant="warning"
              title="Nhắc nhở hiệu chỉnh cân"
              message="Trên mặt cân đang có khay đựng nặng 15,0 g. Hãy nhấn «Hiệu chỉnh / Trừ bì» để đưa số chỉ về 0,0 trước khi đọc khối lượng vật."
            />
          )}
          <svg
            viewBox="0 0 520 210"
            className="h-52 w-full rounded-xl bg-linear-to-b from-emerald-50/60 to-background"
            role="img"
            aria-label="Mô phỏng cân điện tử"
          >
            {/* Khay đựng */}
            <path
              d="M175 112 L345 112 L332 124 L188 124 Z"
              fill="#cbd5e1"
              stroke="#64748b"
              strokeWidth="2"
            />
            {/* Vật mẫu */}
            {onScale && (
              <g>
                <rect
                  x={222}
                  y={64}
                  width={76}
                  height={48}
                  rx={12}
                  fill={massSample.color}
                />
                <text
                  x={260}
                  y={92}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="11"
                  fontWeight="700"
                >
                  {massSample.name}
                </text>
              </g>
            )}
            {/* Thân cân điện tử */}
            <rect
              x={246}
              y={124}
              width={28}
              height={14}
              fill="#94a3b8"
            />
            <rect
              x={150}
              y={138}
              width={220}
              height={54}
              rx={12}
              fill="#1e293b"
            />
            <rect
              x={192}
              y={149}
              width={136}
              height={32}
              rx={6}
              fill="#dcfce7"
            />
            <text
              x={260}
              y={170}
              textAnchor="middle"
              fill="#14532d"
              fontFamily="monospace"
              fontSize="17"
              fontWeight="800"
            >
              {displayedMass} {massUnit}
            </text>
          </svg>
        </div>
      )}

      {activityId === "do-thoi-gian" && (
        <svg
          viewBox="0 0 540 210"
          className="h-52 w-full rounded-xl bg-linear-to-b from-violet-50/60 to-background"
          role="img"
          aria-label="Mô phỏng đo thời gian viên bi lăn trên máng nghiêng"
        >
          {/* Đồng hồ bấm giây */}
          <rect
            x={365}
            y={22}
            width={145}
            height={54}
            rx={12}
            fill="#1e293b"
          />
          <text
            x={437}
            y={56}
            textAnchor="middle"
            fill="#4ade80"
            fontFamily="monospace"
            fontSize="22"
            fontWeight="800"
          >
            {swElapsed.toFixed(2)}s
          </text>

          {/* Máng nghiêng */}
          {(() => {
            const x1 = 60;
            const y1 = 170 - slopeDeg * 3;
            const x2 = 430;
            const y2 = 175;
            const bx = x1 + (x2 - x1) * ballProgress;
            const by = y1 + (y2 - y1) * ballProgress - 13;
            return (
              <g>
                <line
                  x1={40}
                  y1={178}
                  x2={500}
                  y2={178}
                  stroke="#94a3b8"
                  strokeWidth="3"
                />
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="#0284c7"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                {/* Cờ Start & Finish */}
                <text
                  x={x1}
                  y={y1 - 24}
                  fontSize="11"
                  fontWeight="700"
                  fill="#0369a1"
                >
                  START
                </text>
                <line
                  x1={x2}
                  y1={y2 - 38}
                  x2={x2}
                  y2={y2}
                  stroke="#dc2626"
                  strokeWidth="2.5"
                />
                <text
                  x={x2 + 6}
                  y={y2 - 22}
                  fontSize="11"
                  fontWeight="800"
                  fill="#dc2626"
                >
                  ĐÍCH
                </text>
                {/* Viên bi thép */}
                <circle
                  cx={bx}
                  cy={by}
                  r={11}
                  fill="#f97316"
                  stroke="#c2410c"
                  strokeWidth="2"
                />
              </g>
            );
          })()}
        </svg>
      )}

      {activityId === "do-nhiet-do" && (
        <div className="space-y-3">
          {isMedicalOverheat && (
            <SafetyBanner
              variant="danger"
              title="CẢNH BÁO VỠ BẦU NHIỆT KẾ Y TẾ!"
              message="Nhiệt kế y tế chỉ có giới hạn đo tối đa 42 °C. Nhúng vào nước nóng 76 °C làm chất lỏng dãn nở mạnh gây vỡ bầu nhiệt kế! Hãy chuyển sang Nhiệt kế rượu phòng thí nghiệm (-10 °C → 110 °C)."
            />
          )}
          {isMedicalUnderRange && (
            <SafetyBanner
              variant="info"
              title="Ngoài giới hạn đo dưới của nhiệt kế y tế"
              message="Nhiệt kế y tế chỉ chia vạch từ 35 °C đến 42 °C và có nút thắt ngăn cột chất lỏng tự tụt xuống, nên không đo được nhiệt độ nước đá hay nước mát phòng học."
            />
          )}
          {touchesBottom && !isMedicalOverheat && (
            <SafetyBanner
              variant="warning"
              title="Thao tác đặt bầu nhiệt kế chưa chuẩn"
              message="Bầu nhiệt kế đang chạm sát đáy cốc nên bị ảnh hưởng bởi nhiệt độ đáy cốc. Cần treo nhiệt kế thẳng đứng sao cho bầu ngập trong nước nhưng không chạm đáy hay thành cốc."
            />
          )}

          <svg
            viewBox="0 0 520 220"
            className="h-56 w-full rounded-xl bg-linear-to-b from-sky-50/60 to-background"
            role="img"
            aria-label="Mô phỏng đo nhiệt độ nước bằng nhiệt kế"
          >
            {/* Cốc thủy tinh */}
            <rect
              x={180}
              y={88}
              width={160}
              height={112}
              rx={10}
              fill="#ffffff"
              stroke="#0284c7"
              strokeWidth="3"
            />
            <rect
              x={184}
              y={114}
              width={152}
              height={82}
              rx={6}
              fill={waterSample.color}
              opacity="0.75"
            />
            <text
              x={260}
              y={188}
              textAnchor="middle"
              fill="#0f172a"
              fontSize="12"
              fontWeight="700"
            >
              {waterSample.name}
            </text>

            {/* Thân nhiệt kế */}
            {(() => {
              const bulbY = touchesBottom ? 190 : 165;
              const minT = thermometerType === "lab" ? -10 : 35;
              const maxT = thermometerType === "lab" ? 110 : 42;
              const ratio = isMedicalOverheat
                ? 1
                : Math.max(
                    0.06,
                    Math.min(1, ((measuredTempC ?? minT) - minT) / (maxT - minT))
                  );
              const colHeight = ratio * 120;

              return (
                <g>
                  <rect
                    x={251}
                    y={bulbY - 140}
                    width={18}
                    height={138}
                    rx={9}
                    fill="#f8fafc"
                    stroke="#475569"
                    strokeWidth="2.2"
                  />
                  {/* Chỗ thắt của nhiệt kế y tế */}
                  {thermometerType === "medical" && (
                    <path
                      d={`M252 ${bulbY - 14} Q260 ${bulbY - 10} 268 ${bulbY - 14}`}
                      stroke="#0f172a"
                      strokeWidth="2"
                      fill="none"
                    />
                  )}
                  {/* Cột chất lỏng màu đỏ */}
                  <rect
                    x={256.5}
                    y={bulbY - 10 - colHeight}
                    width={7}
                    height={colHeight + 10}
                    rx={3.5}
                    fill={isMedicalOverheat ? "#e11d48" : "#ef4444"}
                  />
                  <circle
                    cx={260}
                    cy={bulbY}
                    r={12}
                    fill={isMedicalOverheat ? "#ffe4e6" : "#ef4444"}
                    stroke={isMedicalOverheat ? "#e11d48" : "#b91c1c"}
                    strokeWidth="2.2"
                  />
                  {isMedicalOverheat && (
                    <path
                      d={`M248 ${bulbY - 8} L272 ${bulbY + 8} M272 ${bulbY - 8} L248 ${bulbY + 8}`}
                      stroke="#be123c"
                      strokeWidth="3"
                    />
                  )}
                </g>
              );
            })()}
          </svg>
        </div>
      )}
    </SimulationShell>
  );
}
