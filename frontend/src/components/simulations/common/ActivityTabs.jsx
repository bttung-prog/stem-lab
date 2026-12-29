"use client";

function cleanActivityLabel(act) {
  const raw = act?.shortTitle || act?.title || act?.label || "Mô phỏng";
  return raw
    .replace(/^Hoạt động\s*\d+\s*[:.-]\s*/i, "")
    .replace(/^\d+\s*[.:-]\s*/, "")
    .trim();
}

export default function ActivityTabs({
  activities = [],
  activeId,
  onChange,
  completedIds = [],
  showDescription = true,
  className = "",
}) {
  if (!Array.isArray(activities) || activities.length === 0) return null;

  const activeActivity =
    activities.find((act) => act.id === activeId) || activities[0];

  const gridColsClass =
    activities.length >= 4
      ? "sm:grid-cols-2 xl:grid-cols-4"
      : activities.length === 3
        ? "sm:grid-cols-3"
        : activities.length === 2
          ? "sm:grid-cols-2"
          : "grid-cols-1";

  return (
    <div className={`space-y-3 ${className}`}>
      <div
        role="tablist"
        aria-label="Chuỗi hoạt động thí nghiệm theo thứ tự"
        className={`grid grid-cols-1 gap-2.5 ${gridColsClass}`}
      >
        {activities.map((act, index) => {
          const isActive = act.id === activeActivity.id;
          const isDone = completedIds.includes(act.id);
          const cleanLabel = cleanActivityLabel(act);

          return (
            <button
              key={act.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange?.(act.id)}
              className={`group relative flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-left transition-all ${
                isDone
                  ? isActive
                    ? "border-emerald-500 bg-emerald-50/90 shadow-xs ring-2 ring-emerald-500/20"
                    : "border-emerald-300 bg-emerald-50/60 hover:border-emerald-400 hover:bg-emerald-50"
                  : isActive
                    ? "border-slate-400 bg-white shadow-xs ring-2 ring-slate-200"
                    : "border-border bg-surface hover:border-slate-300 hover:bg-background"
              }`}
            >
              {/* Số thứ tự hoặc dấu tích hoàn thành */}
              <span
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-extrabold transition-colors ${
                  isDone
                    ? "bg-emerald-600 text-white"
                    : isActive
                      ? "bg-slate-800 text-white"
                      : "bg-slate-200 text-slate-600 group-hover:bg-slate-300"
                }`}
              >
                {isDone ? "✓" : index + 1}
              </span>

              <div className="min-w-0 flex-1">
                <span
                  className={`block text-[11px] font-bold uppercase tracking-wide ${
                    isDone
                      ? "text-emerald-700"
                      : isActive
                        ? "text-slate-700"
                        : "text-text-muted"
                  }`}
                >
                  Thí nghiệm {index + 1}
                </span>

                <p
                  className={`mt-0.5 line-clamp-2 text-xs font-bold leading-snug sm:text-[13px] ${
                    isDone ? "text-emerald-950" : "text-text-primary"
                  }`}
                >
                  {cleanLabel}
                </p>

                <p
                  className={`mt-1 text-[11px] font-medium ${
                    isDone
                      ? "text-emerald-700"
                      : isActive
                        ? "text-slate-600"
                        : "text-text-muted"
                  }`}
                >
                  {isDone
                    ? "Đã hoàn thành"
                    : isActive
                      ? "Đang thực hành..."
                      : "Chưa hoàn thành"}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {showDescription && activeActivity?.description && (
        <div className="rounded-xl border border-border/80 bg-slate-50 px-4 py-2.5 text-xs leading-relaxed text-text-secondary sm:text-sm">
          <span className="font-bold text-text-primary">
            {activeActivity.title || activeActivity.label}:{" "}
          </span>
          {activeActivity.description}
        </div>
      )}
    </div>
  );
}
