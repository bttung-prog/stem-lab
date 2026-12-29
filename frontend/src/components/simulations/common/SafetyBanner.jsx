"use client";

const VARIANT_STYLES = {
  warning: {
    wrap: "border-amber-200 bg-amber-50/90 text-amber-900",
    icon: "text-amber-600",
    defaultTitle: "Lưu ý an toàn & giới hạn khoa học",
  },
  danger: {
    wrap: "border-rose-200 bg-rose-50/95 text-rose-900",
    icon: "text-rose-600",
    defaultTitle: "Cảnh báo thao tác không an toàn",
  },
  info: {
    wrap: "border-sky-200 bg-sky-50/90 text-sky-900",
    icon: "text-sky-600",
    defaultTitle: "Ghi chú khoa học",
  },
};

export default function SafetyBanner({
  variant = "warning",
  title,
  message,
  children,
  className = "",
}) {
  const content = children ?? message;
  if (!content) return null;

  const style = VARIANT_STYLES[variant] || VARIANT_STYLES.warning;
  const resolvedTitle = title || style.defaultTitle;

  return (
    <div
      role={variant === "danger" ? "alert" : "note"}
      className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-xs leading-relaxed ${style.wrap} ${className}`}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`mt-0.5 h-4 w-4 shrink-0 ${style.icon}`}
        aria-hidden="true"
      >
        {variant === "info" ? (
          <>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 16v-4" />
            <path d="M12 8h.01" />
          </>
        ) : (
          <>
            <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
            <path d="M12 9v4" />
            <path d="M12 17h.01" />
          </>
        )}
      </svg>

      <div className="min-w-0 flex-1">
        <p className="font-bold">{resolvedTitle}</p>
        <div className="mt-0.5 opacity-95">{content}</div>
      </div>
    </div>
  );
}
