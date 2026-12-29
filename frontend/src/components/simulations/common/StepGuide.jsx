"use client";

export default function StepGuide({
  title = "Hướng dẫn thực hiện",
  steps = [],
  currentStep = 0,
  completedSteps = [],
  onSelectStep,
  className = "",
}) {
  if (!Array.isArray(steps) || steps.length === 0) return null;

  const completedSet = new Set(completedSteps);

  return (
    <div
      className={`rounded-2xl border border-border/80 bg-surface p-4 shadow-xs ${className}`}
    >
      <h3 className="text-xs font-bold uppercase tracking-wide text-text-primary sm:text-sm">
        {title}
      </h3>

      <ol className="mt-3 space-y-2">
        {steps.map((step, index) => {
          const isCompleted = completedSet.has(index);
          const isCurrent = index === currentStep;
          const text = typeof step === "string" ? step : step.text;
          const stepTitle = typeof step === "string" ? null : step.title;

          const itemContent = (
            <div className="flex items-start gap-2.5">
              <span
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                  isCompleted
                    ? "bg-primary text-white"
                    : isCurrent
                      ? "bg-primary-light text-primary-dark ring-2 ring-primary/30"
                      : "bg-slate-100 text-text-muted"
                }`}
              >
                {isCompleted ? "✓" : index + 1}
              </span>
              <div className="min-w-0 flex-1 text-left">
                {stepTitle && (
                  <p className="text-xs font-bold text-text-primary">
                    {stepTitle}
                  </p>
                )}
                <p
                  className={`text-xs leading-relaxed ${
                    isCurrent
                      ? "font-medium text-text-primary"
                      : "text-text-secondary"
                  }`}
                >
                  {text}
                </p>
              </div>
            </div>
          );

          return (
            <li key={stepTitle || text || index}>
              {onSelectStep ? (
                <button
                  type="button"
                  onClick={() => onSelectStep(index)}
                  className={`w-full cursor-pointer rounded-xl border px-3 py-2 transition-colors ${
                    isCurrent
                      ? "border-primary/40 bg-secondary-light/70"
                      : "border-transparent bg-background/60 hover:border-border hover:bg-background"
                  }`}
                >
                  {itemContent}
                </button>
              ) : (
                <div
                  className={`rounded-xl border px-3 py-2 ${
                    isCurrent
                      ? "border-primary/40 bg-secondary-light/70"
                      : "border-transparent bg-background/60"
                  }`}
                >
                  {itemContent}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
