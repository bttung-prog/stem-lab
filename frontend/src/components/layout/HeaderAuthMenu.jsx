"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ShieldIcon } from "@/components/icons/AdminIcons";
import { ChevronDownIcon, LogOutIcon } from "@/components/icons/UiIcons";
import { useAuth } from "@/contexts/AuthContext";

function getInitials(fullname, username) {
  const source = (fullname || username || "U").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export default function HeaderAuthMenu() {
  const { user, isLoading, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;

    function handleClickOutside(event) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  async function handleLogout() {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
      setMenuOpen(false);
    } finally {
      setIsLoggingOut(false);
    }
  }

  if (isLoading) {
    return (
      <div
        aria-hidden="true"
        className="flex shrink-0 items-center gap-2 sm:gap-2.5"
      >
        <div className="h-[38px] w-[86px] animate-pulse rounded-lg bg-slate-200/80 sm:w-[92px]" />
        <div className="h-[38px] w-[96px] animate-pulse rounded-lg bg-slate-200/80 sm:w-[104px]" />
      </div>
    );
  }

  if (!user) {
    return (
      <nav
        aria-label="Tài khoản"
        className="flex shrink-0 items-center gap-2 sm:gap-2.5"
      >
        <Link
          href="/dang-ky"
          className="whitespace-nowrap rounded-lg border border-primary bg-surface px-3.5 py-2 text-sm font-medium text-primary transition-colors hover:bg-secondary-light sm:px-4"
        >
          Đăng ký
        </Link>
        <Link
          href="/dang-nhap"
          className="whitespace-nowrap rounded-lg bg-primary px-3.5 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-primary-hover sm:px-4"
        >
          Đăng nhập
        </Link>
      </nav>
    );
  }

  const displayName = user.fullname || user.username || "Người dùng";
  const initials = getInitials(user.fullname, user.username);

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setMenuOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        className="flex cursor-pointer items-center gap-2.5 rounded-full border border-slate-200 bg-surface py-1 pr-3 pl-1.5 text-sm font-medium text-text-primary shadow-2xs transition-colors hover:border-primary/40 hover:bg-slate-50 focus:ring-2 focus:ring-primary/25 focus:outline-none"
      >
        <span
          aria-hidden="true"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-white"
        >
          {initials}
        </span>
        <span className="max-w-[140px] truncate sm:max-w-[180px]">
          {displayName}
        </span>
        <ChevronDownIcon
          strokeWidth={1.8}
          className={`h-4 w-4 shrink-0 text-text-muted transition-transform ${
            menuOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {menuOpen && (
        <div
          role="menu"
          className="absolute right-0 z-60 mt-2 w-64 origin-top-right rounded-xl border border-slate-200 bg-surface p-1.5 shadow-lg"
        >
          <div className="border-b border-slate-100 px-3 py-2.5">
            <p className="truncate text-sm font-semibold text-text-primary">
              {displayName}
            </p>
            {user.username && (
              <p className="truncate text-xs text-text-muted">
                @{user.username}
              </p>
            )}
            {user.email && (
              <p className="mt-0.5 truncate text-xs text-text-secondary">
                {user.email}
              </p>
            )}
          </div>

          <div className="space-y-0.5 pt-1">
            {user.role === "admin" && (
              <Link
                href="/admin"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-admin-primary-hover transition-colors hover:bg-admin-primary-subtle"
              >
                <ShieldIcon className="h-4 w-4 shrink-0" strokeWidth={1.9} />
                <span>Trang quản trị</span>
              </Link>
            )}
            <button
              type="button"
              role="menuitem"
              disabled={isLoggingOut}
              onClick={handleLogout}
              className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <LogOutIcon className="h-4 w-4 shrink-0" strokeWidth={1.8} />
              <span>{isLoggingOut ? "Đang đăng xuất..." : "Đăng xuất"}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
