"use client";

import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  MeasurementTable,
  MetricCard,
  MetricGrid,
  ParamSlider,
  SimulationShell,
  ThreeStage,
  createLabelSprite,
  updateLabelSprite,
} from "../common";

const ACTIVITIES = [
  {
    id: "truc-doi-xung",
    title: "Hoạt động 1: Kiểm tra trục đối xứng bằng phép gấp đôi hình 3D",
    description:
      "Gấp nửa tờ giấy hình phẳng xoay 180° trong không gian 3 chiều qua đường thẳng d để quan sát trực tiếp hai nửa có chồng khít lên nhau hay không.",
  },
  {
    id: "tam-doi-xung",
    title: "Hoạt động 2: Kiểm tra tâm đối xứng bằng phép quay 180° quanh chốt O",
    description:
      "Quay tấm hình phẳng quanh trục thẳng đứng đi qua tâm O một góc đúng 180° trên mặt bàn 3D để đối chiếu với khung hình gốc.",
  },
];

const SQRT3_2 = Math.cos(Math.PI / 6);

function makeRegularPolygon(sides, radius, startDeg = 0) {
  const pts = [];
  for (let i = 0; i < sides; i += 1) {
    const rad = ((startDeg + (i * 360) / sides) * Math.PI) / 180;
    pts.push([
      Number((radius * Math.cos(rad)).toFixed(3)),
      Number((radius * Math.sin(rad)).toFixed(3)),
    ]);
  }
  return pts;
}

// Tọa độ chuẩn hóa trong hệ 3D mặt bàn (bán kính ~ 1.35 đơn vị)
const SHAPES = [
  {
    id: "square",
    name: "Hình vuông",
    vertices: [
      [-1.05, -1.05],
      [1.05, -1.05],
      [1.05, 1.05],
      [-1.05, 1.05],
    ],
    axes: [0, 45, 90, 135],
    infiniteAxes: false,
    axesLabel: "4 trục đối xứng",
    hasCenter: true,
    groupLabel: "Vừa có trục đối xứng, vừa có tâm đối xứng",
    note: "Hình vuông có 4 trục đối xứng (2 đường chéo và 2 đường đi qua trung điểm cặp cạnh đối) và tâm đối xứng O là giao điểm hai đường chéo.",
  },
  {
    id: "rectangle",
    name: "Hình chữ nhật (a ≠ b)",
    vertices: [
      [-1.42, -0.84],
      [1.42, -0.84],
      [1.42, 0.84],
      [-1.42, 0.84],
    ],
    axes: [0, 90],
    infiniteAxes: false,
    axesLabel: "2 trục đối xứng",
    hasCenter: true,
    groupLabel: "Vừa có trục đối xứng, vừa có tâm đối xứng",
    note: "Hình chữ nhật (không phải hình vuông) chỉ có 2 trục đối xứng. Hãy thử đặt đường gấp ở góc 30° hoặc 45° (chéo) rồi gấp 3D để thấy hai nửa lệch nhau rõ rệt!",
  },
  {
    id: "equilateral-triangle",
    name: "Tam giác đều",
    vertices: [
      [0, -1.36],
      [Number((1.36 * SQRT3_2).toFixed(3)), 0.68],
      [Number((-1.36 * SQRT3_2).toFixed(3)), 0.68],
    ],
    axes: [30, 90, 150],
    infiniteAxes: false,
    axesLabel: "3 trục đối xứng",
    hasCenter: false,
    groupLabel: "Có trục đối xứng nhưng KHÔNG có tâm đối xứng",
    note: "Tam giác đều có 3 trục đối xứng, nhưng KHÔNG có tâm đối xứng: khi quay 180° quanh trọng tâm O, đỉnh nhọn quay ngược sang phía đối diện tạo thành hình sao 6 cánh.",
  },
  {
    id: "rhombus",
    name: "Hình thoi (không vuông)",
    vertices: [
      [0, -1.32],
      [0.88, 0],
      [0, 1.32],
      [-0.88, 0],
    ],
    axes: [0, 90],
    infiniteAxes: false,
    axesLabel: "2 trục đối xứng",
    hasCenter: true,
    groupLabel: "Vừa có trục đối xứng, vừa có tâm đối xứng",
    note: "Hình thoi có 2 trục đối xứng chính là hai đường chéo vuông góc, và giao điểm O của hai đường chéo là tâm đối xứng.",
  },
  {
    id: "parallelogram",
    name: "Hình bình hành tổng quát",
    vertices: [
      [-0.98, -0.76],
      [1.42, -0.76],
      [0.98, 0.76],
      [-1.42, 0.76],
    ],
    axes: [],
    infiniteAxes: false,
    axesLabel: "0 trục đối xứng",
    hasCenter: true,
    groupLabel: "Có tâm đối xứng nhưng KHÔNG có trục đối xứng",
    note: "Hình bình hành tổng quát KHÔNG có trục đối xứng nào (gấp 3D theo góc nào cũng bị thò ra ngoài), nhưng quay 180° quanh O lại chồng khít hoàn toàn!",
  },
  {
    id: "isosceles-trapezoid",
    name: "Hình thang cân",
    vertices: [
      [-0.76, -0.84],
      [0.76, -0.84],
      [1.38, 0.84],
      [-1.38, 0.84],
    ],
    axes: [90],
    infiniteAxes: false,
    axesLabel: "1 trục đối xứng",
    hasCenter: false,
    groupLabel: "Có trục đối xứng nhưng KHÔNG có tâm đối xứng",
    note: "Hình thang cân (hai đáy khác nhau) chỉ có đúng 1 trục đối xứng nối trung điểm hai đáy (90°) và không có tâm đối xứng.",
  },
  {
    id: "regular-hexagon",
    name: "Lục giác đều",
    vertices: makeRegularPolygon(6, 1.26, 0),
    axes: [0, 30, 60, 90, 120, 150],
    infiniteAxes: false,
    axesLabel: "6 trục đối xứng",
    hasCenter: true,
    groupLabel: "Vừa có trục đối xứng, vừa có tâm đối xứng",
    note: "Lục giác đều có 6 trục đối xứng (3 đường qua các cặp đỉnh đối diện, 3 đường qua trung điểm các cặp cạnh đối) và tâm đối xứng O.",
  },
  {
    id: "circle",
    name: "Hình tròn",
    vertices: makeRegularPolygon(64, 1.2, 0),
    axes: [],
    infiniteAxes: true,
    axesLabel: "Vô số trục đối xứng",
    hasCenter: true,
    groupLabel: "Vừa có trục đối xứng (vô số), vừa có tâm đối xứng",
    note: "Mọi đường thẳng đi qua tâm O của hình tròn đều là trục đối xứng (vô số trục), và O cũng là tâm đối xứng.",
  },
];

const PRESET_ANGLES = [0, 30, 45, 60, 90, 120, 135, 150];

function clipPolygonHalfPlane(vertices, ux, uz, keepPositiveSide) {
  const out = [];
  const evalSide = ([x, z]) => {
    const val = x * uz - z * ux;
    return keepPositiveSide ? val : -val;
  };

  for (let i = 0; i < vertices.length; i += 1) {
    const curr = vertices[i];
    const prev = vertices[(i + vertices.length - 1) % vertices.length];
    const dCurr = evalSide(curr);
    const dPrev = evalSide(prev);

    if (dCurr >= -1e-6) {
      if (dPrev < -1e-6) {
        const t = dPrev / (dPrev - dCurr);
        out.push([
          prev[0] + t * (curr[0] - prev[0]),
          prev[1] + t * (curr[1] - prev[1]),
        ]);
      }
      out.push(curr);
    } else if (dPrev >= -1e-6) {
      const t = dPrev / (dPrev - dCurr);
      out.push([
        prev[0] + t * (curr[0] - prev[0]),
        prev[1] + t * (curr[1] - prev[1]),
      ]);
    }
  }
  return out;
}

function buildFlatExtrudeOnXZ(THREE, pts2D, thickness = 0.032) {
  if (!pts2D || pts2D.length < 3) {
    return new THREE.BufferGeometry();
  }
  const shape = new THREE.Shape();
  // Lưu ý: rotateX(Math.PI / 2) biến (x, y_shape, z_shape) -> (x, -z_shape, y_shape)
  shape.moveTo(pts2D[0][0], pts2D[0][1]);
  for (let i = 1; i < pts2D.length; i += 1) {
    shape.lineTo(pts2D[i][0], pts2D[i][1]);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
  });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, thickness, 0);
  return geo;
}

export default function Toan6TinhDoiXungSim({ experiment }) {
  const [activityId, setActivityId] = useState("truc-doi-xung");
  const [shapeId, setShapeId] = useState("rectangle");
  const [axisAngle, setAxisAngle] = useState(90);
  const [foldPercent, setFoldPercent] = useState(100);
  const [rotationDeg, setRotationDeg] = useState(180);
  const [logs, setLogs] = useState([]);

  const shape = useMemo(
    () => SHAPES.find((item) => item.id === shapeId) || SHAPES[0],
    [shapeId]
  );

  const isAxisValid = useMemo(() => {
    if (shape.infiniteAxes) return true;
    return shape.axes.includes(axisAngle);
  }, [shape, axisAngle]);

  const liveSnapshot = {
    activityId,
    shape,
    axisAngle,
    foldPercent,
    rotationDeg,
    isAxisValid,
  };
  const liveRef = useRef(liveSnapshot);
  useLayoutEffect(() => {
    liveRef.current = liveSnapshot;
  });

  const setupThreeScene = useCallback(({ THREE, scene, sceneKey }) => {
    const mode = sceneKey || liveRef.current.activityId || "truc-doi-xung";

    // Bảng lưới gỗ/acrylic đặt trên bàn
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.06, 3.6),
      new THREE.MeshStandardMaterial({
        color: "#ffffff",
        roughness: 0.65,
      })
    );
    board.position.y = 0.03;
    board.receiveShadow = true;
    scene.add(board);

    const fineGrid = new THREE.GridHelper(3.6, 18, "#94a3b8", "#e2e8f0");
    fineGrid.position.y = 0.063;
    scene.add(fineGrid);

    // Chốt tâm O màu đỏ ở gốc (0, 0, 0)
    const centerPin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 0.24, 18),
      new THREE.MeshStandardMaterial({ color: "#dc2626", roughness: 0.3 })
    );
    centerPin.position.set(0, 0.14, 0);
    centerPin.castShadow = true;
    scene.add(centerPin);

    const oSprite = createLabelSprite("Tâm O", {
      bg: "rgba(220, 38, 38, 0.92)",
      scale: 0.26,
    });
    oSprite.position.set(0, 0.36, 0);
    scene.add(oSprite);

    // Viền bóng mờ của hình gốc trên mặt bảng để đối chiếu
    const ghostMat = new THREE.LineBasicMaterial({ color: "#64748b" });
    const ghostOutline = new THREE.LineLoop(new THREE.BufferGeometry(), ghostMat);
    ghostOutline.position.y = 0.068;
    scene.add(ghostOutline);

    if (mode === "truc-doi-xung") {
      const fixedMat = new THREE.MeshStandardMaterial({
        color: "#7c3aed",
        roughness: 0.4,
        metalness: 0.08,
        transparent: true,
        opacity: 0.85,
      });
      const fixedMesh = new THREE.Mesh(new THREE.BufferGeometry(), fixedMat);
      fixedMesh.position.y = 0.064;
      fixedMesh.castShadow = true;
      fixedMesh.receiveShadow = true;
      scene.add(fixedMesh);

      const flapMat = new THREE.MeshStandardMaterial({
        color: "#0ea5e9",
        roughness: 0.35,
        metalness: 0.1,
        transparent: true,
        opacity: 0.9,
      });
      const flapPivot = new THREE.Group();
      flapPivot.position.y = 0.098;
      const flapMesh = new THREE.Mesh(new THREE.BufferGeometry(), flapMat);
      flapMesh.castShadow = true;
      flapPivot.add(flapMesh);
      scene.add(flapPivot);

      // Thanh trục bản lề 3D biểu diễn đường gấp d
      const axisRodMat = new THREE.MeshStandardMaterial({
        color: "#059669",
        roughness: 0.25,
        metalness: 0.4,
      });
      const axisRod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, 3.35, 16),
        axisRodMat
      );
      axisRod.rotation.z = Math.PI / 2;
      axisRod.position.y = 0.095;
      scene.add(axisRod);

      const axisLabel = createLabelSprite("Trục d (90°)", {
        bg: "rgba(5, 150, 105, 0.92)",
        scale: 0.3,
      });
      scene.add(axisLabel);

      let builtKey = "";
      let animFold = liveRef.current.foldPercent;
      const axisQuat = new THREE.Quaternion();
      const axisVec = new THREE.Vector3(1, 0, 0);

      return {
        update(dt) {
          const {
            shape: curShape,
            axisAngle: deg,
            foldPercent: targetFold,
            isAxisValid: valid,
          } = liveRef.current;

          const rad = (deg * Math.PI) / 180;
          const ux = Math.cos(rad);
          const uz = Math.sin(rad);

          const nextKey = `${curShape.id}|${deg}`;
          if (nextKey !== builtKey) {
            builtKey = nextKey;

            const ringPts = curShape.vertices.map(
              ([x, z]) => new THREE.Vector3(x, 0, z)
            );
            ghostOutline.geometry.dispose();
            ghostOutline.geometry = new THREE.BufferGeometry().setFromPoints(
              ringPts
            );

            const fixedPts = clipPolygonHalfPlane(
              curShape.vertices,
              ux,
              uz,
              false
            );
            const movingPts = clipPolygonHalfPlane(
              curShape.vertices,
              ux,
              uz,
              true
            );

            fixedMesh.geometry.dispose();
            fixedMesh.geometry = buildFlatExtrudeOnXZ(THREE, fixedPts, 0.032);

            flapMesh.geometry.dispose();
            flapMesh.geometry = buildFlatExtrudeOnXZ(THREE, movingPts, 0.032);
          }

          // Nội suy mượt góc gập giấy 3D từ 0° -> 180° quanh vector trục (ux, 0, uz)
          animFold += (targetFold - animFold) * Math.min(1, dt * 10);
          if (Math.abs(targetFold - animFold) < 0.15) animFold = targetFold;

          // Theo quy tắc bàn tay phải (axisVec x p)_y >= 0 nên góc quay dương +pi giúp tờ giấy gập VÒNG LÊN TRÊN (y > 0)
          axisVec.set(ux, 0, uz).normalize();
          const foldRad = (animFold / 100) * Math.PI;
          axisQuat.setFromAxisAngle(axisVec, foldRad);
          flapPivot.quaternion.copy(axisQuat);

          axisRod.rotation.set(0, -rad, Math.PI / 2);
          axisRodMat.color.set(valid ? "#059669" : "#e11d48");

          if (animFold > 96) {
            flapMat.color.set(valid ? "#10b981" : "#f43f5e");
          } else {
            flapMat.color.set("#0ea5e9");
          }

          axisLabel.position.set(ux * 1.55, 0.28, uz * 1.55);
          updateLabelSprite(axisLabel, `Đường gấp d (${deg}°)`, {
            bg: valid
              ? "rgba(5, 150, 105, 0.92)"
              : "rgba(225, 29, 72, 0.92)",
          });
        },
      };
    }

    // ===== MODE 2: QUAY 180° QUANH CHỐT TÂM O TRÊN BÀN 3D =====
    const baseGhostMesh = new THREE.Mesh(
      new THREE.BufferGeometry(),
      new THREE.MeshStandardMaterial({
        color: "#cbd5e1",
        transparent: true,
        opacity: 0.48,
        roughness: 0.7,
      })
    );
    baseGhostMesh.position.y = 0.062;
    scene.add(baseGhostMesh);

    const rotGroup = new THREE.Group();
    rotGroup.position.y = 0.098;
    const rotMat = new THREE.MeshStandardMaterial({
      color: "#7c3aed",
      transparent: true,
      opacity: 0.88,
      roughness: 0.35,
    });
    const rotMesh = new THREE.Mesh(new THREE.BufferGeometry(), rotMat);
    rotMesh.castShadow = true;
    rotGroup.add(rotMesh);

    // Đánh dấu chốt đỉnh A' trên tấm xoay
    const markerA = new THREE.Mesh(
      new THREE.SphereGeometry(0.065, 16, 16),
      new THREE.MeshStandardMaterial({ color: "#f97316", roughness: 0.25 })
    );
    rotGroup.add(markerA);

    const aPrimeSprite = createLabelSprite("A' (180°)", {
      bg: "rgba(124, 58, 237, 0.92)",
      scale: 0.28,
    });
    rotGroup.add(aPrimeSprite);
    scene.add(rotGroup);

    const aOrigMarker = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 16, 16),
      new THREE.MeshStandardMaterial({ color: "#334155" })
    );
    scene.add(aOrigMarker);

    const aOrigSprite = createLabelSprite("Đỉnh gốc A", {
      bg: "rgba(51, 65, 85, 0.9)",
      scale: 0.26,
    });
    scene.add(aOrigSprite);

    let builtShapeId = "";
    let animDeg = liveRef.current.rotationDeg;

    return {
      update(dt) {
        const { shape: curShape, rotationDeg: targetDeg } = liveRef.current;

        if (curShape.id !== builtShapeId) {
          builtShapeId = curShape.id;
          const ringPts = curShape.vertices.map(
            ([x, z]) => new THREE.Vector3(x, 0, z)
          );
          ghostOutline.geometry.dispose();
          ghostOutline.geometry = new THREE.BufferGeometry().setFromPoints(
            ringPts
          );

          baseGhostMesh.geometry.dispose();
          baseGhostMesh.geometry = buildFlatExtrudeOnXZ(
            THREE,
            curShape.vertices,
            0.025
          );

          rotMesh.geometry.dispose();
          rotMesh.geometry = buildFlatExtrudeOnXZ(
            THREE,
            curShape.vertices,
            0.035
          );

          const [ax, az] = curShape.vertices[0];
          aOrigMarker.position.set(ax, 0.09, az);
          aOrigSprite.position.set(ax, 0.28, az);
          markerA.position.set(ax, 0.04, az);
          aPrimeSprite.position.set(ax, 0.24, az);
        }

        animDeg += (targetDeg - animDeg) * Math.min(1, dt * 9);
        if (Math.abs(targetDeg - animDeg) < 0.15) animDeg = targetDeg;

        rotGroup.rotation.y = -(animDeg * Math.PI) / 180;

        if (Math.abs(animDeg - 180) < 2) {
          rotMat.color.set(curShape.hasCenter ? "#10b981" : "#f43f5e");
        } else {
          rotMat.color.set("#7c3aed");
        }

        updateLabelSprite(aPrimeSprite, `A' (${Math.round(animDeg)}°)`);
      },
    };
  }, []);

  const handleSelectShape = (newId) => {
    setShapeId(newId);
    setFoldPercent(100);
    setRotationDeg(180);
  };

  const handleReset = () => {
    setShapeId("rectangle");
    setAxisAngle(90);
    setFoldPercent(100);
    setRotationDeg(180);
    setLogs([]);
  };

  const handleRecord = () => {
    if (activityId === "truc-doi-xung") {
      setLogs((prev) => [
        ...prev,
        {
          index: prev.length + 1,
          shape: shape.name,
          operation: `Gấp 3D theo đường ${axisAngle}° (${foldPercent}%)`,
          matched:
            foldPercent < 100
              ? "Chưa gấp hết (cần 100%)"
              : isAxisValid
                ? "Chồng khít (Là trục ĐX)"
                : "Lệch nhau (Không phải trục ĐX)",
          summary: `${shape.axesLabel} | Tâm ĐX: ${shape.hasCenter ? "Có" : "Không"}`,
        },
      ]);
    } else {
      setLogs((prev) => [
        ...prev,
        {
          index: prev.length + 1,
          shape: shape.name,
          operation: `Quay 3D ${rotationDeg}° quanh tâm O`,
          matched:
            rotationDeg < 180
              ? "Chưa quay đủ 180°"
              : shape.hasCenter
                ? "Chồng khít (O là tâm ĐX)"
                : "Không khít (Không có tâm ĐX)",
          summary: `${shape.axesLabel} | Tâm ĐX: ${shape.hasCenter ? "Có" : "Không"}`,
        },
      ]);
    }
  };

  const controls = (
    <div className="space-y-4">
      <div>
        <p className="mb-1.5 text-xs font-bold text-slate-700">
          Bộ 8 mẫu hình phẳng trên bàn 3D
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {SHAPES.map((item) => {
            const active = item.id === shapeId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectShape(item.id)}
                className={`cursor-pointer rounded-xl border px-2.5 py-2 text-left text-xs font-semibold transition ${
                  active
                    ? "border-violet-600 bg-violet-50 text-violet-900 shadow-xs"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <div className="truncate font-bold">{item.name}</div>
                <div className="mt-0.5 text-[10px] font-medium text-slate-500">
                  {item.axesLabel} • {item.hasCenter ? "Có tâm" : "Không tâm"}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {activityId === "truc-doi-xung" ? (
        <>
          <ParamSlider
            label="Góc đặt trục bản lề (d)"
            value={axisAngle}
            min={0}
            max={175}
            step={5}
            unit="°"
            onChange={setAxisAngle}
          />
          <div>
            <p className="mb-1 text-[11px] font-semibold text-slate-500">
              Chọn nhanh các góc đặc biệt:
            </p>
            <div className="flex flex-wrap gap-1">
              {PRESET_ANGLES.map((deg) => (
                <button
                  key={deg}
                  type="button"
                  onClick={() => setAxisAngle(deg)}
                  className={`cursor-pointer rounded-lg border px-2 py-1 text-xs font-bold transition ${
                    axisAngle === deg
                      ? "border-violet-600 bg-violet-600 text-white"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {deg}°
                </button>
              ))}
            </div>
          </div>

          <ParamSlider
            label="Độ gập giấy 3D qua trục (d)"
            value={foldPercent}
            min={0}
            max={100}
            step={5}
            unit="%"
            onChange={setFoldPercent}
          />

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setFoldPercent(0)}
              className="flex-1 cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Mở phẳng (0%)
            </button>
            <button
              type="button"
              onClick={() => setFoldPercent(50)}
              className="flex-1 cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Dựng 90° (50%)
            </button>
            <button
              type="button"
              onClick={() => setFoldPercent(100)}
              className="flex-1 cursor-pointer rounded-xl bg-violet-600 px-3 py-2 text-xs font-bold text-white hover:bg-violet-700"
            >
              Gấp khít (100%)
            </button>
          </div>
        </>
      ) : (
        <>
          <ParamSlider
            label="Góc quay 3D quanh chốt tâm O"
            value={rotationDeg}
            min={0}
            max={180}
            step={5}
            unit="°"
            onChange={setRotationDeg}
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setRotationDeg(0)}
              className="flex-1 cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Gốc (0°)
            </button>
            <button
              type="button"
              onClick={() => setRotationDeg(90)}
              className="flex-1 cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Quay 90°
            </button>
            <button
              type="button"
              onClick={() => setRotationDeg(180)}
              className="flex-1 cursor-pointer rounded-xl bg-violet-600 px-3 py-2 text-xs font-bold text-white hover:bg-violet-700"
            >
              Quay 180°
            </button>
          </div>
        </>
      )}
    </div>
  );

  const metrics = (
    <MetricGrid cols={2}>
      <MetricCard
        label="Hình đang khảo sát"
        value={shape.name}
        tone="sky"
        sub={shape.groupLabel}
      />
      <MetricCard
        label="Số trục đối xứng"
        value={shape.axesLabel}
        tone={shape.infiniteAxes || shape.axes.length > 0 ? "emerald" : "amber"}
        sub={
          shape.infiniteAxes
            ? "Mọi đường thẳng đi qua tâm O"
            : shape.axes.length > 0
              ? `Góc trục chuẩn: ${shape.axes.map((a) => `${a}°`).join(", ")}`
              : "Không có đường gấp nào chồng khít"
        }
      />
      <MetricCard
        label="Kiểm tra gấp 3D qua d"
        value={
          foldPercent < 100
            ? `Đang gập ${foldPercent}%`
            : isAxisValid
              ? `Khớp tại ${axisAngle}°`
              : `Lệch tại ${axisAngle}°`
        }
        tone={foldPercent < 100 ? "neutral" : isAxisValid ? "emerald" : "rose"}
        sub={
          isAxisValid
            ? `Đường d (${axisAngle}°) LÀ trục đối xứng`
            : `Đường d (${axisAngle}°) KHÔNG phải trục đối xứng`
        }
      />
      <MetricCard
        label="Tâm đối xứng O (Quay 180°)"
        value={shape.hasCenter ? "Có tâm đối xứng O" : "Không có tâm ĐX"}
        tone={shape.hasCenter ? "emerald" : "amber"}
        sub={
          shape.hasCenter
            ? "Quay 180° quanh O chồng khít hình gốc"
            : "Quay 180° quanh O bị ngược, không khít"
        }
      />
    </MetricGrid>
  );

  const bottomPanel = (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs">
          <p className="font-bold text-emerald-900">
            1. Vừa có trục, vừa có tâm đối xứng
          </p>
          <p className="mt-1 text-emerald-800">
            Hình vuông (4 trục), hình chữ nhật a ≠ b (2 trục), hình thoi (2
            trục), lục giác đều (6 trục), hình tròn (vô số trục qua tâm).
          </p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs">
          <p className="font-bold text-amber-900">
            2. Có trục ĐX nhưng KHÔNG có tâm ĐX
          </p>
          <p className="mt-1 text-amber-800">
            Tam giác đều (3 trục đối xứng, không có tâm đối xứng) và hình thang
            cân (1 trục đối xứng, không có tâm đối xứng).
          </p>
        </div>
        <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-3.5 text-xs">
          <p className="font-bold text-sky-900">
            3. Có tâm ĐX nhưng KHÔNG có trục ĐX
          </p>
          <p className="mt-1 text-sky-800">
            Hình bình hành tổng quát: không có trục đối xứng nào, nhưng giao
            điểm hai đường chéo là tâm đối xứng (quay 180° chồng khít).
          </p>
        </div>
      </div>

      <MeasurementTable
        title="Bảng ghi kết quả kiểm tra tính đối xứng 3D"
        columns={[
          { key: "index", label: "Lần" },
          { key: "shape", label: "Hình phẳng" },
          { key: "operation", label: "Thao tác 3D" },
          { key: "matched", label: "Kết quả chồng khít" },
          { key: "summary", label: "Kết luận đặc trưng" },
        ]}
        rows={logs}
        emptyText="Nhấn 'Ghi số liệu' trên thanh công cụ để lưu kết quả gấp giấy 3D hoặc quay 180°."
      />
    </div>
  );

  return (
    <SimulationShell
      title={
        experiment?.title ||
        "Khám phá trục đối xứng và tâm đối xứng của hình phẳng"
      }
      subtitle="Không gian hình học 3D: xoay camera quan sát trực tiếp nửa tấm hình gập vòng qua bản lề trục d và quay 180° quanh chốt O."
      badge="Toán 6 • Hình học 3D"
      activities={experiment?.activities || ACTIVITIES}
      activeActivityId={activityId}
      onActivityChange={setActivityId}
      onRecord={handleRecord}
      onReset={handleReset}
      controls={controls}
      metrics={metrics}
      bottomPanel={bottomPanel}
    >
      <div className="space-y-3">
        <ThreeStage
          sceneKey={activityId}
          height={335}
          cameraPosition={[0, 3.15, 3.25]}
          cameraTarget={[0, 0.08, 0]}
          onSetup={setupThreeScene}
        />

        <div className="rounded-xl border border-violet-100 bg-violet-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700">
          <span className="font-bold text-violet-900">Nhận xét hình học: </span>
          {shape.note}
        </div>
      </div>
    </SimulationShell>
  );
}
