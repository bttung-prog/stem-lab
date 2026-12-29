"use client";

const TONE_STYLES = {
  default: {
    wrap: "border-border/80 bg-surface",
    value: "text-text-primary",
    symbol: "bg-slate-100 text-slate-700",
  },
  primary: {
    wrap: "border-emerald-200 bg-secondary-light/70",
    value: "text-primary-dark",
    symbol: "bg-primary-light text-primary-dark",
  },
  sky: {
    wrap: "border-sky-200 bg-sky-50/70",
    value: "text-sky-800",
    symbol: "bg-sky-100 text-sky-800",
  },
  orange: {
    wrap: "border-orange-200 bg-orange-50/70",
    value: "text-orange-800",
    symbol: "bg-orange-100 text-orange-800",
  },
  violet: {
    wrap: "border-violet-200 bg-violet-50/70",
    value: "text-violet-800",
    symbol: "bg-violet-100 text-violet-800",
  },
  rose: {
    wrap: "border-rose-200 bg-rose-50/70",
    value: "text-rose-800",
    symbol: "bg-rose-100 text-rose-800",
  },
};

export function MetricCard({
  label,
  symbol,
  value,
  unit = "",
  subtext,
  tone = "default",
  className = "",
}) {
  const style = TONE_STYLES[tone] || TONE_STYLES.default;

  return (
    <div
      className={`rounded-xl border px-3.5 py-2.5 shadow-2xs ${style.wrap} ${className}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-text-muted sm:text-xs">
          {label}
        </span>
        {symbol && (
          <span
            className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] font-bold ${style.symbol}`}
          >
            {symbol}
          </span>
        )}
      </div>

      <p
        className={`mt-1 font-mono text-base font-extrabold tracking-tight sm:text-lg ${style.value}`}
      >
        {value}
        {unit && (
          <span className="ml-1 text-xs font-semibold opacity-80">{unit}</span>
        )}
      </p>

      {subtext && (
        <p className="mt-0.5 text-[11px] leading-snug text-text-muted">
          {subtext}
        </p>
      )}
    </div>
  );
}

const GRID_COLS = {
  2: "grid-cols-2",
  3: "grid-cols-2 sm:grid-cols-3",
  4: "grid-cols-2 lg:grid-cols-4",
};

export function MetricGrid({ children, columns = 3, className = "" }) {
  const colsClass = GRID_COLS[columns] || GRID_COLS[3];
  return (
    <div className={`grid gap-2.5 ${colsClass} ${className}`}>{children}</div>
  );
}

export default MetricCard;
