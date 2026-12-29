"use client";

import { useEffect, useRef, useState } from "react";
import {
  MeasurementTable,
  MetricCard,
  MetricGrid,
  SafetyBanner,
  SimulationShell,
} from "@/components/simulations/common";

export default function Khtn6ViKhuanNguyenSinhSim({ experiment }) {
  const [activityId, setActivityId] = useState("quan-sat-nguyen-sinh-vat");
  const [isRunning, setIsRunning] = useState(true);
  const [records, setRecords] = useState([]);

  // Tab 1: Nguyên sinh vật
  const [pondMag, setPondMag] = useState(400); // 100 | 400
  const [useCottonFibers, setUseCottonFibers] = useState(true);

  // Tab 2: Vi khuẩn sữa chua
  const [bacteriaMag, setBacteriaMag] = useState(1000); // 100 | 400 | 1000
  const [bacteriaStained, setBacteriaStained] = useState(true);

  const canvasRef = useRef(null);
  const microbesRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");

    if (!microbesRef.current) {
      microbesRef.current = [
        // Trùng giày (Paramecium)
        { type: "paramecium", x: 110, y: 95, angle: 0.3, speed: 1.3 },
        { type: "paramecium", x: 175, y: 165, angle: -2.1, speed: 1.1 },
        // Trùng roi xanh (Euglena)
        { type: "euglena", x: 145, y: 120, angle: 1.2, speed: 1.6 },
        { type: "euglena", x: 90, y: 155, angle: -0.7, speed: 1.5 },
        { type: "euglena", x: 160, y: 80, angle: 2.5, speed: 1.4 },
      ];
    }

    let rafId;
    const draw = () => {
      const size = canvas.width;
      const center = size / 2;
      const radius = center - 8;

      ctx.clearRect(0, 0, size, size);

      // Cắt khung tròn thị trường kính hiển vi
      ctx.save();
      ctx.beginPath();
      ctx.arc(center, center, radius, 0, Math.PI * 2);
      ctx.clip();

      if (activityId === "quan-sat-nguyen-sinh-vat") {
        ctx.fillStyle = "#ecfdf5";
        ctx.fillRect(0, 0, size, size);

        const scale = pondMag === 400 ? 1.25 : 0.7;
        const speedFactor = !isRunning ? 0 : useCottonFibers ? 0.42 : 1.35;

        // Vẽ vài sợi bông hãm tốc độ bơi
        if (useCottonFibers) {
          ctx.strokeStyle = "rgba(148, 163, 184, 0.55)";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(25, 70);
          ctx.quadraticCurveTo(130, 120, 235, 95);
          ctx.moveTo(65, 220);
          ctx.quadraticCurveTo(125, 130, 200, 35);
          ctx.stroke();
        }

        const list = microbesRef.current;
        for (const m of list) {
          m.x += Math.cos(m.angle) * m.speed * speedFactor;
          m.y += Math.sin(m.angle) * m.speed * speedFactor;
          const dist = Math.hypot(m.x - center, m.y - center);
          if (dist > radius - 22) {
            m.angle = Math.atan2(center - m.y, center - m.x) + (Math.random() - 0.5) * 0.6;
          }

          ctx.save();
          ctx.translate(m.x, m.y);
          ctx.rotate(m.angle);
          ctx.scale(scale, scale);

          if (m.type === "paramecium") {
            // Hình đế giày + lông bơi quanh cơ thể + 2 nhân + không bào co bóp
            ctx.fillStyle = "rgba(186, 230, 253, 0.85)";
            ctx.strokeStyle = "#0284c7";
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.ellipse(0, 0, 26, 10, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Lông bơi mịn xung quanh
            ctx.strokeStyle = "rgba(2, 132, 199, 0.55)";
            ctx.lineWidth = 0.9;
            for (let a = 0; a < Math.PI * 2; a += 0.35) {
              ctx.beginPath();
              ctx.moveTo(Math.cos(a) * 26, Math.sin(a) * 10);
              ctx.lineTo(Math.cos(a) * 30, Math.sin(a) * 13);
              ctx.stroke();
            }

            // Nhân lớn + không bào co bóp hình hoa thị
            ctx.fillStyle = "#0369a1";
            ctx.beginPath();
            ctx.ellipse(-3, 0, 6, 4, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc(13, 0, 3, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // Trùng roi xanh (Euglena): hình thoi xanh lục + điểm mắt đỏ + roi dài phía trước
            ctx.fillStyle = "rgba(74, 222, 128, 0.88)";
            ctx.strokeStyle = "#15803d";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.ellipse(0, 0, 17, 6.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Điểm mắt đỏ & hạt diệp lục
            ctx.fillStyle = "#dc2626";
            ctx.beginPath();
            ctx.arc(10, -2, 1.8, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#166534";
            ctx.beginPath();
            ctx.arc(-3, 0, 3, 0, Math.PI * 2);
            ctx.fill();

            // Roi bơi phía đầu
            const wave = Math.sin(performance.now() / 80) * 4;
            ctx.strokeStyle = "#14532d";
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(17, 0);
            ctx.quadraticCurveTo(25, wave, 33, -wave * 0.6);
            ctx.stroke();
          }
          ctx.restore();
        }
      } else {
        // Tab 2: Tiêu bản sữa chua cố định (vi khuẩn kích thước rất nhỏ 1-5 μm)
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(0, 0, size, size);

        const bacScale =
          bacteriaMag === 100 ? 0.28 : bacteriaMag === 400 ? 0.65 : 1.25;
        const color = bacteriaStained
          ? "#1d4ed8"
          : "rgba(148, 163, 184, 0.35)";

        // Vẽ trực khuẩn hình que (Lactobacillus)
        const rods = [
          [75, 80, 0.4],
          [115, 95, -0.5],
          [155, 78, 1.1],
          [92, 145, 0.2],
          [148, 138, -0.8],
          [178, 165, 0.6],
          [125, 178, -0.2],
        ];
        ctx.fillStyle = color;
        for (const [rx, ry, ang] of rods) {
          ctx.save();
          ctx.translate(rx, ry);
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.roundRect(
            -9 * bacScale,
            -2.4 * bacScale,
            18 * bacScale,
            4.8 * bacScale,
            2.4 * bacScale
          );
          ctx.fill();
          ctx.restore();
        }

        // Vẽ chuỗi cầu khuẩn (Streptococcus thermophilus)
        const chains = [
          [86, 114, 0.3],
          [142, 112, -0.4],
          [110, 158, 0.7],
        ];
        for (const [cx, cy, ang] of chains) {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(ang);
          for (let k = -2; k <= 2; k++) {
            ctx.beginPath();
            ctx.arc(k * 5.2 * bacScale, 0, 2.4 * bacScale, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      // Thước tỉ lệ micromet (Scale bar) ở đáy thị trường
      ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
      ctx.fillRect(center - 44, size - 36, 88, 20);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(center - 32, size - 23);
      ctx.lineTo(center + 32, size - 23);
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 9.5px monospace";
      ctx.textAlign = "center";
      const barLabel =
        activityId === "quan-sat-nguyen-sinh-vat"
          ? pondMag === 400
            ? "100 μm"
            : "250 μm"
          : bacteriaMag === 1000
            ? "10 μm"
            : bacteriaMag === 400
              ? "25 μm"
              : "100 μm";
      ctx.fillText(barLabel, center, size - 27);

      ctx.restore();

      // Viền ống kính hiển vi
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(center, center, radius, 0, Math.PI * 2);
      ctx.stroke();

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [
    activityId,
    pondMag,
    useCottonFibers,
    bacteriaMag,
    bacteriaStained,
    isRunning,
  ]);

  const handleReset = () => {
    setPondMag(400);
    setUseCottonFibers(true);
    setBacteriaMag(1000);
    setBacteriaStained(true);
    setIsRunning(true);
  };

  const handleRecord = () => {
    if (activityId === "quan-sat-nguyen-sinh-vat") {
      setRecords((prev) => [
        {
          id: Date.now(),
          sample: "Giọt nước tầng mặt ao hồ",
          mag: `${pondMag}x`,
          sizeRange: "50 – 250 μm (Nhân thực đơn bào)",
          observation: "Trùng giày bơi bằng lông bơi; trùng roi xanh bơi bằng roi",
        },
        ...prev,
      ]);
    } else {
      setRecords((prev) => [
        {
          id: Date.now(),
          sample: "Tiêu bản sữa chua pha loãng",
          mag: `${bacteriaMag}x`,
          sizeRange: "1 – 5 μm (Nhân sơ)",
          observation:
            bacteriaMag === 100
              ? "Quá nhỏ ở 100x, chưa phân biệt rõ hình dạng"
              : !bacteriaStained
                ? "Chưa nhuộm màu nên khó phân biệt với nền"
                : "Thấy rõ trực khuẩn hình que & chuỗi cầu khuẩn (không thấy cấu trúc nội bào)",
        },
        ...prev,
      ]);
    }
  };

  return (
    <SimulationShell
      title={experiment.title}
      subtitle="So sánh kích thước, phương thức quan sát giữa nguyên sinh vật sống trong nước ao hồ và vi khuẩn lactic trên tiêu bản nhuộm."
      badge="KHTN 6 • Vi sinh vật"
      activities={experiment.activities}
      activeActivityId={activityId}
      onActivityChange={setActivityId}
      isRunning={activityId === "quan-sat-nguyen-sinh-vat" ? isRunning : undefined}
      onToggleRun={
        activityId === "quan-sat-nguyen-sinh-vat"
          ? () => setIsRunning((r) => !r)
          : undefined
      }
      onRecord={handleRecord}
      onReset={handleReset}
      safetyNote={experiment.safetyNote}
      controls={
        activityId === "quan-sat-nguyen-sinh-vat" ? (
          <>
            <div>
              <label className="block text-xs font-bold text-text-primary">
                Độ phóng đại quan sát nước ao hồ
              </label>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {[100, 400].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPondMag(m)}
                    className={`cursor-pointer rounded-xl border py-2 text-xs font-bold ${
                      pondMag === m
                        ? "border-primary bg-primary text-white"
                        : "border-border bg-background text-text-secondary"
                    }`}
                  >
                    {m}x
                  </button>
                ))}
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold text-text-primary">
              <input
                type="checkbox"
                checked={useCottonFibers}
                onChange={(e) => setUseCottonFibers(e.target.checked)}
                className="accent-primary"
              />
              Đặt vài sợi bông mỏng hãm tốc độ bơi của nguyên sinh vật
            </label>
          </>
        ) : (
          <>
            <div>
              <label className="block text-xs font-bold text-text-primary">
                Độ phóng đại quan sát vi khuẩn sữa chua
              </label>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                {[
                  { m: 100, lbl: "100x" },
                  { m: 400, lbl: "400x" },
                  { m: 1000, lbl: "1000x (Dầu)" },
                ].map((item) => (
                  <button
                    key={item.m}
                    type="button"
                    onClick={() => setBacteriaMag(item.m)}
                    className={`cursor-pointer rounded-xl border py-2 text-xs font-bold ${
                      bacteriaMag === item.m
                        ? "border-primary bg-primary text-white"
                        : "border-border bg-background text-text-secondary"
                    }`}
                  >
                    {item.lbl}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold text-text-primary">
              <input
                type="checkbox"
                checked={bacteriaStained}
                onChange={(e) => setBacteriaStained(e.target.checked)}
                className="accent-primary"
              />
              Nhuộm cố định bằng dung dịch xanh methylene
            </label>
          </>
        )
      }
      metrics={
        activityId === "quan-sat-nguyen-sinh-vat" ? (
          <MetricGrid columns={3}>
            <MetricCard
              label="Đối tượng"
              value="Trùng giày & Trùng roi"
              subtext="Sinh vật nhân thực đơn bào"
              tone="primary"
            />
            <MetricCard
              label="Kích thước điển hình"
              value="50 – 250 μm"
              subtext="Lớn gấp ~50 lần vi khuẩn"
              tone="sky"
            />
            <MetricCard
              label="Cơ quan di chuyển"
              value="Lông bơi / Roi bơi"
              tone="orange"
            />
          </MetricGrid>
        ) : (
          <MetricGrid columns={3}>
            <MetricCard
              label="Đối tượng"
              value="Vi khuẩn Lactic"
              subtext="Tế bào nhân sơ có lợi"
              tone="primary"
            />
            <MetricCard
              label="Kích thước điển hình"
              value="1 – 5 μm"
              subtext="Rất nhỏ, cần nhuộm & phóng đại lớn"
              tone="orange"
            />
            <MetricCard
              label="Giới hạn kính quang học"
              value={bacteriaMag >= 400 ? "Chỉ thấy hình dạng" : "Quá nhỏ ở 100x"}
              subtext="Không thấy rõ cấu trúc bên trong"
              tone="violet"
            />
          </MetricGrid>
        )
      }
      bottomPanel={
        <div className="space-y-4">
          {activityId === "quan-sat-vi-khuan" && bacteriaMag === 100 && (
            <SafetyBanner
              variant="info"
              title="Độ phóng đại 100x chưa đủ để nhận diện hình dạng vi khuẩn"
              message="Vi khuẩn chỉ dài khoảng 1–5 μm nên ở 100x chỉ trông như những chấm li ti. Hãy chuyển sang 400x hoặc chế độ vật kính dầu 1000x kết hợp nhuộm xanh methylene."
            />
          )}

          <MeasurementTable
            columns={[
              { key: "sample", label: "Mẫu tiêu bản" },
              { key: "mag", label: "Phóng đại", align: "center" },
              { key: "sizeRange", label: "Cỡ kích thước" },
              { key: "observation", label: "Kết quả quan sát" },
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
      <div className="flex flex-col items-center justify-center py-1">
        <canvas
          ref={canvasRef}
          width={250}
          height={250}
          className="rounded-full"
        />
        <p className="mt-2 text-xs text-text-muted">
          {activityId === "quan-sat-nguyen-sinh-vat"
            ? "Trùng giày (xanh dương, có lông bơi) & Trùng roi xanh (xanh lục, có điểm mắt đỏ)"
            : "Trực khuẩn hình que (Lactobacillus) & chuỗi cầu khuẩn (Streptococcus thermophilus)"}
        </p>
      </div>
    </SimulationShell>
  );
}
