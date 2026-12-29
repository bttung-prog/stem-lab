"use client";

import { useId } from "react";

function roundToStep(value, step) {
  const decimals = String(step).includes(".")
    ? String(step).split(".")[1].length
    : 0;
  return Number(value.toFixed(decimals));
}

export default function ParamSlider({
  label,
  symbol,
  value,
  min = 0,
  max = 100,
  step = 1,
  unit = "",
  onChange,
  formatValue,
  forbiddenValue,
  forbiddenHint,
  hint,
  disabled = false,
  showSteppers = true,
  className = "",
}) {
  const inputId = useId();

  const applyValue = (rawNext) => {
    const clamped = Math.min(max, Math.max(min, roundToStep(rawNext, step)));
    if (
      forbiddenValue !== undefined &&
      Math.abs(clamped - forbiddenValue) < step / 2
    ) {
      const direction = rawNext >= value ? 1 : -1;
      const nudged = roundToStep(clamped + direction * step, step);
      if (nudged >= min && nudged <= max) {
        onChange?.(nudged);
      }
      return;
    }
    onChange?.(clamped);
  };

  const displayValue = formatValue ? formatValue(value) : String(value);
  const isNearForbidden =
    forbiddenValue !== undefined &&
    Math.abs(value - forbiddenValue) <= step + 1e-9;

  return (
    <div
      className={`rounded-xl border border-border/80 bg-background/70 p-3 ${className}`}
    >
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="text-xs font-semibold text-text-primary sm:text-sm"
        >
          {label}
          {symbol && (
            <span className="ml-1 font-mono text-xs font-bold text-primary-dark">
              ({symbol})
            </span>
          )}
        </label>

        <span className="shrink-0 rounded-lg border border-primary/20 bg-surface px-2.5 py-0.5 font-mono text-xs font-bold text-primary-dark shadow-2xs">
          {displayValue}
          {unit ? ` ${unit}` : ""}
        </span>
      </div>

      <div className="mt-2.5 flex items-center gap-2">
        {showSteppers && (
          <button
            type="button"
            disabled={disabled || value <= min}
            onClick={() => applyValue(value - step)}
            aria-label={`Giảm ${label}`}
            className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border bg-surface text-sm font-bold text-text-secondary transition-colors hover:border-primary/40 hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
          >
            −
          </button>
        )}

        <input
          id={inputId}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={disabled}
          onChange={(e) => applyValue(Number(e.target.value))}
          className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-primary disabled:cursor-not-allowed disabled:opacity-50"
        />

        {showSteppers && (
          <button
            type="button"
            disabled={disabled || value >= max}
            onClick={() => applyValue(value + step)}
            aria-label={`Tăng ${label}`}
            className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border bg-surface text-sm font-bold text-text-secondary transition-colors hover:border-primary/40 hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
          >
            +
          </button>
        )}
      </div>

      <div className="mt-1 flex items-center justify-between text-[11px] text-text-muted">
        <span>
          {min}
          {unit ? ` ${unit}` : ""}
        </span>
        <span>
          {max}
          {unit ? ` ${unit}` : ""}
        </span>
      </div>

      {hint && (
        <p className="mt-1.5 text-[11px] leading-relaxed text-text-muted">
          {hint}
        </p>
      )}

      {isNearForbidden && forbiddenHint && (
        <p className="mt-1 text-[11px] font-medium text-amber-700">
          {forbiddenHint}
        </p>
      )}
    </div>
  );
}
