"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";

export default function GuestOnlyGuard({ children }) {
  const router = useRouter();
  const { user, isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      let target = user?.role === "admin" ? "/admin" : "/";
      if (typeof window !== "undefined") {
        const nextParam = new URLSearchParams(window.location.search).get("next");
        if (nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")) {
          target = nextParam;
        }
      }
      router.replace(target);
    }
  }, [isAuthenticated, isLoading, router, user]);

  if (isLoading || isAuthenticated) {
    return (
      <section
        aria-busy="true"
        aria-label="Đang kiểm tra trạng thái đăng nhập"
        className="flex min-h-65 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200/80 bg-surface px-6 py-10 shadow-[0_12px_40px_-12px_rgba(15,23,42,0.12)]"
      >
        <div className="h-8 w-8 animate-spin rounded-full border-3 border-slate-200 border-t-primary" />
        <p className="text-sm text-text-muted">
          {isAuthenticated
            ? "Đang chuyển hướng về trang chủ..."
            : "Đang kiểm tra phiên đăng nhập..."}
        </p>
      </section>
    );
  }

  return children;
}
