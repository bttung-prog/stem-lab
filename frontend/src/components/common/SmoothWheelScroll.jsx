"use client";

import { useEffect } from "react";

const DAMPING = 7.5; // Nhỏ hơn -> trôi dài hơn; lớn hơn -> dừng gọn hơn
const WHEEL_MULTIPLIER = 1;

function hasScrollableParent(target, deltaY) {
  let node =
    target instanceof Element ? target : (target?.parentElement ?? null);
  while (node && node !== document.body && node !== document.documentElement) {
    const style = window.getComputedStyle(node);
    const overflowY = style.overflowY;
    if (
      (overflowY === "auto" || overflowY === "scroll") &&
      node.scrollHeight > node.clientHeight
    ) {
      if (
        style.overscrollBehaviorY === "contain" ||
        style.overscrollBehaviorY === "none"
      ) {
        return true;
      }

      const canScrollDown =
        deltaY > 0 &&
        node.scrollTop + node.clientHeight < node.scrollHeight - 1;
      const canScrollUp = deltaY < 0 && node.scrollTop > 0;
      if (canScrollDown || canScrollUp) return true;
    }
    node = node.parentElement;
  }
  return false;
}

export default function SmoothWheelScroll() {
  useEffect(() => {
    const reducedMotionQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    let rafId = null;
    let currentY = window.scrollY;
    let targetY = window.scrollY;
    let lastTime = 0;

    const stop = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const onMotionChange = (e) => {
      if (e.matches) stop();
    };

    const tick = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const factor = 1 - Math.exp(-DAMPING * dt);
      currentY += (targetY - currentY) * factor;

      if (Math.abs(targetY - currentY) < 0.5) {
        currentY = targetY;
        window.scrollTo({ top: currentY, behavior: "instant" });
        rafId = null;
        return;
      }

      window.scrollTo({ top: currentY, behavior: "instant" });
      rafId = requestAnimationFrame(tick);
    };

    const onWheel = (e) => {
      // Tôn trọng tùy chọn giảm chuyển động của hệ thống
      if (reducedMotionQuery.matches) {
        return;
      }

      // Giữ nguyên thao tác zoom (Ctrl/Cmd + wheel) và cuộn ngang
      if (e.ctrlKey || e.metaKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        return;
      }

      let deltaY = e.deltaY;
      if (e.deltaMode === 1) deltaY *= 32;
      else if (e.deltaMode === 2) deltaY *= window.innerHeight;

      if (hasScrollableParent(e.target, deltaY)) {
        stop();
        return;
      }

      e.preventDefault();

      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight,
      );

      if (rafId === null) {
        currentY = window.scrollY;
        targetY = window.scrollY;
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }

      targetY = Math.max(
        0,
        Math.min(maxScroll, targetY + deltaY * WHEEL_MULTIPLIER),
      );
    };

    // Dừng mượt ngay khi người dùng kéo thanh cuộn, bấm nút hoặc dùng bàn phím
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("pointerdown", stop, { passive: true });
    window.addEventListener("touchstart", stop, { passive: true });
    window.addEventListener("keydown", stop, { passive: true });
    reducedMotionQuery.addEventListener?.("change", onMotionChange);

    return () => {
      stop();
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("pointerdown", stop);
      window.removeEventListener("touchstart", stop);
      window.removeEventListener("keydown", stop);
      reducedMotionQuery.removeEventListener?.("change", onMotionChange);
    };
  }, []);

  return null;
}
