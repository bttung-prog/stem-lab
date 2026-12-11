import Image from "next/image";
import { BENEFITS } from "@/constants/home";

export default function BenefitsSection() {
  return (
    <section
      aria-labelledby="benefits-heading"
      className="relative overflow-hidden bg-background pt-8 pb-12 sm:pt-10 sm:pb-14 lg:pt-10 lg:pb-16"
    >
      {/* Họa tiết khoa học trang trí mờ ở nền */}
      <svg
        aria-hidden="true"
        viewBox="0 0 120 120"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        className="pointer-events-none absolute left-10 top-10 hidden h-24 w-24 text-text-muted/15 lg:block"
      >
        <circle cx="24" cy="48" r="7" />
        <circle cx="62" cy="26" r="7" />
        <circle cx="92" cy="54" r="7" />
        <path d="M30 44 56 30M68 31 86 49" />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 80 120"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        className="pointer-events-none absolute right-12 top-12 hidden h-24 w-16 text-text-muted/15 lg:block"
      >
        <path d="M28 16h24M34 16v30l-18 42a8 8 0 0 0 7.4 11h33.2a8 8 0 0 0 7.4-11L46 46V16" />
        <path d="M23 76h34" />
      </svg>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Phần tiêu đề */}
        <div className="mx-auto max-w-3xl text-center">
          <h2
            id="benefits-heading"
            className="mt-4 text-xl font-extrabold uppercase tracking-tight text-text-primary sm:text-2xl lg:text-3xl"
          >
            Những lợi ích các em nhận được khi sử dụng{" "}
            <span className="text-primary">STEMLAB</span>
          </h2>

          <p className="mx-auto mt-3 max-w-2xl text-xs leading-relaxed text-text-muted sm:text-sm">
            STEMLAB mang đến trải nghiệm học tập khoa học trực quan, sinh động
            và thú vị, giúp học sinh chủ động khám phá kiến thức thông qua các
            thí nghiệm mô phỏng.
          </p>
        </div>

        {/* Lưới 6 thẻ lợi ích */}
        <div className="mt-10 grid grid-cols-1 gap-6 sm:mt-12 sm:grid-cols-2 lg:grid-cols-3">
          {BENEFITS.map((item) => (
            <div key={item.number} className="group h-full">
              <article className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-border/80 bg-surface shadow-sm transition-[transform,box-shadow] duration-200 group-hover:-translate-y-1 group-hover:shadow-md">
                {/* Viền xanh trên cùng */}
                <div className="h-1.5 w-full bg-primary" />

                <div className="flex flex-1 flex-col px-6 pb-6 pt-5">
                  {/* Ảnh minh họa */}
                  <div className="mx-auto flex h-36 w-full items-center justify-center overflow-hidden">
                    <Image
                      src={item.image}
                      alt={item.title}
                      width={2048}
                      height={2048}
                      loading="eager"
                      sizes="(min-width: 1024px) 220px, 180px"
                      className="h-44 w-44 object-contain transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>

                  {/* Nội dung */}
                  <h3 className="mt-3 text-base font-bold text-text-primary sm:text-lg">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-text-muted">
                    {item.description}
                  </p>
                </div>
              </article>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
