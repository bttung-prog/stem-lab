import { StemIcon } from "@/components/icons/FeatureIcons";
import { ArrowRightIcon, CheckIcon } from "@/components/icons/UiIcons";
import { PROBLEM_SOLUTIONS } from "@/constants/home";

export default function ProblemSolutionSection() {
  return (
    <section
      aria-labelledby="problem-solution-heading"
      className="border-t border-border/60 bg-surface py-10 sm:py-12 lg:py-14"
    >
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        {/* Tiêu đề */}
        <div className="mx-auto max-w-3xl text-center">
          <h2
            id="problem-solution-heading"
            className="text-xl font-extrabold tracking-tight text-text-primary sm:text-2xl lg:text-3xl"
          >
            Từ khó khăn đến trải nghiệm{" "}
            <span className="text-primary">học tập tốt hơn</span>
          </h2>

          <div className="mt-3 flex items-center justify-center gap-3">
            <span
              aria-hidden="true"
              className="hidden h-px w-10 bg-border sm:block"
            />
            <p className="text-xs font-medium text-text-muted sm:text-sm">
              STEMLAB giúp việc khám phá Khoa học tự nhiên trở nên trực quan và
              chủ động hơn
            </p>
            <span
              aria-hidden="true"
              className="hidden h-px w-10 bg-border sm:block"
            />
          </div>
        </div>

        {/* Nhãn 2 cột trên desktop */}
        <div className="mt-8 hidden grid-cols-[1fr_2.25rem_1fr] items-center gap-4 px-1 md:grid">
          <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-text-secondary">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-full bg-rose-500"
            />
            Vấn đề hiện nay
          </div>
          <div aria-hidden="true" />
          <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-primary-dark">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-full bg-primary"
            />
            STEMLAB giải quyết bằng
          </div>
        </div>

        {/* Các hàng đối xứng: Vấn đề -> Mũi tên -> Giải pháp */}
        <div className="mt-6 space-y-4 md:mt-3.5 md:space-y-3.5">
          {PROBLEM_SOLUTIONS.map((row) => (
            <div
              key={row.id}
              className="group grid grid-cols-1 items-center gap-2 md:grid-cols-[1fr_2.25rem_1fr] md:gap-4"
            >
              {/* Thẻ Vấn đề */}
              <div className="flex h-full items-center gap-3.5 rounded-2xl border border-border bg-background/80 px-4 py-3.5 transition-colors duration-200 group-hover:border-rose-200 sm:px-5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-500">
                  <StemIcon name={row.problem.icon} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-text-primary sm:text-base">
                    {row.problem.title}
                  </h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-text-muted sm:text-sm">
                    {row.problem.description}
                  </p>
                </div>
              </div>

              {/* Mũi tên chuyển tiếp ở giữa */}
              <div className="flex justify-center">
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-white shadow-xs md:h-9 md:w-9"
                >
                  <ArrowRightIcon
                    className="h-4 w-4 rotate-90 md:rotate-0"
                    strokeWidth={2.5}
                  />
                </span>
              </div>

              {/* Thẻ Giải pháp */}
              <div className="flex h-full items-center gap-3.5 rounded-2xl border border-primary/35 bg-surface px-4 py-3.5 shadow-2xs transition-colors duration-200 group-hover:border-primary/60 group-hover:bg-secondary-light/50 sm:px-5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">
                  <StemIcon name={row.solution.icon} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-primary-dark sm:text-base">
                    {row.solution.title}
                  </h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-text-secondary sm:text-sm">
                    {row.solution.description}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Thanh kết luận phía dưới */}
        <div className="mx-auto mt-7 flex max-w-3xl items-center gap-3.5 rounded-2xl border border-primary/25 bg-secondary-light px-5 py-4 sm:px-6">
          <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-white shadow-xs"
          >
            <CheckIcon className="h-4 w-4" strokeWidth={2.5} />
          </span>
          <p className="text-xs leading-relaxed text-text-secondary sm:text-sm">
            <strong className="font-bold text-primary-dark">
              Khám phá khoa học theo cách hoàn toàn mới!
            </strong>{" "}
            Cùng <strong className="font-semibold text-primary">STEMLAB</strong>{" "}
            biến kiến thức khoa học thành những trải nghiệm thú vị.
          </p>
        </div>
      </div>
    </section>
  );
}
