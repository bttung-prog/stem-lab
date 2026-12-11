import { PROBLEM_SOLUTIONS } from "@/constants/home";

function ItemIcon({ name }) {
  const props = {
    xmlns: "http://www.w3.org/2000/svg",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    className: "h-5 w-5",
    "aria-hidden": true,
  };

  switch (name) {
    case "book-x":
      return (
        <svg {...props}>
          <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20" />
          <path d="m14.5 7-5 5" />
          <path d="m9.5 7 5 5" />
        </svg>
      );
    case "monitor-play":
      return (
        <svg {...props}>
          <rect width="20" height="14" x="2" y="3" rx="2" />
          <path d="M8 21h8" />
          <path d="M12 17v4" />
          <polygon
            points="10 7.5 15 10 10 12.5 10 7.5"
            fill="currentColor"
            stroke="none"
          />
        </svg>
      );
    case "flask":
      return (
        <svg {...props}>
          <path d="M9 3h6" />
          <path d="M10 3v5.6a2 2 0 0 1-.4 1.2L5.2 16a3 3 0 0 0 2.4 4.8h8.8a3 3 0 0 0 2.4-4.8l-4.4-6.2a2 2 0 0 1-.4-1.2V3" />
          <path d="M7.5 15h9" />
        </svg>
      );
    case "pointer":
      return (
        <svg {...props}>
          <path d="M14 4.1 12 6" />
          <path d="m5.1 8-2.9-.8" />
          <path d="m6 12-1.9 2" />
          <path d="M7.2 2.2 8 5.1" />
          <path d="M9.037 9.69a.498.498 0 0 1 .653-.653l11 4.5a.5.5 0 0 1-.074.949l-4.349 1.041a1 1 0 0 0-.74.739l-1.04 4.35a.5.5 0 0 1-.95.074z" />
        </svg>
      );
    case "eye-off":
      return (
        <svg {...props}>
          <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" />
          <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />
          <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />
          <path d="m2 2 20 20" />
        </svg>
      );
    case "scan-eye":
      return (
        <svg {...props}>
          <path d="M3 7V5a2 2 0 0 1 2-2h2" />
          <path d="M17 3h2a2 2 0 0 1 2 2v2" />
          <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
          <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
          <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
          <path d="M18.944 12.33a1 1 0 0 0 0-.66 7.5 7.5 0 0 0-13.888 0 1 1 0 0 0 0 .66 7.5 7.5 0 0 0 13.888 0" />
        </svg>
      );
    case "book-open":
      return (
        <svg {...props}>
          <path d="M12 7v14" />
          <path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" />
        </svg>
      );
    case "lightbulb":
    default:
      return (
        <svg {...props}>
          <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" />
          <path d="M9 18h6" />
          <path d="M10 22h4" />
        </svg>
      );
  }
}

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
            className="text-xl font-extrabold uppercase tracking-tight text-text-primary sm:text-2xl lg:text-3xl"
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
              chủ động hơn.
            </p>
            <span
              aria-hidden="true"
              className="hidden h-px w-10 bg-border sm:block"
            />
          </div>
        </div>

        {/* Nhãn 2 cột trên desktop */}
        <div className="mt-8 hidden grid-cols-[1fr_2.25rem_1fr] items-center gap-4 px-1 md:grid">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-text-secondary">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-full bg-rose-500"
            />
            Vấn đề hiện nay
          </div>
          <div aria-hidden="true" />
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary-dark">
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
                  <ItemIcon name={row.problem.icon} />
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
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-4 w-4 rotate-90 md:rotate-0"
                  >
                    <path d="M5 12h14" />
                    <path d="m12 5 7 7-7 7" />
                  </svg>
                </span>
              </div>

              {/* Thẻ Giải pháp */}
              <div className="flex h-full items-center gap-3.5 rounded-2xl border border-primary/35 bg-surface px-4 py-3.5 shadow-2xs transition-colors duration-200 group-hover:border-primary/60 group-hover:bg-secondary-light/50 sm:px-5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">
                  <ItemIcon name={row.solution.icon} />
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
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
            >
              <path d="M20 6 9 17l-5-5" />
            </svg>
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
