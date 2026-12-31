"use client";

import { useEffect, useId, useRef } from "react";
import {
  AlertIcon,
  CheckCircleIcon,
  CloseIcon,
  LockIcon,
  ShieldIcon,
} from "@/components/icons/AdminIcons";

export function getInitials(fullname, username) {
  const source = String(fullname || username || "AD").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function formatIndex(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return "00";
  return String(num).padStart(2, "0");
}

export function formatDateTimeVi(value) {
  if (!value) return "Chưa có";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Chưa có";
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function formatShortDateVi(dateStr) {
  if (!dateStr) return "";
  const parts = String(dateStr).split("-");
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}`;
  }
  return String(dateStr);
}

export function formatScore(value) {
  if (value === null || value === undefined || value === "") {
    return "Chưa có";
  }
  const num = Number(value);
  if (!Number.isFinite(num)) return "Chưa có";
  return `${num.toFixed(2).replace(/\.00$/, "")}/10`;
}

export function formatPercent(value) {
  if (value === null || value === undefined || value === "") {
    return "Chưa có";
  }
  const num = Number(value);
  if (!Number.isFinite(num)) return "Chưa có";
  return `${num.toFixed(1).replace(/\.0$/, "")}%`;
}

const BUTTON_VARIANTS = {
  primary:
    "bg-admin-primary text-white border border-admin-primary hover:bg-admin-primary-hover active:bg-admin-primary-deep",
  secondary:
    "bg-admin-surface text-admin-ink border border-admin-border-control-surface hover:bg-admin-surface-muted active:bg-admin-border",
  danger:
    "bg-admin-danger text-white border border-admin-danger hover:bg-red-800 active:bg-red-900",
  "danger-outline":
    "bg-admin-surface text-admin-danger-text border border-red-300 hover:bg-admin-danger-bg active:bg-red-100",
  ghost:
    "bg-transparent text-admin-ink-secondary border border-transparent hover:bg-admin-surface-muted active:bg-admin-border",
};

const BUTTON_SIZES = {
  md: "min-h-[44px] sm:min-h-[38px] px-4 py-2 text-sm",
  sm: "min-h-[44px] sm:min-h-[34px] px-3 py-1.5 text-sm sm:text-xs",
  icon: "min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] p-2",
};

export function AdminButton({
  variant = "secondary",
  size = "md",
  type = "button",
  className = "",
  children,
  ...props
}) {
  return (
    <button
      type={type}
      className={`inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-colors duration-150 disabled:opacity-55 ${BUTTON_VARIANTS[variant] || BUTTON_VARIANTS.secondary} ${BUTTON_SIZES[size] || BUTTON_SIZES.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

const STATUS_STYLES = {
  published: {
    label: "Đã xuất bản",
    classes: "border-emerald-300 bg-admin-primary-tint text-admin-primary-deep",
    icon: "check",
  },
  draft: {
    label: "Bản nháp",
    classes: "border-orange-300 bg-admin-accent-bg text-admin-accent-text",
    icon: "alert",
  },
  active: {
    label: "Hoạt động",
    classes: "border-emerald-300 bg-admin-primary-tint text-admin-primary-deep",
    icon: "check",
  },
  inactive: {
    label: "Bị khóa",
    classes: "border-red-300 bg-admin-danger-bg text-admin-danger-text",
    icon: "lock",
  },
  passed: {
    label: "Đạt",
    classes: "border-emerald-300 bg-admin-primary-tint text-admin-primary-deep",
    icon: "check",
  },
  failed: {
    label: "Chưa đạt",
    classes: "border-orange-300 bg-admin-accent-bg text-admin-accent-text",
    icon: "alert",
  },
  admin: {
    label: "Quản trị viên",
    classes: "border-emerald-300 bg-admin-primary-subtle text-admin-primary-hover",
    icon: "shield",
  },
  student: {
    label: "Học sinh",
    classes: "border-admin-border bg-admin-surface-muted text-admin-ink-secondary",
    icon: "none",
  },
};

export function StatusBadge({ status, label, className = "" }) {
  const preset = STATUS_STYLES[status] || STATUS_STYLES.student;
  const text = label || preset.label;

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-semibold ${preset.classes} ${className}`}
    >
      {preset.icon === "check" && <CheckCircleIcon className="h-3.5 w-3.5 shrink-0" />}
      {preset.icon === "alert" && <AlertIcon className="h-3.5 w-3.5 shrink-0" />}
      {preset.icon === "lock" && <LockIcon className="h-3.5 w-3.5 shrink-0" />}
      {preset.icon === "shield" && <ShieldIcon className="h-3.5 w-3.5 shrink-0" />}
      <span>{text}</span>
    </span>
  );
}

// Identity motif mirroring the 3 real backend LessonProgress stages
export function ThreeStageProgress({
  theoryRead = false,
  simulationCompleted = false,
  quizCompleted = false,
  progressPercent = 0,
}) {
  const stages = [
    { key: "theory", label: "Lý thuyết", done: Boolean(theoryRead) },
    { key: "sim", label: "Mô phỏng", done: Boolean(simulationCompleted) },
    { key: "quiz", label: "Quiz", done: Boolean(quizCompleted) },
  ];

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5" aria-hidden="true">
        {stages.map((stage) => (
          <div
            key={stage.key}
            className={`h-2 flex-1 rounded-sm border ${
              stage.done
                ? "border-admin-primary bg-admin-primary"
                : "border-admin-border bg-admin-surface-muted"
            }`}
          />
        ))}
        <span className="ml-1 w-9 text-right text-xs font-semibold text-admin-ink tabular-nums">
          {progressPercent}%
        </span>
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-admin-ink-muted">
        {stages.map((stage) => (
          <span
            key={stage.key}
            className={stage.done ? "font-medium text-admin-primary-hover" : ""}
          >
            {stage.done ? "Đã xong: " : "Chưa xong: "}
            {stage.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export function AdminPageHeader({ title, breadcrumb, actions }) {
  return (
    <header className="mb-6 flex flex-col gap-4 border-b border-admin-border pb-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        {breadcrumb && (
          <div className="mb-1.5 text-xs font-medium text-admin-ink-muted">
            {breadcrumb}
          </div>
        )}
        <h1 className="text-[clamp(1.375rem,1.15rem+0.8vw,1.75rem)] leading-tight font-bold tracking-[-0.015em] text-admin-ink">
          {title}
        </h1>
      </div>
      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          {actions}
        </div>
      )}
    </header>
  );
}

export function AdminNotice({ tone = "success", message, onDismiss }) {
  if (!message) return null;
  const isError = tone === "error";

  return (
    <div
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
      className={`mb-5 flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${
        isError
          ? "border-red-300 bg-admin-danger-bg text-admin-danger-text"
          : "border-emerald-300 bg-admin-primary-subtle text-admin-primary-deep"
      }`}
    >
      <div className="flex min-w-0 items-start gap-2.5">
        {isError ? (
          <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
        ) : (
          <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
        )}
        <p className="min-w-0 break-words font-medium">{message}</p>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Đóng thông báo"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md hover:bg-black/5"
        >
          <CloseIcon className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

export function AdminErrorState({ title = "Không thể tải dữ liệu", message, onRetry }) {
  return (
    <section
      role="alert"
      className="rounded-xl border border-red-300 bg-admin-danger-bg p-6"
    >
      <div className="flex items-start gap-3">
        <AlertIcon className="mt-0.5 h-5 w-5 shrink-0 text-admin-danger-text" />
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-bold text-admin-danger-text">{title}</h2>
          <p className="mt-1 text-sm text-admin-ink-secondary">
            {message || "Đã xảy ra lỗi khi kết nối máy chủ. Vui lòng thử lại."}
          </p>
          {onRetry && (
            <div className="mt-4">
              <AdminButton variant="secondary" onClick={onRetry}>
                Thử lại
              </AdminButton>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function AdminEmptyState({ title, description, action }) {
  return (
    <section className="rounded-xl border border-admin-border bg-admin-surface px-6 py-10 text-center">
      <h2 className="text-base font-bold text-admin-ink">{title}</h2>
      {description && (
        <p className="mx-auto mt-1.5 max-w-md text-sm text-admin-ink-muted">
          {description}
        </p>
      )}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </section>
  );
}

export function AdminTableSkeleton({
  rows = 5,
  columns = 5,
  label = "Đang tải dữ liệu...",
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="overflow-hidden rounded-xl border border-admin-border bg-admin-surface"
    >
      <div className="border-b border-admin-border bg-admin-surface-muted px-4 py-3 text-xs font-medium text-admin-ink-muted">
        {label}
      </div>
      <div className="divide-y divide-admin-border">
        {Array.from({ length: rows }, (_, rowIndex) => (
          <div
            key={`skeleton-row-${rowIndex}`}
            className="grid gap-4 px-4 py-4"
            style={{
              gridTemplateColumns: `repeat(${Math.min(columns, 5)}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({ length: Math.min(columns, 5) }, (_, colIndex) => (
              <div
                key={`skeleton-cell-${rowIndex}-${colIndex}`}
                className="h-4 animate-pulse rounded bg-admin-surface-muted"
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminPagination({ pagination, onPageChange, isLoading = false }) {
  if (!pagination || pagination.total === 0) return null;
  const { current_page: currentPage, last_page: lastPage, total, per_page: perPage } =
    pagination;

  const from = (currentPage - 1) * perPage + 1;
  const to = Math.min(currentPage * perPage, total);

  return (
    <nav
      aria-label="Phân trang"
      className="mt-4 flex flex-col items-start justify-between gap-3 rounded-xl border border-admin-border bg-admin-surface px-4 py-3 sm:flex-row sm:items-center"
    >
      <p className="text-sm text-admin-ink-muted tabular-nums">
        Hiển thị <span className="font-semibold text-admin-ink">{from}</span> đến{" "}
        <span className="font-semibold text-admin-ink">{to}</span> trong tổng số{" "}
        <span className="font-semibold text-admin-ink">{total}</span> bản ghi
      </p>
      <div className="flex items-center gap-2">
        <AdminButton
          variant="secondary"
          size="sm"
          disabled={isLoading || currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
        >
          Trang trước
        </AdminButton>
        <span className="px-2 text-sm font-medium text-admin-ink tabular-nums">
          Trang {currentPage} / {lastPage}
        </span>
        <AdminButton
          variant="secondary"
          size="sm"
          disabled={isLoading || currentPage >= lastPage}
          onClick={() => onPageChange(currentPage + 1)}
        >
          Trang sau
        </AdminButton>
      </div>
    </nav>
  );
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function useOverlayFocusTrap(open, containerRef, onClose) {
  useEffect(() => {
    if (!open) return undefined;

    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const node = containerRef.current;
    const focusFirst = () => {
      if (!node) return;
      const focusables = node.querySelectorAll(FOCUSABLE_SELECTOR);
      if (focusables.length > 0) {
        focusables[0].focus();
      } else {
        node.focus();
      }
    };

    const timerId = window.requestAnimationFrame(focusFirst);

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== "Tab" || !node) return;
      const focusables = Array.from(node.querySelectorAll(FOCUSABLE_SELECTOR));
      if (focusables.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.cancelAnimationFrame(timerId);
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus();
      }
    };
  }, [open, containerRef, onClose]);
}

export function AdminModal({
  open,
  onClose,
  title,
  description,
  maxWidth = "max-w-lg",
  children,
  footer,
}) {
  const titleId = useId();
  const panelRef = useRef(null);

  useOverlayFocusTrap(open, panelRef, onClose);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-80 flex items-center justify-center bg-slate-900/45 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`flex max-h-[90dvh] w-full flex-col rounded-xl border border-admin-border bg-admin-surface shadow-[0_20px_48px_-12px_rgba(15,23,42,0.22)] ${maxWidth}`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-admin-border px-5 py-4">
          <div className="min-w-0">
            <h2 id={titleId} className="text-base font-bold text-admin-ink">
              {title}
            </h2>
            {description && (
              <p className="mt-1 text-sm text-admin-ink-muted">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-admin-ink-muted hover:bg-admin-surface-muted hover:text-admin-ink sm:h-9 sm:w-9"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-4">{children}</div>

        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-admin-border bg-admin-surface-muted/60 px-5 py-3.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function AdminDrawer({
  open,
  onClose,
  title,
  description,
  side = "right",
  widthClass = "max-w-xl",
  children,
  footer,
}) {
  const titleId = useId();
  const panelRef = useRef(null);

  useOverlayFocusTrap(open, panelRef, onClose);

  if (!open) return null;

  const isLeft = side === "left";

  return (
    <div
      className={`fixed inset-0 z-80 flex bg-slate-900/45 ${
        isLeft ? "justify-start" : "justify-end"
      }`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`flex h-full w-full flex-col bg-admin-surface shadow-[0_20px_48px_-12px_rgba(15,23,42,0.22)] ${
          isLeft ? "border-r" : "border-l"
        } border-admin-border ${widthClass}`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-admin-border px-5 py-4">
          <div className="min-w-0">
            <h2 id={titleId} className="text-base font-bold text-admin-ink">
              {title}
            </h2>
            {description && (
              <p className="mt-0.5 text-sm text-admin-ink-muted">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng chi tiết"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-admin-ink-muted hover:bg-admin-surface-muted hover:text-admin-ink sm:h-9 sm:w-9"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>

        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-admin-border bg-admin-surface-muted/60 px-5 py-3.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function AdminConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = "Xác nhận",
  cancelLabel = "Hủy",
  tone = "danger",
  isSubmitting = false,
  errorMessage = "",
}) {
  return (
    <AdminModal
      open={open}
      onClose={isSubmitting ? () => {} : onClose}
      title={title}
      maxWidth="max-w-md"
      footer={
        <>
          <AdminButton
            variant="secondary"
            disabled={isSubmitting}
            onClick={onClose}
          >
            {cancelLabel}
          </AdminButton>
          <AdminButton
            variant={tone === "danger" ? "danger" : "primary"}
            disabled={isSubmitting}
            onClick={onConfirm}
          >
            {isSubmitting ? "Đang xử lý..." : confirmLabel}
          </AdminButton>
        </>
      }
    >
      <p className="text-sm leading-relaxed text-admin-ink-secondary">{message}</p>
      {errorMessage && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-red-300 bg-admin-danger-bg px-3.5 py-2.5 text-sm text-admin-danger-text"
        >
          {errorMessage}
        </div>
      )}
    </AdminModal>
  );
}

export const ADMIN_INPUT_CLASS =
  "w-full min-h-[44px] sm:min-h-[38px] rounded-lg border border-admin-border-control-surface bg-admin-surface px-3 py-2 text-base sm:text-sm text-admin-ink placeholder:text-admin-ink-muted focus:border-admin-primary disabled:bg-admin-surface-muted disabled:text-admin-ink-muted";

export const ADMIN_LABEL_CLASS =
  "mb-1.5 block text-sm font-medium text-admin-ink";
