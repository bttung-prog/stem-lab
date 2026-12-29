"use client";

import { useMemo } from "react";
import Link from "next/link";
import ActivityTabs from "./ActivityTabs";
import SafetyBanner from "./SafetyBanner";
import { useSimulationContext } from "./SimulationContext";
import StepGuide from "./StepGuide";

const SINGLE_ACTIVITY_ID = "__main__";

function shortActivityName(act, index) {
  const raw =
    act?.shortTitle || act?.title || act?.label || `Thí nghiệm ${index + 1}`;
  return raw
    .replace(/^Hoạt động\s*\d+\s*[:.-]\s*/i, "")
    .replace(/^\d+\s*[.:-]\s*/, "")
    .trim();
}

function formatPercent(doneCount, totalCount) {
  const total = Math.max(1, Number(totalCount) || 1);
  const done = Math.min(total, Math.max(0, Number(doneCount) || 0));
  if (done >= total) return 100;
  return Math.round((done / total) * 1000) / 10;
}

export default function SimulationShell({
  experimentId: propExperimentId,
  title,
  subtitle,
  badge,
  backHref,
  backLabel = "Quay lại danh sách bài học",
  embedded = true,
  activities,
  activeActivityId,
  onActivityChange,
  isRunning,
  onToggleRun,
  onRecord,
  recordLabel = "Ghi số liệu",
  onReset,
  resetLabel = "Đặt lại",
  headerActions,
  stageClassName = "",
  metrics,
  controlsTitle = "Bảng điều khiển tham số",
  controls,
  steps,
  currentStep = 0,
  completedSteps = [],
  onSelectStep,
  safetyNote,
  safetyVariant = "warning",
  bottomPanel,
  children,
}) {
  const simCtx = useSimulationContext();
  const resolvedExperimentId =
    propExperimentId || simCtx?.experiment?.id || null;

  const isAuthenticated = Boolean(simCtx?.isAuthenticated);
  const canSaveProgress = Boolean(simCtx?.canSaveProgress);
  const serverSimCompleted = Boolean(simCtx?.serverSimCompleted);
  const isPracticingAgain = Boolean(simCtx?.isPracticingAgain);
  const isSavingProgress = Boolean(simCtx?.isSavingProgress);

  const normalizedActivities = useMemo(() => {
    if (Array.isArray(activities) && activities.length > 0) {
      return activities;
    }
    return [
      {
        id: SINGLE_ACTIVITY_ID,
        title: title || "Thí nghiệm mô phỏng",
      },
    ];
  }, [activities, title]);

  const hasMultipleActivities =
    Array.isArray(activities) && activities.length > 1;

  const allActivityIds = useMemo(
    () => normalizedActivities.map((act) => act.id),
    [normalizedActivities],
  );

  const currentActivityIndex = useMemo(() => {
    if (!hasMultipleActivities) return 0;
    const foundIdx = normalizedActivities.findIndex(
      (act) => act.id === activeActivityId,
    );
    return foundIdx >= 0 ? foundIdx : 0;
  }, [hasMultipleActivities, normalizedActivities, activeActivityId]);

  const currentActivity = normalizedActivities[currentActivityIndex];
  const prevActivity =
    currentActivityIndex > 0
      ? normalizedActivities[currentActivityIndex - 1]
      : null;
  const nextActivity =
    currentActivityIndex < normalizedActivities.length - 1
      ? normalizedActivities[currentActivityIndex + 1]
      : null;

  const rawLocalCompletedIds = simCtx?.localCompletedIds;
  const completedIds = useMemo(() => {
    if (!canSaveProgress) return [];
    if (serverSimCompleted && !isPracticingAgain) {
      return allActivityIds;
    }
    const raw = Array.isArray(rawLocalCompletedIds) ? rawLocalCompletedIds : [];
    return allActivityIds.filter((id) => raw.includes(id));
  }, [
    canSaveProgress,
    serverSimCompleted,
    isPracticingAgain,
    allActivityIds,
    rawLocalCompletedIds,
  ]);

  const totalCount = allActivityIds.length;
  const completedCount = completedIds.length;
  const isAllLocalCompleted = completedCount >= totalCount && totalCount > 0;
  const percent = formatPercent(completedCount, totalCount);

  const isCurrentActivityDone = completedIds.includes(currentActivity.id);

  // Cách 1: Bấm "Ghi số liệu" thành công -> nếu đã đăng nhập & lưu được tiến độ thì đánh dấu hoạt động hiện tại
  const handleWrappedRecord = () => {
    if (!onRecord) return;
    const result = onRecord();
    if (result !== false && canSaveProgress) {
      simCtx?.onMarkActivityDone?.(currentActivity.id, allActivityIds);
    }
  };

  // Cách 2: Bấm nút hoàn thành -> đánh dấu xanh (khi đã đăng nhập) & nhảy sang thí nghiệm kế tiếp
  const handleCompleteCurrentAndAdvance = () => {
    if (canSaveProgress) {
      simCtx?.onMarkActivityDone?.(currentActivity.id, allActivityIds);
    }
    if (nextActivity && onActivityChange) {
      onActivityChange(nextActivity.id);
    }
  };

  const handleToggleCurrentDone = () => {
    if (!canSaveProgress) return;
    // Khi đã hoàn thành trên DB và không ở chế độ thực hành lại thì giữ nguyên ✓ xanh (không bỏ tick)
    if (serverSimCompleted && !isPracticingAgain) return;
    simCtx?.onToggleActivityDone?.(currentActivity.id, allActivityIds);
  };

  const handleResetProgress = () => {
    if (!canSaveProgress) return;
    simCtx?.onResetLocalProgress?.();
    if (hasMultipleActivities && onActivityChange) {
      onActivityChange(normalizedActivities[0].id);
    }
  };

  return (
    <div
      className={
        embedded
          ? "overflow-hidden rounded-2xl border border-border/85 bg-surface shadow-xs"
          : "mx-auto max-w-7xl overflow-hidden rounded-2xl border border-border/85 bg-surface shadow-xs"
      }
    >
      {/* ===== 1. THANH TIÊU ĐỀ KHUNG PHÒNG THÍ NGHIỆM ẢO ===== */}
      <div className="flex flex-col gap-3 border-b border-border/70 bg-background px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {!embedded && backHref && (
              <Link
                href={backHref}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-semibold text-text-secondary transition-colors hover:border-primary/40 hover:text-primary"
              >
                ← {backLabel}
              </Link>
            )}
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-primary-dark">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              Phòng thí nghiệm ảo
            </span>
            {badge && (
              <span className="rounded-full bg-primary-light px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-primary-dark">
                {badge}
              </span>
            )}
          </div>

          <h2 className="mt-1 text-base font-extrabold tracking-tight text-text-primary sm:text-lg">
            {title}
          </h2>

          {subtitle && (
            <p className="mt-0.5 text-xs leading-relaxed text-text-muted">
              {subtitle}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
          {onRecord && (
            <button
              type="button"
              onClick={handleWrappedRecord}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-primary/30 bg-secondary-light px-3.5 py-2 text-xs font-semibold text-primary-dark transition-colors hover:bg-primary hover:text-white sm:text-sm"
            >
              ＋ {recordLabel}
            </button>
          )}

          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-text-secondary transition-colors hover:border-slate-300 hover:bg-background hover:text-text-primary sm:text-sm"
            >
              ↺ {resetLabel}
            </button>
          )}

          {headerActions}
        </div>
      </div>

      {/* ===== 2. THANH TIẾN TRÌNH TRÊN CÙNG & STEPPER TUẦN TỰ ===== */}
      <div className="border-b border-border/70 bg-surface px-4 py-3.5 sm:px-5">
        {canSaveProgress ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wide text-text-primary">
                  Tiến trình mô phỏng:
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                    isAllLocalCompleted
                      ? "bg-emerald-600 text-white"
                      : completedCount > 0
                        ? "bg-primary-light text-primary-dark"
                        : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {completedCount}/{totalCount} thí nghiệm • {percent}%
                </span>
                {serverSimCompleted && isPracticingAgain && (
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                    ✓ Đã lưu hoàn thành trên hệ thống (đang thực hành lại)
                  </span>
                )}
                {isSavingProgress && (
                  <span className="text-[11px] font-medium text-text-muted">
                    Đang lưu...
                  </span>
                )}
              </div>

              {(completedCount > 0 || serverSimCompleted) && (
                <button
                  type="button"
                  onClick={handleResetProgress}
                  className="cursor-pointer text-[11px] font-semibold text-text-muted underline decoration-slate-300 underline-offset-2 transition-colors hover:text-rose-600"
                >
                  Làm lại tiến trình
                </button>
              )}
            </div>

            {/* Thanh progress bar chia vạch theo số lượng mô phỏng N */}
            <div className="relative mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200/80">
              <div
                className={`h-full rounded-full transition-[width] duration-300 ${
                  isAllLocalCompleted ? "bg-emerald-600" : "bg-primary"
                }`}
                style={{ width: `${percent}%` }}
              />
              {totalCount > 1 &&
                Array.from({ length: totalCount - 1 }, (_, idx) => {
                  const leftPct = ((idx + 1) / totalCount) * 100;
                  return (
                    <span
                      key={idx}
                      aria-hidden="true"
                      style={{ left: `${leftPct}%` }}
                      className="pointer-events-none absolute top-0 h-full w-0.5 bg-white/80"
                    />
                  );
                })}
            </div>
          </>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
            <span>
              Bạn đang trải nghiệm mô phỏng ở chế độ khách.{" "}
              <Link
                href="/dang-nhap"
                className="font-bold text-primary underline underline-offset-2 hover:text-primary-hover"
              >
                Đăng nhập
              </Link>{" "}
              để lưu tiến độ thực hành.
            </span>
          </div>
        )}

        {/* Stepper chọn hoạt động theo thứ tự 1 -> 2 -> ... -> N */}
        {hasMultipleActivities && (
          <ActivityTabs
            activities={normalizedActivities}
            activeId={currentActivity.id}
            onChange={onActivityChange}
            completedIds={completedIds}
            className="mt-3.5"
          />
        )}
      </div>

      {/* ===== 3. KHÔNG GIAN MÔ PHỎNG CHÍNH (2 CỘT: SÂN KHẤU | ĐIỀU KHIỂN) ===== */}
      <div className="space-y-5 p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            {/* Vùng sân khấu Canvas / SVG / 3D */}
            <div
              className={`relative overflow-hidden rounded-2xl border border-border/80 bg-background/50 p-4 shadow-2xs sm:p-5 ${stageClassName}`}
            >
              {children}
            </div>

            {/* Các thẻ chỉ số đo trực tiếp */}
            {metrics}

            {/* Bảng số liệu hoặc biểu đồ phía dưới sân khấu */}
            {bottomPanel}
          </div>

          <aside className="space-y-4 lg:col-span-4">
            {controls && (
              <div className="rounded-2xl border border-border/80 bg-background/60 p-4 shadow-2xs">
                <h3 className="text-xs font-bold uppercase tracking-wide text-text-primary sm:text-sm">
                  {controlsTitle}
                </h3>
                <div className="mt-3 space-y-3">{controls}</div>
              </div>
            )}

            {onToggleRun && (
              <div className="rounded-2xl border border-border/80 bg-surface p-3.5 shadow-2xs">
                <button
                  type="button"
                  onClick={onToggleRun}
                  className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-all sm:text-sm ${
                    isRunning
                      ? "bg-accent-orange hover:bg-orange-600"
                      : "bg-primary hover:bg-primary-hover active:scale-[0.99]"
                  }`}
                >
                  {isRunning ? "⏸ Tạm dừng mô phỏng" : "▶ Chạy mô phỏng"}
                </button>
              </div>
            )}

            {Array.isArray(steps) && steps.length > 0 && (
              <StepGuide
                steps={steps}
                currentStep={currentStep}
                completedSteps={completedSteps}
                onSelectStep={onSelectStep}
              />
            )}

            {safetyNote && (
              <SafetyBanner variant={safetyVariant} message={safetyNote} />
            )}
          </aside>
        </div>

        {/* Thanh hoàn thành thí nghiệm hiện tại & nhảy sang thí nghiệm sau (nằm dưới cùng) */}
        {resolvedExperimentId && (canSaveProgress || hasMultipleActivities) && (
          <div
            className={`flex flex-col gap-3 rounded-2xl border px-4 py-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between ${
              isCurrentActivityDone
                ? "border-emerald-200 bg-emerald-50/75"
                : "border-slate-200 bg-slate-50/80"
            }`}
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold transition-colors ${
                    isCurrentActivityDone
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-300 text-slate-700"
                  }`}
                >
                  {isCurrentActivityDone ? "✓" : currentActivityIndex + 1}
                </span>
                <span className="text-xs font-extrabold text-text-primary sm:text-sm">
                  {hasMultipleActivities
                    ? `Thí nghiệm ${currentActivityIndex + 1}/${totalCount}: ${shortActivityName(currentActivity, currentActivityIndex)}`
                    : "Trạng thái thực hành mô phỏng"}
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-text-secondary sm:text-xs">
                {!canSaveProgress
                  ? !isAuthenticated
                    ? "Đăng nhập để đánh dấu và lưu tiến độ thí nghiệm."
                    : "Chuyển qua lại giữa các hoạt động để trải nghiệm mô phỏng."
                  : isCurrentActivityDone
                    ? "Đã hoàn thành thí nghiệm này."
                    : onRecord
                      ? `Thực hành và bấm "＋ ${recordLabel}" hoặc nhấn nút hoàn thành bên cạnh để chuyển tiếp.`
                      : "Thực hành trên mô phỏng rồi nhấn hoàn thành để chuyển sang phần tiếp theo."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
              {prevActivity && onActivityChange && (
                <button
                  type="button"
                  onClick={() => onActivityChange(prevActivity.id)}
                  className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
                >
                  ← Thí nghiệm trước
                </button>
              )}

              {canSaveProgress ? (
                !isCurrentActivityDone ? (
                  <button
                    type="button"
                    disabled={isSavingProgress}
                    onClick={handleCompleteCurrentAndAdvance}
                    className="cursor-pointer rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-2xs transition-all hover:border-emerald-600 hover:bg-emerald-600 hover:text-white active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {nextActivity
                      ? `✓ Hoàn thành & Sang thí nghiệm ${currentActivityIndex + 2} →`
                      : "✓ Hoàn thành thí nghiệm"}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={serverSimCompleted && !isPracticingAgain}
                      onClick={handleToggleCurrentDone}
                      className={`rounded-xl border border-emerald-600 bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-2xs transition-colors ${
                        serverSimCompleted && !isPracticingAgain
                          ? "cursor-default opacity-95"
                          : "cursor-pointer hover:bg-emerald-700"
                      }`}
                    >
                      ✓ Đã hoàn thành
                    </button>

                    {nextActivity && onActivityChange && (
                      <button
                        type="button"
                        onClick={() => onActivityChange(nextActivity.id)}
                        className="cursor-pointer rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition-colors hover:border-primary hover:bg-primary hover:text-white"
                      >
                        Sang thí nghiệm {currentActivityIndex + 2} →
                      </button>
                    )}
                  </>
                )
              ) : (
                nextActivity &&
                onActivityChange && (
                  <button
                    type="button"
                    onClick={() => onActivityChange(nextActivity.id)}
                    className="cursor-pointer rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition-colors hover:border-primary hover:bg-primary hover:text-white"
                  >
                    Sang thí nghiệm {currentActivityIndex + 2} →
                  </button>
                )
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
