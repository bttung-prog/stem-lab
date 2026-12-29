"use client";

import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  MeasurementTable,
  MetricCard,
  MetricGrid,
  SimulationShell,
  ThreeStage,
  createLabelSprite,
  updateLabelSprite,
  useClientMounted,
} from "../common";

const ACTIVITIES = [
  {
    id: "tung-dong-xu",
    title: "Hoạt động 1: Tung đồng xu cân đối, đồng chất (3D)",
    description:
      "Tung đồng xu 3D trên bàn thí nghiệm với tập kết quả có thể {S, N}, kiểm đếm số lần xuất hiện k và tính xác suất thực nghiệm k/N.",
  },
  {
    id: "gieo-xuc-xac",
    title: "Hoạt động 2: Gieo xúc xắc 6 mặt cân đối, đồng chất (3D)",
    description:
      "Gieo viên xúc xắc 3D 6 mặt với tập kết quả có thể {1, 2, 3, 4, 5, 6} và theo dõi sự ổn định của tỉ số k/N khi N tăng lớn.",
  },
];

const COIN_EVENTS = [
  {
    id: "coin-S",
    label: "Sự kiện A: Xuất hiện mặt Sấp (S)",
    expectedRatio: 0.5,
    expectedLabel: "1/2 = 0,5 (50%)",
    check: (outcome) => outcome === "S",
  },
  {
    id: "coin-N",
    label: "Sự kiện B: Xuất hiện mặt Ngửa (N)",
    expectedRatio: 0.5,
    expectedLabel: "1/2 = 0,5 (50%)",
    check: (outcome) => outcome === "N",
  },
];

const DICE_EVENTS = [
  {
    id: "dice-6",
    label: "Sự kiện A: Xuất hiện mặt 6 chấm",
    expectedRatio: Number((1 / 6).toFixed(3)),
    expectedLabel: "≈ 0,167 (16,7%)",
    check: (outcome) => outcome === 6,
  },
  {
    id: "dice-even",
    label: "Sự kiện B: Số chấm xuất hiện là số chẵn (2; 4; 6)",
    expectedRatio: 0.5,
    expectedLabel: "0,5 (50%)",
    check: (outcome) => outcome % 2 === 0,
  },
  {
    id: "dice-gt4",
    label: "Sự kiện C: Số chấm xuất hiện lớn hơn 4 (5; 6)",
    expectedRatio: Number((2 / 6).toFixed(3)),
    expectedLabel: "≈ 0,333 (33,3%)",
    check: (outcome) => outcome > 4,
  },
];

const TRIAL_BATCHES = [1, 10, 50, 200, 1000];

const DICE_PIPS = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 24],
    [72, 24],
    [28, 50],
    [72, 50],
    [28, 76],
    [72, 76],
  ],
};

function createCoinFaceTexture(THREE, letter, subtitle, bgHex, ringHex) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  const grad = ctx.createRadialGradient(96, 90, 15, 128, 128, 126);
  grad.addColorStop(0, "#ffffff");
  grad.addColorStop(0.35, bgHex);
  grad.addColorStop(1, ringHex);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(128, 128, 124, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(128, 128, 106, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "#0f172a";
  ctx.font = "900 104px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(letter, 128, 116);

  ctx.font = "800 24px system-ui, sans-serif";
  ctx.fillText(subtitle, 128, 186);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDiceFaceTexture(THREE, faceNum) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 246, 246);

  const pips = DICE_PIPS[faceNum] || DICE_PIPS[1];
  const isRed = faceNum === 1 || faceNum === 4;
  ctx.fillStyle = isRed ? "#dc2626" : "#1e1b4b";

  pips.forEach(([px, py]) => {
    const cx = (px / 100) * 256;
    const cy = (py / 100) * 256;
    const r = faceNum === 1 ? 30 : 21;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Góc quay chuẩn của Box 3D để đúng mặt số `face` hướng thẳng lên trục +Y.
 * Thứ tự mặt của Three.js BoxGeometry: [+X:2, -X:5, +Y:1, -Y:6, +Z:3, -Z:4]
 */
function getDiceTargetEuler(face) {
  switch (face) {
    case 1:
      return [0, 0, 0]; // +Y lên trên
    case 6:
      return [Math.PI, 0, 0]; // -Y lên trên
    case 2:
      return [0, 0, Math.PI / 2]; // +X quay sang +Y
    case 5:
      return [0, 0, -Math.PI / 2]; // -X quay sang +Y
    case 3:
      return [-Math.PI / 2, 0, 0]; // +Z quay sang +Y
    case 4:
      return [Math.PI / 2, 0, 0]; // -Z quay sang +Y
    default:
      return [0, 0, 0];
  }
}

function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export default function Toan6XacSuatThucNghiemSim({ experiment }) {
  const mounted = useClientMounted();
  const [activityId, setActivityId] = useState("tung-dong-xu");
  const [coinEventId, setCoinEventId] = useState("coin-S");
  const [diceEventId, setDiceEventId] = useState("dice-6");

  const [coinOutcomes, setCoinOutcomes] = useState([]);
  const [diceOutcomes, setDiceOutcomes] = useState([]);
  const [logs, setLogs] = useState([]);

  const rollTriggerRef = useRef({ seq: 0, batch: 1 });

  const isCoin = activityId === "tung-dong-xu";
  const outcomes = isCoin ? coinOutcomes : diceOutcomes;

  const activeEvent = useMemo(() => {
    if (isCoin) {
      return COIN_EVENTS.find((e) => e.id === coinEventId) || COIN_EVENTS[0];
    }
    return DICE_EVENTS.find((e) => e.id === diceEventId) || DICE_EVENTS[0];
  }, [isCoin, coinEventId, diceEventId]);

  const stats = useMemo(() => {
    const totalN = outcomes.length;
    const possibleKeys = isCoin ? ["S", "N"] : [1, 2, 3, 4, 5, 6];
    const counts = {};
    possibleKeys.forEach((key) => {
      counts[key] = 0;
    });

    let eventCountK = 0;
    const series = [];
    const stride = Math.max(1, Math.floor(totalN / 45));

    outcomes.forEach((val, idx) => {
      counts[val] = (counts[val] || 0) + 1;
      if (activeEvent.check(val)) {
        eventCountK += 1;
      }
      const nNow = idx + 1;
      if (nNow <= 10 || nNow % stride === 0 || nNow === totalN) {
        series.push({
          n: nNow,
          ratio: Number((eventCountK / nNow).toFixed(3)),
        });
      }
    });

    const empiricalDecimal =
      totalN > 0 ? Number((eventCountK / totalN).toFixed(4)) : 0;
    const empiricalPercent =
      totalN > 0 ? Number(((eventCountK / totalN) * 100).toFixed(1)) : 0;
    const divisor = totalN > 0 ? gcd(eventCountK, totalN) : 1;
    const simplifiedFraction =
      totalN > 0 && divisor > 1
        ? `${eventCountK / divisor}/${totalN / divisor}`
        : null;

    const freqData = possibleKeys.map((key) => ({
      face: isCoin ? `Mặt ${key}` : `${key} chấm`,
      rawKey: key,
      count: counts[key],
      ratio: totalN > 0 ? Number((counts[key] / totalN).toFixed(3)) : 0,
    }));

    return {
      totalN,
      eventCountK,
      empiricalDecimal,
      empiricalPercent,
      simplifiedFraction,
      freqData,
      series,
      lastOutcome: totalN > 0 ? outcomes[totalN - 1] : null,
      recentOutcomes: outcomes.slice(-14),
    };
  }, [outcomes, isCoin, activeEvent]);

  const liveSnapshot = {
    isCoin,
    lastOutcome: stats.lastOutcome,
    totalN: stats.totalN,
    eventHit:
      stats.lastOutcome !== null
        ? activeEvent.check(stats.lastOutcome)
        : null,
  };
  const liveRef = useRef(liveSnapshot);
  useLayoutEffect(() => {
    liveRef.current = liveSnapshot;
  });

  const setupThreeScene = useCallback(({ THREE, scene, sceneKey }) => {
    const coinMode = sceneKey
      ? sceneKey === "tung-dong-xu"
      : liveRef.current.isCoin;

    // Khay nỉ xanh lục viền gỗ sồi sang trọng để tung đồng xu / gieo xúc xắc
    const trayFelt = new THREE.Mesh(
      new THREE.CylinderGeometry(1.9, 1.95, 0.1, 48),
      new THREE.MeshStandardMaterial({
        color: "#0f766e",
        roughness: 0.88,
      })
    );
    trayFelt.position.y = 0.05;
    trayFelt.receiveShadow = true;
    scene.add(trayFelt);

    const trayRim = new THREE.Mesh(
      new THREE.TorusGeometry(1.92, 0.1, 16, 48),
      new THREE.MeshStandardMaterial({
        color: "#92400e",
        roughness: 0.45,
        metalness: 0.1,
      })
    );
    trayRim.rotation.x = Math.PI / 2;
    trayRim.position.y = 0.12;
    trayRim.castShadow = true;
    scene.add(trayRim);

    const resultSprite = createLabelSprite("Nhấn +1, +10... để tung 3D", {
      bg: "rgba(30, 27, 75, 0.9)",
      scale: 0.34,
    });
    resultSprite.position.set(0, 2.05, 0);
    scene.add(resultSprite);

    let actorMesh;
    const baseRestY = coinMode ? 0.16 : 0.48;

    if (coinMode) {
      // CylinderGeometry materials: [cạnh bên, mặt trên (+Y = S), mặt dưới (-Y = N)]
      const sideMat = new THREE.MeshStandardMaterial({
        color: "#f59e0b",
        metalness: 0.78,
        roughness: 0.25,
      });
      const topMat = new THREE.MeshStandardMaterial({
        map: createCoinFaceTexture(
          THREE,
          "S",
          "MẶT SẤP",
          "#7dd3fc",
          "#0284c7"
        ),
        metalness: 0.45,
        roughness: 0.28,
      });
      const bottomMat = new THREE.MeshStandardMaterial({
        map: createCoinFaceTexture(
          THREE,
          "N",
          "MẶT NGỬA",
          "#fde047",
          "#d97706"
        ),
        metalness: 0.45,
        roughness: 0.28,
      });

      actorMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.62, 0.62, 0.11, 48),
        [sideMat, topMat, bottomMat]
      );
      actorMesh.position.y = baseRestY;
      actorMesh.castShadow = true;
      scene.add(actorMesh);
    } else {
      // Viên xúc xắc bo tròn 6 mặt: [+X:2, -X:5, +Y:1, -Y:6, +Z:3, -Z:4]
      const faceOrder = [2, 5, 1, 6, 3, 4];
      const materials = faceOrder.map(
        (num) =>
          new THREE.MeshStandardMaterial({
            map: createDiceFaceTexture(THREE, num),
            roughness: 0.24,
            metalness: 0.05,
          })
      );
      actorMesh = new THREE.Mesh(
        new RoundedBoxGeometry(0.76, 0.76, 0.76, 5, 0.11),
        materials
      );
      actorMesh.rotation.order = "YXZ";
      actorMesh.position.y = baseRestY;
      actorMesh.castShadow = true;
      scene.add(actorMesh);
    }

    let seenSeq = rollTriggerRef.current.seq;
    let animProgress = 1; // 0 -> 1 khi đang bay lật / nảy trên bàn
    let extraSpinsX = 4;
    let extraSpinsZ = 2;
    let yawEnd = 0.35;

    return {
      update(dt) {
        const { lastOutcome, totalN, eventHit } = liveRef.current;

        if (rollTriggerRef.current.seq !== seenSeq) {
          seenSeq = rollTriggerRef.current.seq;
          animProgress = 0;
          extraSpinsX = 3 + Math.floor(Math.random() * 2);
          extraSpinsZ = 2 + Math.floor(Math.random() * 2);
          yawEnd = (Math.random() - 0.5) * 1.1;
        }

        if (animProgress < 1) {
          animProgress = Math.min(1, animProgress + dt * 1.65);
        }

        // Quỹ đạo tung lên không trung + nảy nhẹ 1 nhịp trên thảm nỉ
        let bounceH = 0;
        if (animProgress < 0.72) {
          const u = animProgress / 0.72;
          bounceH = Math.sin(u * Math.PI) * 1.45;
        } else if (animProgress < 1) {
          const u = (animProgress - 0.72) / 0.28;
          bounceH = Math.sin(u * Math.PI) * 0.28;
        }
        actorMesh.position.y = baseRestY + bounceH;

        // Góc đích chính xác theo kết quả vừa tung / gieo
        let targetRx = 0;
        let targetRy = yawEnd;
        let targetRz = 0;

        if (coinMode) {
          targetRx = lastOutcome === "N" ? Math.PI : 0;
          targetRy = 0;
        } else {
          const [ex, ey, ez] = getDiceTargetEuler(lastOutcome || 6);
          targetRx = ex;
          targetRy = ey + yawEnd;
          targetRz = ez;
        }

        const easeOut = 1 - Math.pow(1 - animProgress, 3);
        const spinDecay = 1 - easeOut;

        actorMesh.rotation.set(
          targetRx + spinDecay * extraSpinsX * Math.PI * 2,
          targetRy + spinDecay * Math.PI * 1.5,
          targetRz +
            (coinMode ? 0 : spinDecay * extraSpinsZ * Math.PI * 2)
        );

        if (totalN === 0) {
          updateLabelSprite(
            resultSprite,
            coinMode
              ? "Nhấn +1, +10... để tung đồng xu 3D"
              : "Nhấn +1, +10... để gieo xúc xắc 3D",
            { bg: "rgba(30, 27, 75, 0.88)" }
          );
        } else if (animProgress < 0.92) {
          updateLabelSprite(resultSprite, "Đang tung ngẫu nhiên...", {
            bg: "rgba(109, 40, 217, 0.9)",
          });
        } else {
          const txt = coinMode
            ? `Lần #${totalN}: Mặt ${lastOutcome === "S" ? "Sấp (S)" : "Ngửa (N)"}`
            : `Lần #${totalN}: Mặt ${lastOutcome} chấm`;
          updateLabelSprite(resultSprite, txt, {
            bg: eventHit
              ? "rgba(5, 150, 105, 0.94)"
              : "rgba(51, 65, 85, 0.92)",
          });
        }
      },
    };
  }, []);

  const runBatchTrials = (batchCount) => {
    rollTriggerRef.current = {
      seq: rollTriggerRef.current.seq + 1,
      batch: batchCount,
    };
    if (isCoin) {
      const added = Array.from({ length: batchCount }, () =>
        Math.random() < 0.5 ? "S" : "N"
      );
      setCoinOutcomes((prev) => [...prev, ...added]);
    } else {
      const added = Array.from(
        { length: batchCount },
        () => Math.floor(Math.random() * 6) + 1
      );
      setDiceOutcomes((prev) => [...prev, ...added]);
    }
  };

  const handleClearCurrentTrials = () => {
    if (isCoin) {
      setCoinOutcomes([]);
    } else {
      setDiceOutcomes([]);
    }
  };

  const handleReset = () => {
    setCoinOutcomes([]);
    setDiceOutcomes([]);
    setLogs([]);
  };

  const handleRecord = () => {
    if (stats.totalN === 0) return false;
    setLogs((prev) => [
      ...prev,
      {
        index: prev.length + 1,
        mode: isCoin ? "Tung đồng xu 3D" : "Gieo xúc xắc 3D",
        event: activeEvent.label.replace(/^Sự kiện [ABC]: /, ""),
        totalN: stats.totalN,
        countK: stats.eventCountK,
        empirical: `${stats.eventCountK}/${stats.totalN} ≈ ${stats.empiricalDecimal} (${stats.empiricalPercent}%)`,
      },
    ]);
    return true;
  };

  const controls = (
    <div className="space-y-4">
      <div className="rounded-xl border border-violet-100 bg-violet-50/70 p-3 text-xs">
        <p className="font-bold text-violet-900">
          Tập hợp các kết quả có thể xảy ra của phép thử:
        </p>
        <p className="mt-1 font-mono text-sm font-extrabold text-violet-700">
          {isCoin
            ? "{ S (Mặt Sấp), N (Mặt Ngửa) }"
            : "{ 1; 2; 3; 4; 5; 6 } (số chấm mặt trên)"}
        </p>
      </div>

      <div>
        <p className="mb-1.5 text-xs font-bold text-slate-700">
          Chọn sự kiện cần tính xác suất thực nghiệm
        </p>
        <div className="space-y-1.5">
          {(isCoin ? COIN_EVENTS : DICE_EVENTS).map((ev) => {
            const active = ev.id === activeEvent.id;
            return (
              <button
                key={ev.id}
                type="button"
                onClick={() =>
                  isCoin ? setCoinEventId(ev.id) : setDiceEventId(ev.id)
                }
                className={`w-full cursor-pointer rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                  active
                    ? "border-violet-600 bg-violet-50 text-violet-900 shadow-xs"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {ev.label}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className="mb-1.5 text-xs font-bold text-slate-700">
          Tung / Gieo 3D lặp lại ngẫu nhiên
        </p>
        <div className="grid grid-cols-3 gap-1.5">
          {TRIAL_BATCHES.map((batch) => (
            <button
              key={batch}
              type="button"
              onClick={() => runBatchTrials(batch)}
              className="cursor-pointer rounded-xl bg-violet-600 px-2.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-violet-700 active:scale-[0.98]"
            >
              +{batch} lần
            </button>
          ))}
          <button
            type="button"
            onClick={handleClearCurrentTrials}
            disabled={stats.totalN === 0}
            className="cursor-pointer rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
          >
            Xóa đợt này
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
        <p className="font-bold text-slate-900">Công thức Toán 6:</p>
        <p className="mt-1">
          Xác suất thực nghiệm của sự kiện A sau{" "}
          <strong className="text-slate-900">N</strong> lần thử bằng tỉ số{" "}
          <strong className="font-mono text-violet-700">k / N</strong>, trong đó{" "}
          <strong className="text-slate-900">k</strong> là số lần sự kiện A xảy
          ra trong N lần thực hiện phép thử.
        </p>
      </div>
    </div>
  );

  const metrics = (
    <MetricGrid cols={2}>
      <MetricCard
        label="Tổng số lần thử (N)"
        value={stats.totalN}
        unit="lần"
        tone="sky"
        sub={
          stats.lastOutcome !== null
            ? `Kết quả vừa ra: ${isCoin ? `Mặt ${stats.lastOutcome}` : `${stats.lastOutcome} chấm`}`
            : "Chưa thực hiện phép thử"
        }
      />
      <MetricCard
        label="Số lần sự kiện xảy ra (k)"
        value={stats.eventCountK}
        unit="lần"
        tone="emerald"
        sub={
          stats.lastOutcome !== null
            ? activeEvent.check(stats.lastOutcome)
              ? "Lần vừa thử: Sự kiện CÓ xảy ra"
              : "Lần vừa thử: Sự kiện KHÔNG xảy ra"
            : "Chọn nút +1, +10, +50... để tung 3D"
        }
      />
      <MetricCard
        label="Xác suất thực nghiệm (k/N)"
        value={stats.totalN > 0 ? `${stats.eventCountK}/${stats.totalN}` : "—"}
        tone="amber"
        sub={
          stats.totalN > 0
            ? stats.simplifiedFraction
              ? `Rút gọn: ${stats.simplifiedFraction}`
              : "Phân số đã tối giản"
            : "Cần N ≥ 1 phép thử"
        }
      />
      <MetricCard
        label="Dạng thập phân & Phần trăm"
        value={
          stats.totalN > 0
            ? `${stats.empiricalDecimal} (${stats.empiricalPercent}%)`
            : "—"
        }
        tone="neutral"
        sub={`Mức ổn định khi N rất lớn: ${activeEvent.expectedLabel}`}
      />
    </MetricGrid>
  );

  const bottomPanel = (
    <div className="space-y-4">
      {/* 2 biểu đồ Recharts: Tần số các kết quả & Diễn biến xác suất thực nghiệm k/N theo N */}
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-3">
          <p className="mb-1 text-xs font-bold text-slate-700">
            Biểu đồ cột tần số xuất hiện (N = {stats.totalN})
          </p>
          <div className="h-44 w-full">
            {mounted && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={stats.freqData}
                  margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="face" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={(value) => [`${value} lần`, "Số lần xuất hiện"]}
                  />
                  <Bar dataKey="count" fill="#7c3aed" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3">
          <p className="mb-1 text-xs font-bold text-slate-700">
            Xác suất thực nghiệm k/N khi số lần thử N tăng dần
          </p>
          <div className="h-44 w-full">
            {mounted && (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={
                    stats.series.length > 0
                      ? stats.series
                      : [{ n: 0, ratio: 0 }]
                  }
                  margin={{ top: 8, right: 12, left: -14, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="n" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 1]} tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={(value) => [value, "Tỉ số k/N"]}
                    labelFormatter={(label) => `Sau N = ${label} lần thử`}
                  />
                  <ReferenceLine
                    y={activeEvent.expectedRatio}
                    stroke="#10b981"
                    strokeDasharray="5 4"
                    strokeWidth={1.8}
                  />
                  <Line
                    type="monotone"
                    dataKey="ratio"
                    stroke="#7c3aed"
                    strokeWidth={2.2}
                    dot={stats.series.length <= 20}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Bảng kiểm đếm tần số từng mặt */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <h4 className="mb-2.5 text-xs font-extrabold tracking-wide text-slate-700 uppercase">
          Bảng kiểm đếm số lần xuất hiện của từng kết quả có thể (Tổng N ={" "}
          {stats.totalN})
        </h4>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="px-3 py-2 font-bold">Kết quả có thể</th>
                {stats.freqData.map((row) => (
                  <th
                    key={row.face}
                    className="px-3 py-2 text-center font-bold"
                  >
                    {row.face}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-slate-100">
                <td className="px-3 py-2 font-semibold text-slate-700">
                  Số lần xuất hiện
                </td>
                {stats.freqData.map((row) => (
                  <td
                    key={row.face}
                    className="px-3 py-2 text-center font-mono font-bold text-violet-700"
                  >
                    {row.count}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-3 py-2 font-semibold text-slate-700">
                  Xác suất thực nghiệm
                </td>
                {stats.freqData.map((row) => (
                  <td
                    key={row.face}
                    className="px-3 py-2 text-center font-mono text-slate-600"
                  >
                    {stats.totalN > 0
                      ? `${row.count}/${stats.totalN} (${(row.ratio * 100).toFixed(1)}%)`
                      : "—"}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <MeasurementTable
        title="Nhật ký ghi xác suất thực nghiệm k/N qua các mốc N lần thử"
        columns={[
          { key: "index", label: "Đợt ghi" },
          { key: "mode", label: "Phép thử" },
          { key: "event", label: "Sự kiện quan sát" },
          { key: "totalN", label: "Số lần thử (N)" },
          { key: "countK", label: "Số lần xảy ra (k)" },
          { key: "empirical", label: "Xác suất thực nghiệm (k/N)" },
        ]}
        rows={logs}
        emptyText="Tung đồng xu / gieo xúc xắc 3D ở các mốc 10, 50, 200, 1000 lần rồi nhấn 'Ghi số liệu' để so sánh."
      />
    </div>
  );

  return (
    <SimulationShell
      title={
        experiment?.title || "Phép thử nghiệm, sự kiện và xác suất thực nghiệm"
      }
      subtitle="Bàn xác suất 3D: tung đồng xu kim loại và gieo xúc xắc 6 mặt trực tiếp trong không gian 3 chiều, kết hợp bảng kiểm đếm và biểu đồ hội tụ k/N."
      badge="Toán 6 • Xác suất 3D"
      activities={experiment?.activities || ACTIVITIES}
      activeActivityId={activityId}
      onActivityChange={setActivityId}
      onRecord={handleRecord}
      onReset={handleReset}
      controls={controls}
      metrics={metrics}
      bottomPanel={bottomPanel}
    >
      <div className="space-y-2.5">
        <ThreeStage
          sceneKey={activityId}
          height={315}
          cameraPosition={[0, 2.75, 3.45]}
          cameraTarget={[0, 0.35, 0]}
          onSetup={setupThreeScene}
        />

        {stats.recentOutcomes.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs">
            <span className="font-bold text-slate-600">
              {stats.recentOutcomes.length} lần gần nhất:
            </span>
            {stats.recentOutcomes.map((val, idx) => {
              const hit = activeEvent.check(val);
              return (
                <span
                  key={idx}
                  className={`inline-flex h-6 min-w-6 items-center justify-center rounded-md px-1.5 text-[11px] font-extrabold ${
                    hit
                      ? "bg-emerald-100 text-emerald-800 ring-1 ring-emerald-300"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {val}
                </span>
              );
            })}
          </div>
        )}
      </div>
    </SimulationShell>
  );
}
