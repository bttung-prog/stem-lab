"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { AlertIcon, ArrowLeftIcon } from "@/components/icons/AdminIcons";
import { LogOutIcon } from "@/components/icons/UiIcons";
import { useAuth } from "@/contexts/AuthContext";
import { AdminButton } from "./AdminPrimitives";

export default function AdminGuard({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isLoading, logout } = useAuth();

  useEffect(() => {
    if (!isLoading && !user) {
      const nextTarget =
        pathname && pathname.startsWith("/admin") ? pathname : "/admin";
      router.replace(`/dang-nhap?next=${encodeURIComponent(nextTarget)}`);
    }
  }, [isLoading, user, pathname, router]);

  if (isLoading || !user) {
    return (
      <div className="admin-scope flex min-h-screen items-center justify-center bg-admin-canvas p-6">
        <section
          role="status"
          aria-live="polite"
          className="w-full max-w-sm rounded-xl border border-admin-border bg-admin-surface p-6 text-center"
        >
          <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-admin-border border-t-admin-primary" />
          <p className="mt-3 text-sm font-medium text-admin-ink">
            {isLoading
              ? "Đang kiểm tra phiên đăng nhập quản trị..."
              : "Đang chuyển đến trang đăng nhập..."}
          </p>
        </section>
      </div>
    );
  }

  if (user.role !== "admin") {
    return (
      <div className="admin-scope flex min-h-screen items-center justify-center bg-admin-canvas p-6">
        <main className="w-full max-w-md rounded-xl border border-admin-border bg-admin-surface p-6">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-red-300 bg-admin-danger-bg text-admin-danger-text">
              <AlertIcon className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-admin-ink">
                Không có quyền truy cập khu vực quản trị
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-admin-ink-secondary">
                Tài khoản <span className="font-semibold text-admin-ink">@{user.username}</span>{" "}
                hiện không thuộc vai trò quản trị viên. Vui lòng quay về trang học
                sinh hoặc đăng xuất để chuyển sang tài khoản quản trị.
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-admin-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-admin-primary-hover sm:min-h-[38px]"
            >
              <ArrowLeftIcon className="h-4 w-4" />
              <span>Về trang học sinh</span>
            </Link>
            <AdminButton
              variant="secondary"
              onClick={async () => {
                await logout();
                router.replace("/dang-nhap?next=%2Fadmin");
              }}
            >
              <LogOutIcon className="h-4 w-4" />
              <span>Đăng xuất</span>
            </AdminButton>
          </div>
        </main>
      </div>
    );
  }

  return children;
}
