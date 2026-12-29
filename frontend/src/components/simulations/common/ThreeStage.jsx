"use client";

import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

/**
 * Vẽ nhãn chữ sắc nét trên Canvas 2D rồi gắn vào THREE.Sprite luôn hướng về Camera.
 */
export function createLabelSprite(
  text,
  {
    bg = "rgba(15, 23, 42, 0.84)",
    color = "#ffffff",
    borderColor = "rgba(255, 255, 255, 0.25)",
    fontSize = 30,
    scale = 0.65,
  } = {}
) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 112;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.renderOrder = 999;
  sprite.userData.__labelCanvas = canvas;
  sprite.userData.__labelOpts = { bg, color, borderColor, fontSize, scale };
  sprite.userData.__lastText = "";

  updateLabelSprite(sprite, text);
  return sprite;
}

export function updateLabelSprite(sprite, nextText, overrideOpts = null) {
  if (!sprite?.userData?.__labelCanvas) return;
  const opts = overrideOpts
    ? { ...sprite.userData.__labelOpts, ...overrideOpts }
    : sprite.userData.__labelOpts;

  const cacheKey = `${nextText}|${opts.bg}|${opts.color}|${opts.borderColor}`;
  if (sprite.userData.__lastText === cacheKey) return;
  sprite.userData.__lastText = cacheKey;
  sprite.userData.__labelOpts = opts;

  const canvas = sprite.userData.__labelCanvas;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.font = `800 ${opts.fontSize}px system-ui, -apple-system, Segoe UI, sans-serif`;
  const textWidth = ctx.measureText(nextText).width;
  const padX = 28;
  const boxW = Math.min(canvas.width - 12, Math.max(110, textWidth + padX * 2));
  const boxH = 68;
  const boxX = (canvas.width - boxW) / 2;
  const boxY = (canvas.height - boxH) / 2;

  ctx.fillStyle = opts.bg;
  ctx.strokeStyle = opts.borderColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = opts.color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(nextText, canvas.width / 2, canvas.height / 2 + 1);

  sprite.material.map.needsUpdate = true;
  const aspect = canvas.width / canvas.height;
  sprite.scale.set(opts.scale * aspect, opts.scale, 1);
}

export function disposeObject3D(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.geometry) {
      obj.geometry.dispose();
    }
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (m.map) m.map.dispose();
        m.dispose();
      });
    }
  });
}

/**
 * Khung sân khấu WebGL 3D dùng chung cho các thí nghiệm STEM Lab.
 * Giữ duy nhất 1 WebGLRenderer khi đổi tab/tham số để mượt 60 FPS và không rò rỉ bộ nhớ GPU.
 */
export default function ThreeStage({
  sceneKey = "default",
  height = 330,
  background = "#eef4f8",
  cameraPosition = [4.2, 2.8, 5.2],
  cameraTarget = [0, 0.9, 0],
  fov = 42,
  showFloor = true,
  floorY = 0,
  enablePan = true,
  minDistance = 2.0,
  maxDistance = 16.0,
  hint = "Kéo chuột để xoay 360° • Cuộn chuột để phóng to / thu nhỏ",
  overlayTopLeft = null,
  overlayBottomLeft = null,
  onSetup,
  className = "",
}) {
  const containerRef = useRef(null);
  const engineRef = useRef(null);
  const onSetupRef = useRef(onSetup);
  const camPresetRef = useRef({ cameraPosition, cameraTarget });

  useLayoutEffect(() => {
    onSetupRef.current = onSetup;
  }, [onSetup]);

  useLayoutEffect(() => {
    camPresetRef.current = { cameraPosition, cameraTarget };
  }, [cameraPosition, cameraTarget]);

  const handleResetView = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    const { cameraPosition: pos, cameraTarget: tgt } = camPresetRef.current;
    eng.camera.position.set(pos[0], pos[1], pos[2]);
    eng.controls.target.set(tgt[0], tgt[1], tgt[2]);
    eng.controls.update();
  }, []);

  // Khởi tạo WebGLRenderer 1 lần duy nhất
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const width = Math.max(280, container.clientWidth);
    const h = Math.max(220, container.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(background);
    scene.fog = new THREE.Fog(background, 15, 32);

    const camera = new THREE.PerspectiveCamera(fov, width / h, 0.1, 80);
    camera.position.set(
      camPresetRef.current.cameraPosition[0],
      camPresetRef.current.cameraPosition[1],
      camPresetRef.current.cameraPosition[2]
    );

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, h);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = enablePan;
    controls.minDistance = minDistance;
    controls.maxDistance = maxDistance;
    controls.maxPolarAngle = Math.PI * 0.52;
    controls.target.set(
      camPresetRef.current.cameraTarget[0],
      camPresetRef.current.cameraTarget[1],
      camPresetRef.current.cameraTarget[2]
    );
    controls.update();

    // Hệ thống ánh sáng phòng thí nghiệm 3 điểm
    const hemiLight = new THREE.HemisphereLight("#ffffff", "#cbd5e1", 1.15);
    hemiLight.position.set(0, 10, 0);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight("#ffffff", 1.45);
    dirLight.position.set(5.5, 8.5, 6.0);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 25;
    dirLight.shadow.camera.left = -6;
    dirLight.shadow.camera.right = 6;
    dirLight.shadow.camera.top = 6;
    dirLight.shadow.camera.bottom = -6;
    dirLight.shadow.bias = -0.0005;
    scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight("#bae6fd", 0.55);
    rimLight.position.set(-5, 4, -5);
    scene.add(rimLight);

    // Mặt bàn phòng thí nghiệm + lưới tọa độ tinh tế
    const envGroup = new THREE.Group();
    if (showFloor) {
      const benchGeo = new THREE.CylinderGeometry(7.2, 7.2, 0.14, 48);
      const benchMat = new THREE.MeshStandardMaterial({
        color: "#f8fafc",
        roughness: 0.78,
        metalness: 0.04,
      });
      const bench = new THREE.Mesh(benchGeo, benchMat);
      bench.position.y = floorY - 0.07;
      bench.receiveShadow = true;
      envGroup.add(bench);

      const grid = new THREE.GridHelper(10, 20, "#cbd5e1", "#e2e8f0");
      grid.position.y = floorY + 0.002;
      envGroup.add(grid);
    }
    scene.add(envGroup);

    const contentGroup = new THREE.Group();
    scene.add(contentGroup);

    const eng = {
      scene,
      camera,
      renderer,
      controls,
      contentGroup,
      userController: null,
    };
    engineRef.current = eng;

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const nw = Math.max(240, container.clientWidth);
      const nh = Math.max(200, container.clientHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    resizeObserver.observe(container);

    let rafId;
    let lastTime = performance.now();
    const startTime = lastTime;

    const animate = (now) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      const elapsed = (now - startTime) / 1000;
      lastTime = now;

      controls.update();
      if (eng.userController?.update) {
        eng.userController.update(dt, elapsed, {
          THREE,
          scene: contentGroup,
          camera,
          renderer,
          controls,
        });
      }
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      if (eng.userController?.dispose) {
        eng.userController.dispose();
      }
      disposeObject3D(contentGroup);
      disposeObject3D(envGroup);
      controls.dispose();
      renderer.dispose();
      engineRef.current = null;
    };
  }, [background, fov, showFloor, floorY, enablePan, minDistance, maxDistance]);

  // Dựng / thay đổi bối cảnh 3D mỗi khi sceneKey đổi (ví dụ chuyển giữa Thí nghiệm 1, 2, 3)
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return undefined;

    if (eng.userController?.dispose) {
      eng.userController.dispose();
    }
    disposeObject3D(eng.contentGroup);
    eng.contentGroup.clear();

    const { cameraPosition: pos, cameraTarget: tgt } = camPresetRef.current;
    eng.camera.position.set(pos[0], pos[1], pos[2]);
    eng.controls.target.set(tgt[0], tgt[1], tgt[2]);
    eng.controls.update();

    const controller = onSetupRef.current?.({
      THREE,
      scene: eng.contentGroup,
      rootScene: eng.scene,
      camera: eng.camera,
      renderer: eng.renderer,
      controls: eng.controls,
      sceneKey,
    });
    eng.userController = controller || null;

    return () => {
      if (eng.userController?.dispose) {
        eng.userController.dispose();
        eng.userController = null;
      }
      disposeObject3D(eng.contentGroup);
      eng.contentGroup.clear();
    };
  }, [sceneKey]);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-100 select-none ${className}`}
      style={{ height: `${height}px` }}
    >
      <div
        ref={containerRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
      />

      {/* Nhãn 3D & overlay góc trên trái */}
      <div className="pointer-events-none absolute top-2.5 left-2.5 flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1 rounded-full border border-slate-300/80 bg-white/90 px-2.5 py-0.5 text-[11px] font-extrabold text-slate-800 shadow-2xs backdrop-blur-xs">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          Mô hình 3D tương tác
        </span>
        {overlayTopLeft && (
          <div className="pointer-events-auto">{overlayTopLeft}</div>
        )}
      </div>

      {/* Nút đặt lại góc nhìn camera chuẩn góc trên phải */}
      <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
        <button
          type="button"
          onClick={handleResetView}
          className="cursor-pointer rounded-xl border border-slate-300/85 bg-white/90 px-2.5 py-1 text-[11px] font-bold text-slate-700 shadow-2xs backdrop-blur-xs transition hover:border-primary hover:bg-primary hover:text-white"
        >
          ↺ Góc nhìn chuẩn
        </button>
      </div>

      {/* Gợi ý điều khiển chuột góc dưới */}
      <div className="pointer-events-none absolute right-2.5 bottom-2 left-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto">{overlayBottomLeft}</div>
        {hint && (
          <span className="rounded-lg bg-slate-900/65 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur-xs">
            {hint}
          </span>
        )}
      </div>
    </div>
  );
}
