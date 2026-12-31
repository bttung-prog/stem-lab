"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { getApiErrorMessage } from "@/lib/axios";

const GIS_SCRIPT_SRC = "https://accounts.google.com/gsi/client";

let gisScriptPromise = null;

function loadGoogleIdentityScript() {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Window không khả dụng."));
  }

  if (window.google?.accounts?.id) {
    return Promise.resolve();
  }

  if (gisScriptPromise) {
    return gisScriptPromise;
  }

  gisScriptPromise = new Promise((resolve, reject) => {
    const existingScript = document.querySelector(
      `script[src="${GIS_SCRIPT_SRC}"]`,
    );

    if (existingScript) {
      if (window.google?.accounts?.id) {
        resolve();
        return;
      }
      existingScript.addEventListener("load", () => resolve(), { once: true });
      existingScript.addEventListener(
        "error",
        () => {
          gisScriptPromise = null;
          reject(new Error("Không thể tải dịch vụ đăng nhập Google."));
        },
        { once: true },
      );
      return;
    }

    const script = document.createElement("script");
    script.src = GIS_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gisScriptPromise = null;
      reject(new Error("Không thể tải dịch vụ đăng nhập Google."));
    };
    document.head.appendChild(script);
  });

  return gisScriptPromise;
}

export default function GoogleAuthButton({
  mode = "signin", // "signin" | "signup"
  disabled = false,
  onStart,
  onSuccess,
  onError,
}) {
  const router = useRouter();
  const { loginWithGoogle } = useAuth();
  const containerRef = useRef(null);
  const buttonRef = useRef(null);
  const callbacksRef = useRef({ onStart, onSuccess, onError, loginWithGoogle, router });

  const [isReady, setIsReady] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  const clientId = (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "").trim();

  useEffect(() => {
    callbacksRef.current = {
      onStart,
      onSuccess,
      onError,
      loginWithGoogle,
      router,
    };
  }, [onStart, onSuccess, onError, loginWithGoogle, router]);

  useEffect(() => {
    if (!clientId) {
      return undefined;
    }

    let cancelled = false;

    const renderGisButton = () => {
      if (cancelled || !buttonRef.current || !window.google?.accounts?.id) {
        return;
      }

      const containerWidth = containerRef.current?.clientWidth || 368;
      // Google Identity Services hỗ trợ width từ 200 đến 400px
      const buttonWidth = Math.max(200, Math.min(400, Math.floor(containerWidth)));

      buttonRef.current.innerHTML = "";
      window.google.accounts.id.renderButton(buttonRef.current, {
        type: "standard",
        theme: "outline",
        size: "large",
        shape: "rectangular",
        text: mode === "signup" ? "signup_with" : "signin_with",
        logo_alignment: "center",
        locale: "vi",
        width: buttonWidth,
      });
      setIsReady(true);
    };

    loadGoogleIdentityScript()
      .then(() => {
        if (cancelled || !window.google?.accounts?.id) return;

        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: async (response) => {
            const idToken = response?.credential;
            if (!idToken) {
              callbacksRef.current.onError?.(
                "Không nhận được mã xác thực từ Google. Vui lòng thử lại.",
              );
              return;
            }

            setIsSubmitting(true);
            callbacksRef.current.onStart?.();
            try {
              const result = await callbacksRef.current.loginWithGoogle(idToken);
              callbacksRef.current.onSuccess?.(result);
              let destination =
                result?.data?.user?.role === "admin" ? "/admin" : "/";
              if (typeof window !== "undefined") {
                const nextParam = new URLSearchParams(
                  window.location.search,
                ).get("next");
                if (
                  nextParam &&
                  nextParam.startsWith("/") &&
                  !nextParam.startsWith("//")
                ) {
                  destination = nextParam;
                }
              }
              callbacksRef.current.router.replace(destination);
            } catch (error) {
              callbacksRef.current.onError?.(
                getApiErrorMessage(
                  error,
                  "Đăng nhập bằng Google thất bại. Vui lòng thử lại.",
                ),
              );
            } finally {
              setIsSubmitting(false);
            }
          },
        });

        renderGisButton();
      })
      .catch(() => {
        if (!cancelled) {
          setLoadFailed(true);
        }
      });

    let resizeObserver = null;
    if (typeof ResizeObserver !== "undefined" && containerRef.current) {
      let lastWidth = containerRef.current.clientWidth;
      resizeObserver = new ResizeObserver((entries) => {
        const nextWidth = Math.floor(entries[0]?.contentRect?.width || 0);
        if (nextWidth > 0 && Math.abs(nextWidth - lastWidth) >= 12) {
          lastWidth = nextWidth;
          renderGisButton();
        }
      });
      resizeObserver.observe(containerRef.current);
    }

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
    };
  }, [clientId, mode]);

  if (!clientId) {
    return (
      <button
        type="button"
        onClick={() =>
          onError?.(
            "Chưa cấu hình NEXT_PUBLIC_GOOGLE_CLIENT_ID cho đăng nhập Google.",
          )
        }
        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-300 bg-surface px-4 py-2.5 text-sm font-medium text-text-secondary transition-colors hover:bg-slate-50"
      >
        {mode === "signup" ? "Đăng ký bằng Google" : "Đăng nhập bằng Google"}
      </button>
    );
  }

  if (loadFailed) {
    return (
      <button
        type="button"
        onClick={() =>
          onError?.(
            "Không thể tải dịch vụ Google. Vui lòng kiểm tra kết nối mạng hoặc tắt trình chặn quảng cáo.",
          )
        }
        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-300 bg-surface px-4 py-2.5 text-sm font-medium text-text-secondary transition-colors hover:bg-slate-50"
      >
        {mode === "signup"
          ? "Không tải được nút Google"
          : "Không tải được nút Google"}
      </button>
    );
  }

  const isLocked = disabled || isSubmitting;

  return (
    <div ref={containerRef} className="relative flex w-full justify-center">
      {!isReady && (
        <div
          aria-hidden="true"
          className="h-10 w-full animate-pulse rounded-lg border border-slate-200 bg-slate-100"
        />
      )}

      <div
        ref={buttonRef}
        className={`flex justify-center transition-opacity ${
          isReady ? "opacity-100" : "sr-only"
        } ${isLocked ? "pointer-events-none opacity-60" : ""}`}
      />

      {isSubmitting && (
        <div
          role="status"
          className="absolute inset-0 flex items-center justify-center rounded-lg bg-surface/85 text-sm font-medium text-text-primary backdrop-blur-[1px]"
        >
          Đang xác thực với Google...
        </div>
      )}
    </div>
  );
}
