"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useState, useSyncExternalStore } from "react";
import {
  AttemptsIcon,
  ExternalSiteIcon,
  GradesIcon,
  LessonsIcon,
  MenuIcon,
  OverviewIcon,
  QuizBankIcon,
  SidebarCollapseIcon,
  SidebarExpandIcon,
  TopicsIcon,
  UsersIcon,
} from "@/components/icons/AdminIcons";
import { LogOutIcon } from "@/components/icons/UiIcons";
import { useAuth } from "@/contexts/AuthContext";
import { AdminDrawer, getInitials } from "./AdminPrimitives";

const SIDEBAR_STORAGE_KEY = "stem_lab_admin_sidebar_collapsed";
const sidebarListeners = new Set();

function subscribeSidebarState(listener) {
  sidebarListeners.add(listener);
  return () => sidebarListeners.delete(listener);
}

function getSidebarCollapsedSnapshot() {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function getSidebarServerSnapshot() {
  return false;
}

function setSidebarCollapsedStorage(nextValue) {
  try {
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(nextValue));
  } catch {
    // Ignore storage write errors in private browsing modes
  }
  sidebarListeners.forEach((listener) => listener());
}

const NAV_GROUPS = [
  {
    id: "ops",
    label: "Vận hành",
    items: [
      {
        href: "/admin",
        label: "Tổng quan",
        icon: OverviewIcon,
        exact: true,
      },
    ],
  },
  {
    id: "curriculum",
    label: "Nội dung học tập",
    items: [
      {
        href: "/admin/grades",
        label: "Khối lớp",
        icon: GradesIcon,
      },
      {
        href: "/admin/topics",
        label: "Chủ đề",
        icon: TopicsIcon,
      },
      {
        href: "/admin/lessons",
        label: "Bài học",
        icon: LessonsIcon,
      },
      {
        href: "/admin/quizzes",
        label: "Câu hỏi Quiz",
        icon: QuizBankIcon,
      },
    ],
  },
  {
    id: "learners",
    label: "Học sinh và Đánh giá",
    items: [
      {
        href: "/admin/attempts",
        label: "Lịch sử làm bài",
        icon: AttemptsIcon,
      },
      {
        href: "/admin/users",
        label: "Người dùng",
        icon: UsersIcon,
      },
    ],
  },
];

function isNavItemActive(pathname, item) {
  if (item.exact) {
    return pathname === item.href;
  }
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function getCurrentSectionLabel(pathname) {
  for (const group of NAV_GROUPS) {
    for (const item of group.items) {
      if (isNavItemActive(pathname, item)) {
        return item.label;
      }
    }
  }
  return "Quản trị hệ thống";
}

function SidebarNavList({ pathname, collapsed, onNavigate }) {
  return (
    <nav aria-label="Điều hướng quản trị" className="flex-1 overflow-y-auto px-3 py-4">
      <div className="space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.id}>
            {!collapsed && (
              <p className="mb-1.5 px-2.5 text-xs font-semibold text-admin-ink-muted">
                {group.label}
              </p>
            )}
            <ul className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isNavItemActive(pathname, item);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      aria-label={collapsed ? item.label : undefined}
                      title={collapsed ? item.label : undefined}
                      className={`relative flex min-h-[44px] items-center rounded-lg text-sm transition-colors duration-150 sm:min-h-[40px] ${
                        collapsed
                          ? "justify-center px-2"
                          : "gap-3 px-3"
                      } ${
                        active
                          ? "bg-admin-primary-tint font-semibold text-admin-primary-deep"
                          : "font-medium text-admin-ink-secondary hover:bg-admin-surface-muted hover:text-admin-ink"
                      }`}
                    >
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute top-1.5 bottom-1.5 left-0 w-[3px] rounded-r bg-admin-primary"
                        />
                      )}
                      <Icon
                        className={`h-5 w-5 shrink-0 ${
                          active ? "text-admin-primary-deep" : "text-admin-ink-muted"
                        }`}
                        strokeWidth={active ? 2.1 : 1.85}
                      />
                      {!collapsed && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  );
}

function SidebarFooter({ user, collapsed, isLoggingOut, onLogout, onNavigate }) {
  const displayName = user?.fullname || user?.username || "Quản trị viên";
  const initials = getInitials(user?.fullname, user?.username);

  return (
    <div className="border-t border-admin-border p-3">
      <Link
        href="/"
        onClick={onNavigate}
        aria-label={collapsed ? "Về trang học sinh" : undefined}
        title={collapsed ? "Về trang học sinh" : undefined}
        className={`mb-2 flex min-h-[44px] items-center rounded-lg border border-admin-border bg-admin-canvas text-sm font-medium text-admin-ink-secondary transition-colors hover:bg-admin-surface-muted hover:text-admin-ink sm:min-h-[38px] ${
          collapsed ? "justify-center px-2" : "gap-2.5 px-3"
        }`}
      >
        <ExternalSiteIcon className="h-4 w-4 shrink-0 text-admin-ink-muted" />
        {!collapsed && <span className="truncate">Về trang học sinh</span>}
      </Link>

      <div
        className={`flex items-center rounded-lg border border-admin-border bg-admin-surface p-2 ${
          collapsed ? "flex-col gap-2" : "gap-2.5"
        }`}
      >
        <span
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-admin-primary text-xs font-bold text-white"
        >
          {initials}
        </span>

        {!collapsed && (
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-admin-ink">
              {displayName}
            </p>
            <p className="truncate text-xs text-admin-ink-muted">
              @{user?.username}
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={onLogout}
          disabled={isLoggingOut}
          aria-label="Đăng xuất"
          title="Đăng xuất"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-admin-danger-text transition-colors hover:bg-admin-danger-bg disabled:opacity-50 sm:h-9 sm:w-9"
        >
          <LogOutIcon className="h-4 w-4" strokeWidth={1.9} />
        </button>
      </div>
    </div>
  );
}

export default function AdminShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();

  const collapsed = useSyncExternalStore(
    subscribeSidebarState,
    getSidebarCollapsedSnapshot,
    getSidebarServerSnapshot,
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const toggleCollapse = useCallback(() => {
    setSidebarCollapsedStorage(!getSidebarCollapsedSnapshot());
  }, []);

  const handleLogout = useCallback(async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
      setMobileMenuOpen(false);
      router.replace("/dang-nhap");
    } finally {
      setIsLoggingOut(false);
    }
  }, [isLoggingOut, logout, router]);

  const currentTitle = getCurrentSectionLabel(pathname);

  return (
    <div className="admin-scope min-h-screen bg-admin-canvas text-admin-ink">
      <a
        href="#admin-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-90 focus:rounded-lg focus:bg-admin-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Bỏ qua thanh điều hướng, tới nội dung chính
      </a>

      <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-3 border-b border-admin-border bg-admin-surface px-4 lg:hidden">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-expanded={mobileMenuOpen}
            aria-controls="admin-mobile-drawer"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-admin-border-control-surface bg-admin-surface px-3 text-sm font-semibold text-admin-ink hover:bg-admin-surface-muted"
          >
            <MenuIcon className="h-5 w-5" />
            <span>Menu</span>
          </button>
          <div className="flex min-w-0 items-center gap-2">
            <Image
              src="/images/header/logo-icon.png"
              alt="STEM Lab"
              width={742}
              height={782}
              className="h-7 w-auto shrink-0"
            />
            <span className="truncate text-sm font-bold text-admin-ink">
              {currentTitle}
            </span>
          </div>
        </div>

        <Link
          href="/"
          className="hidden min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg border border-admin-border px-3 text-xs font-semibold text-admin-ink-secondary hover:bg-admin-surface-muted sm:inline-flex"
        >
          <ExternalSiteIcon className="h-3.5 w-3.5" />
          <span>Trang học sinh</span>
        </Link>
      </header>

      <div className="flex min-h-[calc(100vh-3.5rem)] lg:min-h-screen">
        <aside
          aria-label="Thanh điều hướng quản trị"
          className={`hidden shrink-0 flex-col border-r border-admin-border bg-admin-surface lg:sticky lg:top-0 lg:flex lg:h-screen ${
            collapsed ? "w-[76px]" : "w-[256px]"
          }`}
        >
          <div
            className={`flex h-16 shrink-0 items-center border-b border-admin-border px-3 ${
              collapsed ? "justify-center" : "justify-between"
            }`}
          >
            {!collapsed && (
              <Link
                href="/admin"
                aria-label="Trang tổng quan STEM Lab Admin"
                className="flex min-w-0 items-center gap-2 rounded-lg px-1 py-1"
              >
                <Image
                  src="/images/header/logo-icon.png"
                  alt="STEM Lab Icon"
                  width={742}
                  height={782}
                  className="h-8 w-auto shrink-0"
                />
                <div className="min-w-0">
                  <Image
                    src="/images/header/logo-text.png"
                    alt="STEM Lab"
                    width={1774}
                    height={312}
                    className="h-4 w-auto"
                  />
                  <span className="mt-0.5 block text-[11px] font-semibold text-admin-primary-hover">
                    Quản trị nội dung
                  </span>
                </div>
              </Link>
            )}

            <button
              type="button"
              onClick={toggleCollapse}
              aria-expanded={!collapsed}
              aria-label={
                collapsed
                  ? "Mở rộng thanh điều hướng"
                  : "Thu gọn thanh điều hướng"
              }
              title={
                collapsed
                  ? "Mở rộng thanh điều hướng"
                  : "Thu gọn thanh điều hướng"
              }
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-admin-border text-admin-ink-secondary transition-colors hover:bg-admin-surface-muted hover:text-admin-ink"
            >
              {collapsed ? (
                <SidebarExpandIcon className="h-4 w-4" />
              ) : (
                <SidebarCollapseIcon className="h-4 w-4" />
              )}
            </button>
          </div>

          <SidebarNavList pathname={pathname} collapsed={collapsed} />

          <SidebarFooter
            user={user}
            collapsed={collapsed}
            isLoggingOut={isLoggingOut}
            onLogout={handleLogout}
          />
        </aside>

        <main
          id="admin-main-content"
          tabIndex={-1}
          className="min-w-0 flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-7"
        >
          <div className="mx-auto w-full max-w-[1440px]">{children}</div>
        </main>
      </div>

      <AdminDrawer
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        title="STEM Lab Quản trị"
        side="left"
        widthClass="max-w-[300px]"
      >
        <div id="admin-mobile-drawer" className="-mx-5 -my-4 flex min-h-full flex-col">
          <SidebarNavList
            pathname={pathname}
            collapsed={false}
            onNavigate={() => setMobileMenuOpen(false)}
          />
          <SidebarFooter
            user={user}
            collapsed={false}
            isLoggingOut={isLoggingOut}
            onLogout={handleLogout}
            onNavigate={() => setMobileMenuOpen(false)}
          />
        </div>
      </AdminDrawer>
    </div>
  );
}
