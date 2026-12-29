"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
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
  SafetyBanner,
  SimulationShell,
  ThreeStage,
  createLabelSprite,
  updateLabelSprite,
  useClientMounted,
} from "@/components/simulations/common";

const SURFACES = [
  {
    id: "glass",
    name: "Mặt kính nhẵn",
    muStatic: 0.2,
    muKinetic: 0.14,
    color: "#bae6fd",
    roughness: 0.12,
  },
  {
    id: "wood",
    name: "Mặt gỗ khô",
    muStatic: 0.42,
    muKinetic: 0.3,
    color: "#deb887",
    roughness: 0.65,
  },
  {
    id: "sandpaper",
    name: "Giấy nhám thô",
    muStatic: 0.72,
    muKinetic: 0.56,
    color: "#475569",
    roughness: 0.95,
  },
];

function createSurfaceTexture(THREE, surfaceId) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");

  if (surfaceId === "glass") {
    const grad = ctx.createLinearGradient(0, 0, 256, 128);
    grad.addColorStop(0, "#e0f2fe");
    grad.addColorStop(0.5, "#bae6fd");
    grad.addColorStop(1, "#7dd3fc");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = "rgba(255,255,255,0.65)";
    ctx.lineWidth = 4;
    for (let i = -60; i < 280; i += 48) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 50, 128);
      ctx.stroke();
    }
  } else if (surfaceId === "wood") {
    ctx.fillStyle = "#d6a36c";
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = "rgba(120, 53, 15, 0.25)";
    ctx.lineWidth = 2;
    for (let y = 6; y < 128; y += 10) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(85, y + 4, 170, y - 4, 256, y + 2);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = "#475569";
    ctx.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 1600; i += 1) {
      const x = (i * 73) % 256;
      const y = (i * 41) % 128;
      ctx.fillStyle = i % 2 === 0 ? "#1e293b" : "#94a3b8";
      ctx.fillRect(x, y, 2, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

function createRulerTexture(THREE) {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 640;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#fef9c3";
  ctx.fillRect(0, 0, 160, 640);
  ctx.strokeStyle = "#ca8a04";
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 154, 634);

  // 0..32 cm từ trên xuống
  for (let cm = 0; cm <= 32; cm += 1) {
    const y = 24 + (cm / 32) * 592;
    const isMajor = cm % 5 === 0;
    ctx.strokeStyle = "#713f12";
    ctx.lineWidth = isMajor ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(isMajor ? 52 : 28, y);
    ctx.stroke();

    if (isMajor) {
      ctx.fillStyle = "#713f12";
      ctx.font = "bold 26px system-ui, sans-serif";
      ctx.textBaseline = "middle";
      ctx.fillText(`${cm}`, 62, y);
    }
  }

  ctx.fillStyle = "#854d0e";
  ctx.font = "bold 22px system-ui, sans-serif";
  ctx.fillText("cm", 110, 32);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildHelixGeometry(THREE, lengthWorld, radius = 0.16, turns = 9.5) {
  class HelixCurve extends THREE.Curve {
    getPoint(t) {
      if (t < 0.05) {
        const u = t / 0.05;
        return new THREE.Vector3(0, -u * 0.06, 0);
      }
      if (t > 0.95) {
        const u = (t - 0.95) / 0.05;
        return new THREE.Vector3(
          0,
          -0.06 - (lengthWorld - 0.12) - u * 0.06,
          0
        );
      }
      const ct = (t - 0.05) / 0.9;
      const angle = ct * turns * Math.PI * 2;
      const taper = Math.min(1, ct * 14, (1 - ct) * 14);
      const r = radius * taper;
      const y = -0.06 - ct * Math.max(0.15, lengthWorld - 0.12);
      return new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);
    }
  }
  return new THREE.TubeGeometry(new HelixCurve(), 180, 0.022, 10, false);
}

export default function Khtn6LucNangLuongSim({ experiment }) {
  const mounted = useClientMounted();
  const [activityId, setActivityId] = useState("luc-dan-hoi");
  const [records, setRecords] = useState([]);

  // Tab 1: Lò xo (l0 = 10.0 cm; 50 g -> dãn 2.0 cm; giới hạn đàn hồi: 250 g)
  const [hangingMassG, setHangingMassG] = useState(100);
  const [permanentlyDamaged, setPermanentlyDamaged] = useState(false);

  // Tab 2: Lực ma sát
  const [surfaceId, setSurfaceId] = useState("wood");
  const [blockMassG, setBlockMassG] = useState(400);
  const [pullForceN, setPullForceN] = useState(1.0);

  // Tab 3: Chuyển hóa năng lượng 3D
  const [releaseHeightCm, setReleaseHeightCm] = useState(60);
  const [energySurfaceId, setEnergySurfaceId] = useState("wood");
  const [simRunning, setSimRunning] = useState(false);
  const [energySnapshot, setEnergySnapshot] = useState({
    wt: 1.2,
    wd: 0,
    q: 0,
    total: 1.2,
    posRatio: 0,
  });

  const l0Cm = permanentlyDamaged ? 13.5 : 10.0;
  const weightN = Number(((hangingMassG / 1000) * 10).toFixed(2));
  const deltaLCm = permanentlyDamaged
    ? Number((hangingMassG * 0.055).toFixed(1))
    : Number((hangingMassG * 0.04).toFixed(1));
  const currentLCm = Number((l0Cm + deltaLCm).toFixed(1));

  const surface = SURFACES.find((s) => s.id === surfaceId) || SURFACES[1];
  const normalForceN = (blockMassG / 1000) * 10;
  const maxStaticFrictionN = Number((surface.muStatic * normalForceN).toFixed(2));
  const kineticFrictionN = Number((surface.muKinetic * normalForceN).toFixed(2));
  const isSliding = pullForceN > maxStaticFrictionN;
  const actualFrictionN = isSliding
    ? kineticFrictionN
    : Number(pullForceN.toFixed(2));

  const energySurface =
    SURFACES.find((s) => s.id === energySurfaceId) || SURFACES[1];

  // Đồng bộ state mới nhất vào ref trước khi ThreeStage.useEffect chạy
  const liveSnapshot = {
    activityId,
    hangingMassG,
    permanentlyDamaged,
    l0Cm,
    currentLCm,
    weightN,
    surface,
    blockMassG,
    pullForceN,
    isSliding,
    actualFrictionN,
    releaseHeightCm,
    energySurface,
    simRunning,
  };
  const liveRef = useRef(liveSnapshot);
  const rampRunIdRef = useRef(0);

  useLayoutEffect(() => {
    liveRef.current = liveSnapshot;
  });

  const resetEnergyForHeight = (heightCm) => {
    const totalJ = Number((0.2 * 10 * (heightCm / 100)).toFixed(2));
    rampRunIdRef.current += 1;
    setEnergySnapshot({
      wt: totalJ,
      wd: 0,
      q: 0,
      total: totalJ,
      posRatio: 0,
    });
  };

  const handleMassChange = (nextMass) => {
    setHangingMassG(nextMass);
    if (nextMass > 250) {
      setPermanentlyDamaged(true);
    }
  };

  const handleReset = () => {
    setHangingMassG(100);
    setPermanentlyDamaged(false);
    setPullForceN(1.0);
    setBlockMassG(400);
    setSimRunning(false);
    resetEnergyForHeight(releaseHeightCm);
  };

  const handleRecord = () => {
    if (activityId === "luc-dan-hoi") {
      setRecords((prev) => [
        {
          id: Date.now(),
          activity: "Lực đàn hồi (3D)",
          input: `m = ${hangingMassG} g (P = ${weightN} N)`,
          output: `Δl = ${deltaLCm} cm (l = ${currentLCm} cm)`,
          conclusion: permanentlyDamaged
            ? "Quá giới hạn đàn hồi (hỏng lò xo)"
            : "Độ dãn tỉ lệ thuận với P",
        },
        ...prev,
      ]);
    } else if (activityId === "luc-ma-sat") {
      setRecords((prev) => [
        {
          id: Date.now(),
          activity: `Ma sát 3D (${surface.name})`,
          input: `m = ${blockMassG} g, F_kéo = ${pullForceN.toFixed(2)} N`,
          output: `F_ms = ${actualFrictionN.toFixed(2)} N`,
          conclusion: isSliding
            ? "Đang trượt (Ma sát trượt)"
            : "Đứng yên (Ma sát nghỉ)",
        },
        ...prev,
      ]);
    } else {
      setRecords((prev) => [
        {
          id: Date.now(),
          activity: `Năng lượng 3D (${energySurface.name})`,
          input: `h₀ = ${releaseHeightCm} cm`,
          output: `W_t=${energySnapshot.wt} J, W_đ=${energySnapshot.wd} J, Q=${energySnapshot.q} J`,
          conclusion: `Tổng bảo toàn = ${energySnapshot.total} J`,
        },
        ...prev,
      ]);
    }
  };

  // Dựng bối cảnh 3D theo từng tab thí nghiệm
  const setupThreeScene = useCallback(({ THREE, scene, sceneKey }) => {
    const mode = sceneKey || liveRef.current.activityId || "luc-dan-hoi";

    // ===== SCENE 1: LÒ XO 3D & QUẢ NẶNG =====
    if (mode === "luc-dan-hoi") {
      const metalMat = new THREE.MeshStandardMaterial({
        color: "#475569",
        metalness: 0.75,
        roughness: 0.28,
      });
      const chromeMat = new THREE.MeshStandardMaterial({
        color: "#cbd5e1",
        metalness: 0.85,
        roughness: 0.18,
      });

      // Chân đế giá thí nghiệm
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(1.7, 0.12, 1.1),
        metalMat
      );
      base.position.set(-0.25, 0.06, 0);
      base.castShadow = true;
      base.receiveShadow = true;
      scene.add(base);

      // Trụ đứng inox (cao 3.1m quy đổi tỉ lệ phòng lab)
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.048, 0.048, 3.05, 24),
        chromeMat
      );
      pillar.position.set(-0.85, 1.58, 0);
      pillar.castShadow = true;
      scene.add(pillar);

      // Khớp nối + thanh ngang treo lò xo tại độ cao topY = 2.92
      const topY = 2.92;
      const clamp = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.18, 0.18),
        metalMat
      );
      clamp.position.set(-0.85, topY, 0);
      scene.add(clamp);

      const topBar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.036, 1.35, 20),
        chromeMat
      );
      topBar.rotation.z = Math.PI / 2;
      topBar.position.set(-0.25, topY, 0);
      topBar.castShadow = true;
      scene.add(topBar);

      // Thước đo 3D đặt song song bên phải lò xo (1 cm = 0.075 đơn vị 3D, vạch 0 tại topY)
      const cmScale = 0.075;
      const rulerH = 32 * cmScale + 0.18;
      const rulerTex = createRulerTexture(THREE);
      const rulerMat = [
        new THREE.MeshStandardMaterial({ color: "#fde047", roughness: 0.6 }),
        new THREE.MeshStandardMaterial({ color: "#fde047", roughness: 0.6 }),
        new THREE.MeshStandardMaterial({ color: "#fde047", roughness: 0.6 }),
        new THREE.MeshStandardMaterial({ color: "#fde047", roughness: 0.6 }),
        new THREE.MeshStandardMaterial({ map: rulerTex, roughness: 0.45 }),
        new THREE.MeshStandardMaterial({ color: "#fef08a", roughness: 0.6 }),
      ];
      const ruler = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, rulerH, 0.05),
        rulerMat
      );
      ruler.position.set(0.62, topY - rulerH / 2 + 0.09, 0);
      ruler.castShadow = true;
      scene.add(ruler);

      // Thanh chỉ thị laser mốc chiều dài tự nhiên l0
      const l0Line = new THREE.Mesh(
        new THREE.CylinderGeometry(0.01, 0.01, 0.66, 12),
        new THREE.MeshBasicMaterial({ color: "#0284c7" })
      );
      l0Line.rotation.z = Math.PI / 2;
      scene.add(l0Line);

      const l0Sprite = createLabelSprite("l₀ = 10.0 cm", {
        bg: "rgba(3, 105, 161, 0.9)",
        scale: 0.34,
      });
      scene.add(l0Sprite);

      // Thanh chỉ thị laser mốc chiều dài hiện tại l
      const curLineMat = new THREE.MeshBasicMaterial({ color: "#16a34a" });
      const curLine = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.012, 0.66, 12),
        curLineMat
      );
      curLine.rotation.z = Math.PI / 2;
      scene.add(curLine);

      // Lò xo xoắn ốc 3D thật
      const springMat = new THREE.MeshStandardMaterial({
        color: "#334155",
        metalness: 0.85,
        roughness: 0.22,
      });
      const springMesh = new THREE.Mesh(
        buildHelixGeometry(THREE, 10 * cmScale),
        springMat
      );
      springMesh.position.set(0, topY, 0);
      springMesh.castShadow = true;
      scene.add(springMesh);

      // Quả nặng kim loại 3D treo dưới móc lò xo
      const weightGroup = new THREE.Group();
      const hook = new THREE.Mesh(
        new THREE.TorusGeometry(0.055, 0.014, 12, 24),
        chromeMat
      );
      hook.position.y = -0.04;
      weightGroup.add(hook);

      const weightMat = new THREE.MeshStandardMaterial({
        color: "#ea580c",
        metalness: 0.55,
        roughness: 0.32,
      });
      const weightCylinder = new THREE.Mesh(
        new THREE.CylinderGeometry(0.21, 0.23, 0.36, 32),
        weightMat
      );
      weightCylinder.position.y = -0.26;
      weightCylinder.castShadow = true;
      weightGroup.add(weightCylinder);

      const massSprite = createLabelSprite("100 g (1.00 N)", {
        bg: "rgba(194, 65, 12, 0.92)",
        scale: 0.34,
      });
      massSprite.position.set(-0.54, -0.26, 0.15);
      weightGroup.add(massSprite);
      scene.add(weightGroup);

      let lastBuiltLen = -1;
      let springVel = 0;
      let animatedLCm = liveRef.current.currentLCm;

      return {
        update(dt) {
          const {
            hangingMassG: mG,
            permanentlyDamaged: damaged,
            l0Cm: naturalCm,
            currentLCm: targetLCm,
            weightN: pN,
          } = liveRef.current;

          // Hiệu ứng dao động tắt dần tự nhiên khi thay đổi quả nặng
          const stiffness = 95;
          const damping = 11;
          const force = (targetLCm - animatedLCm) * stiffness;
          springVel = (springVel + force * dt) * Math.exp(-damping * dt);
          animatedLCm += springVel * dt;
          if (
            Math.abs(targetLCm - animatedLCm) < 0.02 &&
            Math.abs(springVel) < 0.02
          ) {
            animatedLCm = targetLCm;
          }

          const worldLen = Math.max(0.25, animatedLCm * cmScale);
          if (Math.abs(worldLen - lastBuiltLen) > 0.0025) {
            springMesh.geometry.dispose();
            springMesh.geometry = buildHelixGeometry(THREE, worldLen);
            lastBuiltLen = worldLen;
          }

          springMat.color.set(damaged ? "#e11d48" : "#334155");
          curLineMat.color.set(damaged ? "#e11d48" : "#16a34a");

          const l0Y = topY - naturalCm * cmScale;
          l0Line.position.set(0.28, l0Y, 0);
          l0Sprite.position.set(-0.52, l0Y, 0.1);
          updateLabelSprite(l0Sprite, `l₀ = ${naturalCm.toFixed(1)} cm`, {
            bg: damaged
              ? "rgba(190, 18, 60, 0.92)"
              : "rgba(3, 105, 161, 0.9)",
          });

          const endY = topY - worldLen;
          curLine.position.set(0.28, endY, 0);

          weightGroup.visible = mG > 0;
          weightGroup.position.set(0, endY, 0);
          const s = 0.8 + (mG / 350) * 0.45;
          weightCylinder.scale.set(s, s, s);
          weightCylinder.position.y = -0.08 - 0.18 * s;
          massSprite.position.y = weightCylinder.position.y;
          updateLabelSprite(massSprite, `${mG} g (${pN.toFixed(2)} N)`);
        },
      };
    }

    // ===== SCENE 2: LỰC MA SÁT NGHỈ & MA SÁT TRƯỢT 3D =====
    if (mode === "luc-ma-sat") {
      let currentSurfId = liveRef.current.surface.id;
      const trackGeo = new THREE.BoxGeometry(5.6, 0.18, 1.5);
      const trackMat = new THREE.MeshStandardMaterial({
        map: createSurfaceTexture(THREE, currentSurfId),
        roughness: liveRef.current.surface.roughness,
        metalness: currentSurfId === "glass" ? 0.15 : 0.02,
      });
      const track = new THREE.Mesh(trackGeo, trackMat);
      track.position.set(0, 0.09, 0);
      track.receiveShadow = true;
      track.castShadow = true;
      scene.add(track);

      // Nhóm khối gỗ + quả gia trọng + lực kế lò xo 3D
      const rigGroup = new THREE.Group();
      const woodTex = createSurfaceTexture(THREE, "wood");
      const blockMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.05, 0.52, 0.68),
        new THREE.MeshStandardMaterial({
          map: woodTex,
          color: "#eab308",
          roughness: 0.58,
        })
      );
      blockMesh.position.y = 0.18 + 0.26;
      blockMesh.castShadow = true;
      rigGroup.add(blockMesh);

      // Các đĩa quả nặng đặt trên lưng khối gỗ (theo 200g / 300g / 400g / 500g / 600g)
      const weightsHolder = new THREE.Group();
      const brassMat = new THREE.MeshStandardMaterial({
        color: "#d97706",
        metalness: 0.72,
        roughness: 0.25,
      });
      for (let i = 0; i < 4; i += 1) {
        const disc = new THREE.Mesh(
          new THREE.CylinderGeometry(0.24, 0.24, 0.08, 24),
          brassMat
        );
        disc.position.set(0, 0.74 + i * 0.085, 0);
        disc.castShadow = true;
        weightsHolder.add(disc);
      }
      rigGroup.add(weightsHolder);

      // Móc đồng + dây kéo + thân lực kế hình trụ 3D
      const hook = new THREE.Mesh(
        new THREE.TorusGeometry(0.055, 0.015, 10, 20),
        brassMat
      );
      hook.position.set(0.56, 0.44, 0);
      rigGroup.add(hook);

      const cord = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.012, 0.35, 10),
        new THREE.MeshStandardMaterial({ color: "#334155" })
      );
      cord.rotation.z = Math.PI / 2;
      cord.position.set(0.75, 0.44, 0);
      rigGroup.add(cord);

      const dynamoBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.085, 0.82, 20),
        new THREE.MeshStandardMaterial({
          color: "#0284c7",
          metalness: 0.35,
          roughness: 0.3,
        })
      );
      dynamoBody.rotation.z = Math.PI / 2;
      dynamoBody.position.set(1.34, 0.44, 0);
      dynamoBody.castShadow = true;
      rigGroup.add(dynamoBody);

      // Mũi tên 3D lực kéo (xanh lá) & lực ma sát (đỏ hồng)
      const pullArrow = new THREE.ArrowHelper(
        new THREE.Vector3(1, 0, 0),
        new THREE.Vector3(0.55, 0.62, 0.38),
        1,
        0x16a34a,
        0.22,
        0.13
      );
      rigGroup.add(pullArrow);

      const pullSprite = createLabelSprite("F_kéo = 1.00 N →", {
        bg: "rgba(21, 128, 61, 0.92)",
        scale: 0.34,
      });
      rigGroup.add(pullSprite);

      const fricArrow = new THREE.ArrowHelper(
        new THREE.Vector3(-1, 0, 0),
        new THREE.Vector3(-0.52, 0.23, 0.38),
        1,
        0xe11d48,
        0.22,
        0.13
      );
      rigGroup.add(fricArrow);

      const fricSprite = createLabelSprite("← F_ms = 1.00 N", {
        bg: "rgba(190, 18, 60, 0.92)",
        scale: 0.34,
      });
      rigGroup.add(fricSprite);

      scene.add(rigGroup);

      let slideOffset = -0.6;

      return {
        update(dt, elapsed) {
          const {
            surface: surf,
            blockMassG: mG,
            pullForceN: fPull,
            isSliding: sliding,
            actualFrictionN: fMs,
          } = liveRef.current;

          if (surf.id !== currentSurfId) {
            currentSurfId = surf.id;
            if (trackMat.map) trackMat.map.dispose();
            trackMat.map = createSurfaceTexture(THREE, currentSurfId);
            trackMat.roughness = surf.roughness;
            trackMat.metalness = currentSurfId === "glass" ? 0.15 : 0.02;
            trackMat.needsUpdate = true;
          }

          // Hiển thị số đĩa gia trọng theo khối lượng 200..600 g
          const extraDiscs = Math.max(0, Math.round((mG - 200) / 100));
          weightsHolder.children.forEach((disc, idx) => {
            disc.visible = idx < extraDiscs;
          });

          // Chuyển động trượt thực tế khi F_kéo > F_msn_max
          if (sliding) {
            const speed = Math.min(1.6, 0.45 + (fPull - fMs) * 0.45);
            slideOffset += speed * dt;
            if (slideOffset > 1.15) slideOffset = -1.35;
            const jitter =
              surf.id === "sandpaper" ? Math.sin(elapsed * 55) * 0.008 : 0;
            rigGroup.position.set(slideOffset, jitter, 0);
          } else {
            slideOffset += (-0.55 - slideOffset) * Math.min(1, dt * 6);
            rigGroup.position.set(slideOffset, 0, 0);
          }

          pullArrow.visible = fPull > 0.01;
          pullSprite.visible = fPull > 0.01;
          if (fPull > 0.01) {
            const len = Math.max(0.32, fPull * 0.36);
            pullArrow.setLength(len, 0.2, 0.12);
            pullSprite.position.set(0.55 + len * 0.55, 0.92, 0.38);
            updateLabelSprite(pullSprite, `F_kéo = ${fPull.toFixed(2)} N →`);
          }

          fricArrow.visible = fMs > 0.01;
          fricSprite.visible = fMs > 0.01;
          if (fMs > 0.01) {
            const len = Math.max(0.32, fMs * 0.36);
            fricArrow.setLength(len, 0.2, 0.12);
            fricSprite.position.set(-0.52 - len * 0.55, 0.55, 0.38);
            updateLabelSprite(
              fricSprite,
              sliding
                ? `← F_mst = ${fMs.toFixed(2)} N`
                : `← F_msn = ${fMs.toFixed(2)} N`
            );
          }
        },
      };
    }

    // ===== SCENE 3: MÁNG NGHIÊNG & CHUYỂN HÓA NĂNG LƯỢNG 3D =====
    let currentEnergySurfId = liveRef.current.energySurface.id;
    let builtHeightCm = -1;

    const rampGroup = new THREE.Group();
    scene.add(rampGroup);

    const floorMat = new THREE.MeshStandardMaterial({
      map: createSurfaceTexture(THREE, currentEnergySurfId),
      roughness: liveRef.current.energySurface.roughness,
    });
    const floorTrack = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.14, 1.15),
      floorMat
    );
    floorTrack.position.set(0.95, 0.07, 0);
    floorTrack.receiveShadow = true;
    scene.add(floorTrack);

    // Vật trượt 3D có hiệu ứng nóng đỏ dần khi nhiệt năng ma sát Q tăng
    const sliderMat = new THREE.MeshStandardMaterial({
      color: "#f97316",
      metalness: 0.35,
      roughness: 0.35,
      emissive: "#ea580c",
      emissiveIntensity: 0,
    });
    const sliderBlock = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.24, 0.44),
      sliderMat
    );
    sliderBlock.castShadow = true;
    scene.add(sliderBlock);

    const stateSprite = createLabelSprite("W_t cực đại", {
      bg: "rgba(3, 105, 161, 0.9)",
      scale: 0.32,
    });
    scene.add(stateSprite);

    const rampStartX = -2.6;
    const rampJointX = -0.8;
    const trackTopY = 0.14;

    const rebuildRampMesh = (hCm) => {
      while (rampGroup.children.length > 0) {
        const ch = rampGroup.children[0];
        if (ch.geometry) ch.geometry.dispose();
        if (ch.material) ch.material.dispose();
        rampGroup.remove(ch);
      }
      const hWorld = (hCm / 100) * 2.15;
      const shape = new THREE.Shape();
      shape.moveTo(rampStartX, trackTopY);
      shape.lineTo(rampJointX, trackTopY);
      shape.lineTo(rampStartX, trackTopY + hWorld);
      shape.closePath();

      const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
        depth: 1.05,
        bevelEnabled: false,
      });
      extrudeGeo.translate(0, 0, -0.525);
      const wedge = new THREE.Mesh(
        extrudeGeo,
        new THREE.MeshStandardMaterial({
          color: "#bae6fd",
          roughness: 0.25,
          metalness: 0.1,
        })
      );
      wedge.castShadow = true;
      wedge.receiveShadow = true;
      rampGroup.add(wedge);
    };

    // Động lực học vật lý chính xác trên quỹ đạo máng -> mặt ngang
    let sDist = 0; // Quãng đường tính từ đỉnh máng
    let speed = 0;
    let lastRunId = rampRunIdRef.current;
    let wasRunning = false;

    return {
      update(dt) {
        const {
          releaseHeightCm: hCm,
          energySurface: eSurf,
          simRunning: running,
        } = liveRef.current;

        if (hCm !== builtHeightCm) {
          builtHeightCm = hCm;
          rebuildRampMesh(hCm);
        }

        if (eSurf.id !== currentEnergySurfId) {
          currentEnergySurfId = eSurf.id;
          if (floorMat.map) floorMat.map.dispose();
          floorMat.map = createSurfaceTexture(THREE, currentEnergySurfId);
          floorMat.roughness = eSurf.roughness;
          floorMat.needsUpdate = true;
        }

        const hWorld = (hCm / 100) * 2.15;
        const rampBase = rampJointX - rampStartX;
        const rampLen = Math.hypot(rampBase, hWorld);
        const slopeAngle = Math.atan2(hWorld, rampBase);
        const mKg = 0.2;
        const gReal = 10;
        const totalJ = Number((mKg * gReal * (hCm / 100)).toFixed(2));

        if (rampRunIdRef.current !== lastRunId) {
          lastRunId = rampRunIdRef.current;
          sDist = 0;
          speed = 0;
        }

        if (running && !wasRunning && sDist > rampLen + 0.1 && speed === 0) {
          // Tự động đưa vật về đỉnh máng nếu bấm chạy lại sau khi đã dừng
          sDist = 0;
          speed = 0;
        }
        wasRunning = running;

        const gVisual = 4.6;
        if (running) {
          if (sDist < rampLen) {
            const acc =
              gVisual *
              (Math.sin(slopeAngle) - 0.03 * Math.cos(slopeAngle));
            speed += acc * dt;
            sDist += speed * dt;
          } else {
            const decel = gVisual * eSurf.muKinetic * 1.15;
            speed = Math.max(0, speed - decel * dt);
            sDist += speed * dt;
            if (sDist > rampLen + 3.45) {
              sDist = rampLen + 3.45;
              speed = 0;
            }
          }
        }

        // Tọa độ 3D của khối vật trên máng hoặc mặt ngang
        let bx;
        let by;
        let rotZ;
        let heightRatio;

        if (sDist < rampLen) {
          const frac = Math.max(0.08, sDist / rampLen);
          bx = rampStartX + frac * rampBase;
          by = trackTopY + (1 - frac) * hWorld;
          rotZ = -slopeAngle;
          heightRatio = (1 - frac) / (1 - 0.08);
        } else {
          const flatX = sDist - rampLen;
          bx = rampJointX + flatX;
          by = trackTopY;
          rotZ = 0;
          heightRatio = 0;
        }

        heightRatio = Math.max(0, Math.min(1, heightRatio));
        const normalX = -Math.sin(rotZ);
        const normalY = Math.cos(rotZ);
        sliderBlock.position.set(
          bx + normalX * 0.12,
          by + normalY * 0.12,
          0
        );
        sliderBlock.rotation.z = rotZ;

        // Tính năng lượng bảo toàn W_t + W_d + Q = W_tổng
        const maxRampSpeed = Math.sqrt(
          2 *
            gVisual *
            (rampLen * 0.92) *
            (Math.sin(slopeAngle) - 0.03 * Math.cos(slopeAngle))
        );
        const wt = Number((totalJ * heightRatio).toFixed(2));
        const remaining = Math.max(0, totalJ - wt);
        const wdRatio =
          maxRampSpeed > 0 ? Math.min(1, Math.pow(speed / maxRampSpeed, 2)) : 0;
        const wd = running
          ? Number(Math.min(remaining, totalJ * wdRatio).toFixed(2))
          : sDist === 0
            ? 0
            : Number(Math.min(remaining, totalJ * wdRatio).toFixed(2));
        const q = Number(Math.max(0, totalJ - wt - wd).toFixed(2));

        const heatRatio = totalJ > 0 ? q / totalJ : 0;
        sliderMat.color.set(heatRatio > 0.45 ? "#ef4444" : "#f97316");
        sliderMat.emissiveIntensity = heatRatio * 0.55;

        stateSprite.position.set(
          sliderBlock.position.x,
          sliderBlock.position.y + 0.36,
          0
        );
        updateLabelSprite(
          stateSprite,
          sDist === 0
            ? `W_t = ${wt.toFixed(2)} J`
            : speed > 0.02
              ? `W_đ=${wd.toFixed(2)}J | Q=${q.toFixed(2)}J`
              : `Đã dừng • Nhiệt Q = ${q.toFixed(2)} J`,
          {
            bg:
              heatRatio > 0.5
                ? "rgba(194, 65, 12, 0.92)"
                : "rgba(3, 105, 161, 0.9)",
          }
        );

        if (running) {
          setEnergySnapshot({
            wt,
            wd,
            q,
            total: totalJ,
            posRatio: Math.min(1, sDist / (rampLen + 3.2)),
          });
          if (sDist >= rampLen && speed === 0) {
            setSimRunning(false);
          }
        }
      },
    };
  }, []);

  const energyChartData = [
    { name: "Thế năng", val: energySnapshot.wt, color: "#0284c7" },
    { name: "Động năng", val: energySnapshot.wd, color: "#16a34a" },
    { name: "Nhiệt năng Q", val: energySnapshot.q, color: "#f97316" },
    { name: "Tổng W", val: energySnapshot.total, color: "#7c3aed" },
  ];

  const cameraPreset =
    activityId === "luc-dan-hoi"
      ? { pos: [0.2, 1.85, 3.85], target: [0.05, 1.55, 0] }
      : activityId === "luc-ma-sat"
        ? { pos: [0.4, 1.65, 3.6], target: [0.1, 0.45, 0] }
        : { pos: [0.1, 1.8, 4.35], target: [-0.2, 0.55, 0] };

  return (
    <SimulationShell
      title={experiment.title}
      subtitle="Phòng thí nghiệm 3D tương tác: xoay góc nhìn 360° khảo sát biến dạng lò xo, lực ma sát và chuyển hóa cơ năng."
      badge="KHTN 6 • Vật lý 3D"
      activities={experiment.activities}
      activeActivityId={activityId}
      onActivityChange={(id) => {
        setSimRunning(false);
        setActivityId(id);
      }}
      isRunning={activityId === "chuyen-hoa-nang-luong" ? simRunning : undefined}
      onToggleRun={
        activityId === "chuyen-hoa-nang-luong"
          ? () => setSimRunning((v) => !v)
          : undefined
      }
      onRecord={handleRecord}
      onReset={handleReset}
      safetyNote={experiment.safetyNote}
      controls={
        activityId === "luc-dan-hoi" ? (
          <>
            <ParamSlider
              label="Khối lượng quả nặng treo"
              symbol="m"
              value={hangingMassG}
              min={0}
              max={350}
              step={50}
              unit="g"
              onChange={handleMassChange}
              hint="Giới hạn đàn hồi của lò xo này là 250 g (≈ 2,5 N)."
            />
            {permanentlyDamaged && (
              <button
                type="button"
                onClick={() => {
                  setPermanentlyDamaged(false);
                  setHangingMassG(100);
                }}
                className="w-full cursor-pointer rounded-xl bg-rose-600 py-2 text-xs font-semibold text-white hover:bg-rose-700"
              >
                Thay lò xo mới nguyên vẹn (l₀ = 10,0 cm)
              </button>
            )}
          </>
        ) : activityId === "luc-ma-sat" ? (
          <>
            <div>
              <label className="block text-xs font-bold text-text-primary">
                Chất liệu bề mặt tiếp xúc 3D
              </label>
              <select
                value={surfaceId}
                onChange={(e) => setSurfaceId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-xs font-medium text-text-primary outline-none focus:border-primary"
              >
                {SURFACES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <ParamSlider
              label="Khối lượng khối gỗ (+ gia trọng)"
              symbol="m"
              value={blockMassG}
              min={200}
              max={600}
              step={100}
              unit="g"
              onChange={setBlockMassG}
            />

            <ParamSlider
              label="Lực kéo ngang của lực kế"
              symbol="F_kéo"
              value={pullForceN}
              min={0}
              max={5}
              step={0.1}
              unit="N"
              onChange={setPullForceN}
            />
          </>
        ) : (
          <>
            <ParamSlider
              label="Độ cao thả vật trên máng 3D"
              symbol="h₀"
              value={releaseHeightCm}
              min={30}
              max={85}
              step={5}
              unit="cm"
              disabled={simRunning}
              onChange={(nextH) => {
                setReleaseHeightCm(nextH);
                resetEnergyForHeight(nextH);
              }}
            />

            <div>
              <label className="block text-xs font-bold text-text-primary">
                Bề mặt đoạn đường ngang
              </label>
              <select
                value={energySurfaceId}
                disabled={simRunning}
                onChange={(e) => {
                  setEnergySurfaceId(e.target.value);
                  resetEnergyForHeight(releaseHeightCm);
                }}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-xs font-medium text-text-primary outline-none focus:border-primary"
              >
                {SURFACES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </>
        )
      }
      metrics={
        activityId === "luc-dan-hoi" ? (
          <MetricGrid columns={3}>
            <MetricCard
              label="Chiều dài tự nhiên"
              symbol="l₀"
              value={l0Cm.toFixed(1)}
              unit="cm"
              tone={permanentlyDamaged ? "rose" : "sky"}
            />
            <MetricCard
              label="Trọng lượng vật treo"
              symbol="P"
              value={weightN.toFixed(2)}
              unit="N"
              tone="orange"
            />
            <MetricCard
              label="Độ biến dạng (độ dãn)"
              symbol="Δl"
              value={deltaLCm.toFixed(1)}
              unit="cm"
              subtext={`Chiều dài l = ${currentLCm.toFixed(1)} cm`}
              tone={permanentlyDamaged ? "rose" : "primary"}
            />
          </MetricGrid>
        ) : activityId === "luc-ma-sat" ? (
          <MetricGrid columns={3}>
            <MetricCard
              label="Ngưỡng ma sát nghỉ cực đại"
              symbol="F_msn_max"
              value={maxStaticFrictionN.toFixed(2)}
              unit="N"
              tone="sky"
            />
            <MetricCard
              label="Lực ma sát hiện tại"
              symbol="F_ms"
              value={actualFrictionN.toFixed(2)}
              unit="N"
              tone="orange"
            />
            <MetricCard
              label="Trạng thái khối gỗ"
              value={isSliding ? "Đang trượt" : "Đứng yên"}
              subtext={
                isSliding
                  ? "Xuất hiện ma sát trượt"
                  : "Ma sát nghỉ cân bằng F_kéo"
              }
              tone={isSliding ? "primary" : "violet"}
            />
          </MetricGrid>
        ) : (
          <MetricGrid columns={4}>
            <MetricCard
              label="Thế năng"
              symbol="W_t"
              value={energySnapshot.wt.toFixed(2)}
              unit="J"
              tone="sky"
            />
            <MetricCard
              label="Động năng"
              symbol="W_đ"
              value={energySnapshot.wd.toFixed(2)}
              unit="J"
              tone="primary"
            />
            <MetricCard
              label="Nhiệt năng (ma sát)"
              symbol="Q"
              value={energySnapshot.q.toFixed(2)}
              unit="J"
              tone="orange"
            />
            <MetricCard
              label="Tổng năng lượng"
              symbol="W"
              value={energySnapshot.total.toFixed(2)}
              unit="J"
              tone="violet"
            />
          </MetricGrid>
        )
      }
      bottomPanel={
        <div className="space-y-4">
          {activityId === "chuyen-hoa-nang-luong" && (
            <div className="rounded-2xl border border-border/80 bg-surface p-4">
              <p className="mb-2 text-xs font-extrabold uppercase tracking-wide text-text-primary">
                Biểu đồ bảo toàn &amp; chuyển hóa năng lượng thời gian thực (J)
              </p>
              <div className="h-44 w-full">
                {mounted ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={energyChartData}
                      margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis
                        domain={[0, Math.max(1.8, energySnapshot.total + 0.2)]}
                        tick={{ fontSize: 11 }}
                      />
                      <Tooltip formatter={(val) => [`${val} J`, "Năng lượng"]} />
                      <Bar dataKey="val" radius={[6, 6, 0, 0]}>
                        {energyChartData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : null}
              </div>
            </div>
          )}

          <MeasurementTable
            columns={[
              { key: "activity", label: "Hoạt động" },
              { key: "input", label: "Thông số đầu vào" },
              { key: "output", label: "Kết quả đo", align: "right" },
              { key: "conclusion", label: "Nhận xét" },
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
        {activityId === "luc-dan-hoi" && permanentlyDamaged && (
          <SafetyBanner
            variant="danger"
            title="Lò xo đã vượt quá giới hạn đàn hồi (> 250 g)!"
            message="Lò xo bị biến dạng dẻo trong không gian 3D, không thể tự khôi phục về chiều dài tự nhiên 10,0 cm khi tháo quả nặng."
          />
        )}

        <ThreeStage
          sceneKey={activityId}
          height={340}
          cameraPosition={cameraPreset.pos}
          cameraTarget={cameraPreset.target}
          onSetup={setupThreeScene}
        />
      </div>
    </SimulationShell>
  );
}
