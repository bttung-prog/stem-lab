"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  MeasurementTable,
  MetricCard,
  MetricGrid,
  ParamSlider,
  SimulationShell,
  ThreeStage,
  createLabelSprite,
  updateLabelSprite,
  useClientMounted,
} from "@/components/simulations/common";

// Đường cong đun nóng nước đá chuẩn ở 1 atm (-15 °C -> 100 °C sôi)
function computeWaterState(timeMin) {
  if (timeMin <= 3) {
    return {
      tempC: Number((-15 + (timeMin / 3) * 15).toFixed(1)),
      phase: "Thể rắn (Nước đá)",
      process: "Đá đang nhận nhiệt tăng tới 0 °C",
      iceRatio: 1,
      liquidRatio: 0,
      boiling: false,
    };
  }
  if (timeMin <= 8) {
    const frac = (timeMin - 3) / 5;
    return {
      tempC: 0.0,
      phase: "Rắn + Lỏng (0 °C)",
      process: "Đang nóng chảy — Nhiệt độ giữ không đổi ở 0 °C",
      iceRatio: Number((1 - frac).toFixed(2)),
      liquidRatio: Number(frac.toFixed(2)),
      boiling: false,
    };
  }
  if (timeMin <= 16) {
    const frac = (timeMin - 8) / 8;
    return {
      tempC: Number((frac * 100).toFixed(1)),
      phase: "Thể lỏng (Nước)",
      process: "Nước nóng dần & bay hơi trên mặt thoáng, ngưng tụ ở kính lạnh",
      iceRatio: 0,
      liquidRatio: 1,
      boiling: false,
    };
  }
  return {
    tempC: 100.0,
    phase: "Lỏng + Hơi (Sôi 100 °C)",
    process: "Đang sôi ở 100 °C (1 atm) — Bay hơi cả trong lòng & mặt thoáng",
    iceRatio: 0,
    liquidRatio: Math.max(0.45, Number((1 - (timeMin - 16) * 0.06).toFixed(2))),
    boiling: true,
  };
}

function createGauzeTexture(THREE) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#64748b";
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2;
  for (let i = 0; i <= 128; i += 12) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 128);
    ctx.moveTo(0, i);
    ctx.lineTo(128, i);
    ctx.stroke();
  }
  // Tâm tròn chịu nhiệt màu trắng xám ở giữa lưới tản nhiệt
  ctx.fillStyle = "rgba(241, 245, 249, 0.72)";
  ctx.beginPath();
  ctx.arc(64, 64, 38, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function Khtn6ChuyenTheSim({ experiment }) {
  const mounted = useClientMounted();
  const [timeMin, setTimeMin] = useState(0);
  const [powerLevel, setPowerLevel] = useState(2);
  const [isRunning, setIsRunning] = useState(false);
  const [showColdGlass, setShowColdGlass] = useState(true);
  const [records, setRecords] = useState([]);

  const state = useMemo(() => computeWaterState(timeMin), [timeMin]);

  const chartData = useMemo(() => {
    const pts = [];
    for (let t = 0; t <= 22; t += 1) {
      pts.push({
        time: t,
        temp: computeWaterState(t).tempC,
      });
    }
    return pts;
  }, []);

  const liveSnapshot = {
    state,
    timeMin,
    powerLevel,
    isRunning,
    showColdGlass,
  };
  const liveRef = useRef(liveSnapshot);
  useLayoutEffect(() => {
    liveRef.current = liveSnapshot;
  });

  // Chạy thời gian đun tự động
  useEffect(() => {
    if (!isRunning || powerLevel === 0) return undefined;
    const id = setInterval(() => {
      setTimeMin((prev) => {
        const next = Number((prev + 0.15 * powerLevel).toFixed(2));
        if (next >= 22) {
          setIsRunning(false);
          return 22;
        }
        return next;
      });
    }, 100);
    return () => clearInterval(id);
  }, [isRunning, powerLevel]);

  const setupThreeScene = useCallback(({ THREE, scene }) => {
    const labCenterX = -0.95;

    // ===== 1. KIỀNG ĐUN 3 CHÂN + LƯỚI TẢN NHIỆT + ĐÈN CỒN 3D =====
    const ironMat = new THREE.MeshStandardMaterial({
      color: "#334155",
      metalness: 0.78,
      roughness: 0.32,
    });
    const standHeight = 0.92;

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.56, 0.035, 14, 36),
      ironMat
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(labCenterX, standHeight, 0);
    ring.castShadow = true;
    scene.add(ring);

    for (let i = 0; i < 3; i += 1) {
      const ang = (i * Math.PI * 2) / 3 + 0.4;
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.028, 0.028, standHeight + 0.04, 14),
        ironMat
      );
      leg.position.set(
        labCenterX + Math.cos(ang) * 0.56,
        standHeight / 2,
        Math.sin(ang) * 0.56
      );
      leg.rotation.z = -Math.cos(ang) * 0.12;
      leg.rotation.x = Math.sin(ang) * 0.12;
      leg.castShadow = true;
      scene.add(leg);
    }

    // Lưới tản nhiệt
    const gauze = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 0.026, 1.18),
      new THREE.MeshStandardMaterial({
        map: createGauzeTexture(THREE),
        roughness: 0.6,
        metalness: 0.4,
      })
    );
    gauze.position.set(labCenterX, standHeight + 0.02, 0);
    gauze.receiveShadow = true;
    scene.add(gauze);

    // Đèn cồn thủy tinh + bấc + ngọn lửa 3D
    const lampGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.32, 0.34, 24),
      new THREE.MeshPhysicalMaterial({
        color: "#e0f2fe",
        transparent: true,
        opacity: 0.68,
        roughness: 0.1,
      })
    );
    lampGlass.position.set(labCenterX, 0.17, 0);
    lampGlass.castShadow = true;
    scene.add(lampGlass);

    const alcoholLiquid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.28, 0.2, 24),
      new THREE.MeshStandardMaterial({
        color: "#38bdf8",
        transparent: true,
        opacity: 0.55,
      })
    );
    alcoholLiquid.position.set(labCenterX, 0.12, 0);
    scene.add(alcoholLiquid);

    const wickHolder = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.075, 0.1, 16),
      new THREE.MeshStandardMaterial({
        color: "#d97706",
        metalness: 0.75,
        roughness: 0.25,
      })
    );
    wickHolder.position.set(labCenterX, 0.37, 0);
    scene.add(wickHolder);

    const flameGroup = new THREE.Group();
    flameGroup.position.set(labCenterX, 0.42, 0);
    const outerFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.12, 0.42, 18),
      new THREE.MeshBasicMaterial({
        color: "#f97316",
        transparent: true,
        opacity: 0.86,
      })
    );
    outerFlame.position.y = 0.21;
    flameGroup.add(outerFlame);

    const innerFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.065, 0.24, 16),
      new THREE.MeshBasicMaterial({
        color: "#fef08a",
        transparent: true,
        opacity: 0.95,
      })
    );
    innerFlame.position.y = 0.12;
    flameGroup.add(innerFlame);
    scene.add(flameGroup);

    // ===== 2. CỐC THỦY TINH BEAKER 3D + ĐÁ VIÊN + NƯỚC + BỌT SÔI + NHIỆT KẾ =====
    const beakerBaseY = standHeight + 0.035;
    const beakerR = 0.45;
    const beakerH = 1.08;

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: "#e0f2fe",
      transparent: true,
      opacity: 0.34,
      roughness: 0.08,
      metalness: 0.05,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const beakerWall = new THREE.Mesh(
      new THREE.CylinderGeometry(beakerR, beakerR * 0.96, beakerH, 32, 1, true),
      glassMat
    );
    beakerWall.position.set(labCenterX, beakerBaseY + beakerH / 2, 0);
    scene.add(beakerWall);

    const beakerRim = new THREE.Mesh(
      new THREE.TorusGeometry(beakerR, 0.018, 12, 36),
      new THREE.MeshStandardMaterial({
        color: "#bae6fd",
        roughness: 0.15,
        transparent: true,
        opacity: 0.75,
      })
    );
    beakerRim.rotation.x = Math.PI / 2;
    beakerRim.position.set(labCenterX, beakerBaseY + beakerH, 0);
    scene.add(beakerRim);

    // Cột nước lỏng bên trong cốc
    const waterMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(beakerR * 0.92, beakerR * 0.9, 1, 28),
      new THREE.MeshPhysicalMaterial({
        color: "#0ea5e9",
        transparent: true,
        opacity: 0.56,
        roughness: 0.15,
      })
    );
    scene.add(waterMesh);

    // 5 viên nước đá 3D trong mờ
    const iceMat = new THREE.MeshPhysicalMaterial({
      color: "#e0f2fe",
      transparent: true,
      opacity: 0.85,
      roughness: 0.18,
    });
    const iceOffsets = [
      [-0.16, 0.16, 0.1, 0.2, 0.3],
      [0.16, 0.16, -0.08, -0.25, 0.15],
      [0, 0.17, 0.18, 0.15, -0.2],
      [-0.08, 0.34, -0.1, -0.3, 0.25],
      [0.1, 0.35, 0.06, 0.28, -0.18],
    ];
    const iceCubes = iceOffsets.map(([ox, oy, oz, rx, rz]) => {
      const cube = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.2, 0.22),
        iceMat
      );
      cube.userData = { ox, oy, oz, rx, rz };
      scene.add(cube);
      return cube;
    });

    // Bọt khí sôi 3D & luồng hơi nước 3D
    const bubbleMat = new THREE.MeshStandardMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.85,
      roughness: 0.1,
    });
    const bubbles = Array.from({ length: 14 }, (_, idx) => {
      const b = new THREE.Mesh(
        new THREE.SphereGeometry(0.028, 10, 10),
        bubbleMat
      );
      const ang = idx * 2.1;
      const rad = 0.08 + (idx % 4) * 0.07;
      b.userData = {
        ox: Math.cos(ang) * rad,
        oz: Math.sin(ang) * rad,
        phase: idx * 0.17,
      };
      scene.add(b);
      return b;
    });

    const steamMat = new THREE.MeshBasicMaterial({
      color: "#e2e8f0",
      transparent: true,
      opacity: 0.38,
    });
    const steamPuffs = Array.from({ length: 8 }, (_, idx) => {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 12, 12),
        steamMat
      );
      puff.userData = {
        ox: ((idx % 4) - 1.5) * 0.11,
        oz: (Math.floor(idx / 4) - 0.5) * 0.14,
        phase: idx * 0.25,
      };
      scene.add(puff);
      return puff;
    });

    // Nhiệt kế phòng thí nghiệm 3D cắm trong cốc
    const thermoTube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, 1.35, 16),
      new THREE.MeshPhysicalMaterial({
        color: "#ffffff",
        transparent: true,
        opacity: 0.55,
        roughness: 0.1,
      })
    );
    thermoTube.position.set(labCenterX - 0.26, beakerBaseY + 0.82, -0.15);
    scene.add(thermoTube);

    const thermoBulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.048, 16, 16),
      new THREE.MeshStandardMaterial({ color: "#dc2626", roughness: 0.25 })
    );
    thermoBulb.position.set(labCenterX - 0.26, beakerBaseY + 0.14, -0.15);
    scene.add(thermoBulb);

    const thermoRed = new THREE.Mesh(
      new THREE.CylinderGeometry(0.013, 0.013, 1, 12),
      new THREE.MeshBasicMaterial({ color: "#dc2626" })
    );
    scene.add(thermoRed);

    const tempSprite = createLabelSprite("-15.0 °C", {
      bg: "rgba(185, 28, 28, 0.92)",
      scale: 0.34,
    });
    tempSprite.position.set(labCenterX - 0.35, beakerBaseY + 1.62, -0.15);
    scene.add(tempSprite);

    // Tấm kính lạnh nghiêng phía trên miệng cốc + giọt nước ngưng tụ 3D
    const coldGlassGroup = new THREE.Group();
    coldGlassGroup.position.set(labCenterX + 0.05, beakerBaseY + 1.34, 0);
    coldGlassGroup.rotation.z = 0.16;

    const glassPlate = new THREE.Mesh(
      new THREE.BoxGeometry(1.12, 0.035, 0.78),
      new THREE.MeshPhysicalMaterial({
        color: "#bae6fd",
        transparent: true,
        opacity: 0.52,
        roughness: 0.08,
      })
    );
    coldGlassGroup.add(glassPlate);

    const dropMat = new THREE.MeshPhysicalMaterial({
      color: "#0284c7",
      transparent: true,
      opacity: 0.88,
      roughness: 0.08,
    });
    const drops = Array.from({ length: 9 }, (_, idx) => {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 12), dropMat);
      d.position.set(
        ((idx % 3) - 1) * 0.24,
        -0.03,
        (Math.floor(idx / 3) - 1) * 0.18
      );
      coldGlassGroup.add(d);
      return d;
    });

    const glassLabel = createLabelSprite("Kính lạnh (Ngưng tụ)", {
      bg: "rgba(3, 105, 161, 0.88)",
      scale: 0.3,
    });
    glassLabel.position.set(0.1, 0.22, 0);
    coldGlassGroup.add(glassLabel);
    scene.add(coldGlassGroup);

    // ===== 3. HỘP KÍNH 3D MÔ HÌNH HẠT PHÂN TỬ (3x3x3 = 27 PHÂN TỬ 3 CHIỀU) =====
    const boxCenterX = 1.25;
    const boxCenterY = 1.18;
    const boxSize = 1.38;

    const chamberEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(
        new THREE.BoxGeometry(boxSize, boxSize, boxSize)
      ),
      new THREE.LineBasicMaterial({ color: "#64748b" })
    );
    chamberEdges.position.set(boxCenterX, boxCenterY, 0);
    scene.add(chamberEdges);

    const chamberBox = new THREE.Mesh(
      new THREE.BoxGeometry(boxSize, boxSize, boxSize),
      new THREE.MeshPhysicalMaterial({
        color: "#f8fafc",
        transparent: true,
        opacity: 0.16,
        roughness: 0.1,
        depthWrite: false,
      })
    );
    chamberBox.position.set(boxCenterX, boxCenterY, 0);
    scene.add(chamberBox);

    const molLabel = createLabelSprite("Mô hình hạt 3D", {
      bg: "rgba(22, 101, 52, 0.92)",
      scale: 0.34,
    });
    molLabel.position.set(boxCenterX, boxCenterY + boxSize / 2 + 0.24, 0);
    scene.add(molLabel);

    const molecules = [];
    const sphereGeo = new THREE.SphereGeometry(0.082, 18, 18);
    for (let ix = 0; ix < 3; ix += 1) {
      for (let iy = 0; iy < 3; iy += 1) {
        for (let iz = 0; iz < 3; iz += 1) {
          const mat = new THREE.MeshStandardMaterial({
            color: "#0284c7",
            roughness: 0.25,
            metalness: 0.15,
          });
          const mesh = new THREE.Mesh(sphereGeo, mat);
          const gx = (ix - 1) * 0.34;
          const gy = (iy - 1) * 0.34;
          const gz = (iz - 1) * 0.34;
          mesh.position.set(boxCenterX + gx, boxCenterY + gy, gz);
          mesh.userData = {
            gx,
            gy,
            gz,
            x: gx,
            y: gy,
            z: gz,
            vx: (Math.random() - 0.5) * 1.4,
            vy: (Math.random() - 0.5) * 1.4,
            vz: (Math.random() - 0.5) * 1.4,
            seed: molecules.length * 0.7,
          };
          scene.add(mesh);
          molecules.push(mesh);
        }
      }
    }

    return {
      update(dt, elapsed) {
        const {
          state: st,
          powerLevel: pwr,
          isRunning: running,
          showColdGlass: coldOn,
        } = liveRef.current;

        // Ngọn lửa đèn cồn 3D
        flameGroup.visible = pwr > 0 && (running || st.tempC > -15);
        if (flameGroup.visible) {
          const fScale =
            (0.65 + pwr * 0.26) * (1 + Math.sin(elapsed * 24) * 0.08);
          flameGroup.scale.set(
            0.85 + pwr * 0.1,
            running ? fScale : fScale * 0.55,
            0.85 + pwr * 0.1
          );
        }

        // Nước lỏng trong cốc
        waterMesh.visible = st.liquidRatio > 0.01;
        const waterH = Math.max(0.05, 0.72 * st.liquidRatio);
        waterMesh.scale.set(1, waterH, 1);
        waterMesh.position.set(labCenterX, beakerBaseY + 0.02 + waterH / 2, 0);

        // Các viên nước đá tan dần
        iceCubes.forEach((cube, idx) => {
          cube.visible = st.iceRatio > 0.02;
          if (cube.visible) {
            const s = Math.pow(st.iceRatio, 0.42);
            cube.scale.set(s, s, s);
            const bob =
              st.liquidRatio > 0.25
                ? Math.sin(elapsed * 2.6 + idx) * 0.025
                : 0;
            const baseFloatY =
              st.liquidRatio > 0.35
                ? beakerBaseY + waterH * 0.72
                : beakerBaseY + cube.userData.oy * s;
            cube.position.set(
              labCenterX + cube.userData.ox * s,
              baseFloatY + bob,
              cube.userData.oz * s
            );
            cube.rotation.set(
              cube.userData.rx + bob * 2,
              idx * 0.5,
              cube.userData.rz
            );
          }
        });

        // Bọt sôi 3D ở 100 °C
        bubbles.forEach((b) => {
          b.visible = st.boiling;
          if (st.boiling) {
            const prog = (elapsed * 0.95 + b.userData.phase) % 1;
            b.position.set(
              labCenterX +
                b.userData.ox +
                Math.sin(elapsed * 6 + b.userData.phase * 10) * 0.02,
              beakerBaseY + 0.05 + prog * Math.max(0.2, waterH - 0.06),
              b.userData.oz
            );
          }
        });

        // Hơi nước bốc lên từ mặt thoáng
        steamPuffs.forEach((puff) => {
          const active = st.tempC > 20;
          puff.visible = active;
          if (active) {
            const speed = st.boiling ? 0.75 : 0.35;
            const prog = (elapsed * speed + puff.userData.phase) % 1;
            const topSurface = beakerBaseY + waterH + 0.06;
            puff.position.set(
              labCenterX +
                puff.userData.ox +
                Math.sin(elapsed * 2.5 + puff.userData.phase * 8) * 0.05,
              topSurface + prog * 0.62,
              puff.userData.oz
            );
            const sc = (st.boiling ? 1.15 : 0.75) * (0.6 + prog * 0.8);
            puff.scale.set(sc, sc, sc);
          }
        });

        // Cột rượu đỏ trong nhiệt kế (-15..110 °C)
        const normT = Math.max(0.04, (st.tempC + 20) / 130);
        const colH = normT * 1.16;
        thermoRed.scale.set(1, colH, 1);
        thermoRed.position.set(
          labCenterX - 0.26,
          beakerBaseY + 0.16 + colH / 2,
          -0.15
        );
        updateLabelSprite(tempSprite, `${st.tempC.toFixed(1)} °C`, {
          bg: st.boiling
            ? "rgba(225, 29, 72, 0.94)"
            : "rgba(30, 64, 175, 0.92)",
        });

        // Kính lạnh & giọt nước ngưng tụ
        coldGlassGroup.visible = coldOn;
        if (coldOn) {
          const activeDrops =
            st.tempC <= 25
              ? 0
              : st.boiling
                ? 9
                : Math.min(8, Math.floor((st.tempC - 15) / 12));
          drops.forEach((d, idx) => {
            d.visible = idx < activeDrops;
            if (d.visible) {
              const pulse = st.boiling
                ? 1 + Math.sin(elapsed * 3 + idx) * 0.15
                : 0.8;
              d.scale.set(pulse, pulse * 0.85, pulse);
            }
          });
        }

        // Chuyển động 27 hạt phân tử 3D theo 3 thể Rắn - Lỏng - Khí
        updateLabelSprite(molLabel, `Hạt 3D: ${st.phase}`);
        const halfBound = boxSize / 2 - 0.11;

        molecules.forEach((m, idx) => {
          const u = m.userData;
          if (st.iceRatio > 0.55) {
            // Thể rắn: dao động quanh nút mạng tinh thể lập phương 3D
            const amp = 0.018 + ((st.tempC + 15) / 20) * 0.014;
            u.x = u.gx + Math.sin(elapsed * 14 + u.seed) * amp;
            u.y = u.gy + Math.cos(elapsed * 13 + u.seed) * amp;
            u.z = u.gz + Math.sin(elapsed * 15 + u.seed * 1.3) * amp;
            m.material.color.set("#0284c7");
          } else if (!st.boiling) {
            // Thể lỏng: trượt sát nhau ở nửa dưới hộp 3D
            const spd = (0.55 + Math.max(0, st.tempC) / 75) * dt;
            u.vy -= 1.2 * dt;
            u.x += u.vx * spd * 1.8;
            u.y += u.vy * spd * 1.8;
            u.z += u.vz * spd * 1.8;

            if (u.x < -halfBound || u.x > halfBound) u.vx *= -1;
            if (u.z < -halfBound || u.z > halfBound) u.vz *= -1;
            if (u.y < -halfBound) {
              u.y = -halfBound;
              u.vy = Math.abs(u.vy) * 0.85 + 0.35;
            }
            if (u.y > 0.02) {
              u.y = 0.02;
              u.vy = -Math.abs(u.vy);
            }
            u.x = Math.max(-halfBound, Math.min(halfBound, u.x));
            u.z = Math.max(-halfBound, Math.min(halfBound, u.z));
            m.material.color.set("#0ea5e9");
          } else {
            // Sôi 100 °C: phân tử khí màu cam bay hỗn loạn khắp không gian 3D
            const isGas = idx % 2 === 0;
            const mult = isGas ? 2.6 : 1.15;
            u.x += u.vx * dt * mult;
            u.y += u.vy * dt * mult;
            u.z += u.vz * dt * mult;

            const maxY = isGas ? halfBound : -0.05;
            if (u.x < -halfBound || u.x > halfBound) u.vx *= -1;
            if (u.z < -halfBound || u.z > halfBound) u.vz *= -1;
            if (u.y < -halfBound || u.y > maxY) u.vy *= -1;

            u.x = Math.max(-halfBound, Math.min(halfBound, u.x));
            u.y = Math.max(-halfBound, Math.min(maxY, u.y));
            u.z = Math.max(-halfBound, Math.min(halfBound, u.z));
            m.material.color.set(isGas ? "#f97316" : "#0ea5e9");
          }

          m.position.set(boxCenterX + u.x, boxCenterY + u.y, u.z);
        });
      },
    };
  }, []);

  const handleReset = () => {
    setIsRunning(false);
    setTimeMin(0);
    setPowerLevel(2);
  };

  const handleRecord = () => {
    setRecords((prev) => [
      {
        id: Date.now(),
        time: `${timeMin.toFixed(1)} phút`,
        temp: `${state.tempC.toFixed(1)} °C`,
        phase: state.phase,
        process: state.process,
      },
      ...prev,
    ]);
  };

  return (
    <SimulationShell
      title={experiment.title}
      subtitle="Phòng thí nghiệm nhiệt 3D: xoay 360° quan sát quá trình đun nóng nước đá, ngưng tụ trên kính lạnh và mô hình hạt phân tử 3 chiều."
      badge="KHTN 6 • Chuyển thể 3D"
      isRunning={isRunning}
      onToggleRun={() => setIsRunning((r) => !r)}
      onRecord={handleRecord}
      onReset={handleReset}
      safetyNote={experiment.safetyNote}
      controls={
        <>
          <ParamSlider
            label="Thời điểm đun nóng"
            symbol="τ"
            value={Number(timeMin.toFixed(1))}
            min={0}
            max={22}
            step={0.5}
            unit="phút"
            onChange={(val) => {
              setIsRunning(false);
              setTimeMin(val);
            }}
            hint="Kéo thanh trượt hoặc nhấn «Chạy mô phỏng» để theo dõi từ -15 °C tới lúc sôi 100 °C."
          />

          <ParamSlider
            label="Công suất ngọn lửa đèn cồn"
            symbol="P"
            value={powerLevel}
            min={1}
            max={3}
            step={1}
            unit="mức"
            onChange={setPowerLevel}
          />

          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-background px-3 py-2 text-xs font-medium text-text-secondary">
            <input
              type="checkbox"
              checked={showColdGlass}
              onChange={(e) => setShowColdGlass(e.target.checked)}
              className="accent-primary"
            />
            Đặt tấm kính lạnh phía trên để quan sát ngưng tụ 3D
          </label>
        </>
      }
      metrics={
        <MetricGrid columns={3}>
          <MetricCard
            label="Nhiệt độ hiện tại"
            symbol="t"
            value={state.tempC.toFixed(1)}
            unit="°C"
            subtext={`= ${(state.tempC + 273.15).toFixed(1)} K`}
            tone={state.boiling ? "rose" : "primary"}
          />
          <MetricCard
            label="Trạng thái tồn tại"
            value={state.phase}
            tone="sky"
          />
          <MetricCard
            label="Quá trình đang diễn ra"
            value={
              timeMin > 3 && timeMin <= 8
                ? "Nóng chảy (0 °C)"
                : timeMin > 16
                  ? "Đang sôi (100 °C)"
                  : "Thay đổi nhiệt độ"
            }
            subtext={state.process}
            tone={
              (timeMin > 3 && timeMin <= 8) || timeMin > 16
                ? "orange"
                : "violet"
            }
          />
        </MetricGrid>
      }
      bottomPanel={
        <div className="space-y-4">
          <div className="rounded-2xl border border-border/80 bg-surface p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wide text-text-primary sm:text-sm">
                Đồ thị nhiệt độ theo thời gian đun ở áp suất 1 atm
              </h3>
              <span className="text-[11px] font-medium text-text-muted">
                Hai đoạn nằm ngang đặc trưng: 0 °C (nóng chảy) &amp; 100 °C (sôi)
              </span>
            </div>

            <div className="h-52 w-full">
              {mounted ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={chartData}
                    margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="time"
                      tick={{ fontSize: 11 }}
                      unit=" ph"
                    />
                    <YAxis
                      domain={[-20, 110]}
                      tick={{ fontSize: 11 }}
                      unit="°C"
                    />
                    <Tooltip
                      formatter={(val) => [`${val} °C`, "Nhiệt độ"]}
                      labelFormatter={(lbl) => `Thời điểm: ${lbl} phút`}
                    />
                    <ReferenceLine
                      y={0}
                      stroke="#0284c7"
                      strokeDasharray="4 4"
                    />
                    <ReferenceLine
                      y={100}
                      stroke="#e11d48"
                      strokeDasharray="4 4"
                    />
                    <Line
                      type="monotone"
                      dataKey="temp"
                      stroke="#16a34a"
                      strokeWidth={2.6}
                      dot={false}
                    />
                    <ReferenceDot
                      x={Math.round(timeMin)}
                      y={state.tempC}
                      r={6}
                      fill="#f97316"
                      stroke="#ffffff"
                      strokeWidth={2}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : null}
            </div>
          </div>

          <MeasurementTable
            columns={[
              { key: "time", label: "Thời điểm" },
              { key: "temp", label: "Nhiệt độ", align: "right" },
              { key: "phase", label: "Thể của nước" },
              { key: "process", label: "Nhận xét quá trình" },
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
      <ThreeStage
        sceneKey="chuyen-the-3d"
        height={350}
        cameraPosition={[0.25, 2.05, 4.45]}
        cameraTarget={[0.15, 1.15, 0]}
        onSetup={setupThreeScene}
      />
    </SimulationShell>
  );
}
