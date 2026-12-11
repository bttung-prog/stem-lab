import Link from "next/link";
import { GRADE_PROGRAMS } from "@/constants/home";

function GradeIcon({ name }) {
  const props = {
    xmlns: "http://www.w3.org/2000/svg",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.75",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    className: "h-10 w-10",
    "aria-hidden": true,
  };

  switch (name) {
    case "leaf":
      return (
        <svg {...props}>
          <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
          <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
        </svg>
      );
    case "atom":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="1" fill="currentColor" />
          <path d="M20.2 20.2c2.04-2.03.02-7.36-4.5-11.9-4.54-4.52-9.87-6.54-11.9-4.5-2.04 2.03-.02 7.36 4.5 11.9 4.54 4.52 9.87 6.54 11.9 4.5Z" />
          <path d="M15.7 15.7c4.52-4.54 6.54-9.87 4.5-11.9-2.03-2.04-7.36-.02-11.9 4.5-4.52 4.54-6.54 9.87-4.5 11.9 2.03 2.04 7.36.02 11.9-4.5Z" />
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
    case "dna":
    default:
      return (
        <svg {...props}>
          <path d="M2 15c6.667-6 13.333 0 20-6" />
          <path d="M9 22c1.798-1.998 2.518-3.995 2.807-5.993" />
          <path d="M15 2c-1.798 1.998-2.518 3.995-2.807 5.993" />
          <path d="m17 6-2.5-2.5" />
          <path d="m14 8-1-1" />
          <path d="m7 18 2.5 2.5" />
          <path d="m3.5 14.5.5.5" />
          <path d="m20 9 .5.5" />
          <path d="m6.5 12.5 1 1" />
          <path d="m16.5 10.5 1 1" />
          <path d="m10 16 1.5 1.5" />
        </svg>
      );
  }
}

export default function GradesSection() {
  return (
    <section
      aria-labelledby="grades-heading"
      className="border-t border-border/60 bg-surface py-10 sm:py-12 lg:py-16"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Tiêu đề */}
        <div className="mx-auto max-w-3xl text-center">
          <h2
            id="grades-heading"
            className="text-xl font-extrabold uppercase tracking-tight text-text-primary sm:text-2xl lg:text-3xl"
          >
            Khám phá chương trình theo{" "}
            <span className="text-primary">lớp học</span>
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-xs leading-relaxed text-text-muted sm:text-sm">
            Chọn lớp học của bạn để bắt đầu trải nghiệm các thí nghiệm Khoa học
            tự nhiên bám sát chương trình THCS.
          </p>
        </div>

        {/* Lưới 4 thẻ lớp học */}
        <div className="mt-8 grid auto-rows-fr grid-cols-1 gap-5 sm:grid-cols-2 lg:mt-10 lg:grid-cols-4">
          {GRADE_PROGRAMS.map((item) => (
            <div key={item.grade} className="group h-full">
              <article
                className={`flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-sm transition-[transform,box-shadow,border-color] duration-200 group-hover:-translate-y-1 group-hover:shadow-md ${item.borderClass}`}
              >
                {/* Phần đầu: số lớp + icon */}
                <div
                  className={`flex items-center justify-between bg-linear-to-br px-5 py-5 ${item.headerClass}`}
                >
                  <span
                    className={`flex h-14 w-14 items-center justify-center rounded-2xl text-3xl font-black shadow-sm ${item.badgeClass}`}
                  >
                    {item.grade}
                  </span>
                  <span className={item.iconClass}>
                    <GradeIcon name={item.icon} />
                  </span>
                </div>

                {/* Phần thân */}
                <div className="flex flex-1 flex-col px-5 pb-5 pt-4">
                  <h3 className="text-lg font-extrabold text-text-primary">
                    Lớp {item.grade}
                  </h3>
                  <p className="mt-0.5 text-sm text-text-muted">
                    {item.subtitle}
                  </p>

                  <ul className="mt-4 flex flex-wrap gap-1.5">
                    {item.topics.map((topic) => (
                      <li
                        key={topic}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${item.tagClass}`}
                      >
                        {topic}
                      </li>
                    ))}
                  </ul>

                  {/* Nút luôn nằm thẳng hàng ở đáy */}
                  <div className="mt-auto pt-5">
                    <Link
                      href={`/lop-${item.grade}`}
                      className={`flex w-full items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors ${item.buttonClass}`}
                    >
                      Khám phá ngay
                      <span aria-hidden="true">→</span>
                    </Link>
                  </div>
                </div>
              </article>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
