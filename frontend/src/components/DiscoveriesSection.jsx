import Image from "next/image";
import { DISCOVERIES } from "@/constants/home";

export default function DiscoveriesSection() {
  return (
    <section
      aria-labelledby="discoveries-heading"
      className="relative overflow-hidden border-t border-border/60 bg-background pt-10 pb-14 sm:pt-12 sm:pb-16 lg:pt-14 lg:pb-20"
    >
      {/* Họa tiết khoa học trang trí mờ ở hai bên */}
      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        className="pointer-events-none absolute left-10 top-14 hidden h-20 w-20 text-primary/15 lg:block"
      >
        <ellipse cx="50" cy="50" rx="36" ry="14" transform="rotate(30 50 50)" />
        <ellipse
          cx="50"
          cy="50"
          rx="36"
          ry="14"
          transform="rotate(-30 50 50)"
        />
        <ellipse cx="50" cy="50" rx="36" ry="14" transform="rotate(90 50 50)" />
        <circle cx="50" cy="50" r="4" fill="currentColor" />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 80 80"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        className="pointer-events-none absolute right-14 top-16 hidden h-16 w-16 text-primary/15 lg:block"
      >
        <path d="M18 62C18 32 42 16 64 16c0 24-16 46-46 46Z" />
        <path d="M18 62 48 32" />
      </svg>

      <div className="relative mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        {/* Phần tiêu đề */}
        <div className="mx-auto max-w-3xl text-center">
          <h2
            id="discoveries-heading"
            className="text-xl font-extrabold tracking-tight text-text-primary sm:text-2xl lg:text-3xl"
          >
            Có những điều kỳ diệu đang chờ bạn khám phá!
          </h2>

          <p className="mx-auto mt-3 max-w-2xl text-xs leading-relaxed text-text-muted sm:text-sm">
            Từ những bí ẩn trong vũ trụ đến thế giới tí hon quanh ta, hãy cùng{" "}
            <span className="font-semibold text-primary">STEMLAB </span>
            tìm hiểu nhé!
          </p>
        </div>

        {/* Lưới 2x2 thẻ khám phá */}
        <div className="mx-auto mt-8 grid max-w-3xl grid-cols-1 gap-5 sm:auto-rows-fr sm:grid-cols-2">
          {DISCOVERIES.map((item) => (
            <div key={item.id} className="group h-full">
              <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-border/80 bg-surface shadow-sm transition-[transform,box-shadow] duration-200 group-hover:-translate-y-1 group-hover:shadow-md">
                {/* Ảnh minh họa trên nền pastel dịu */}
                <div
                  className={`flex h-36 w-full items-center justify-center overflow-hidden bg-linear-to-b px-5 pt-2.5 pb-1 sm:h-40 ${item.bannerClass}`}
                >
                  <Image
                    src={item.image}
                    alt={item.title}
                    width={2048}
                    height={2048}
                    loading="eager"
                    sizes="(min-width: 640px) 340px, 90vw"
                    className="h-full w-auto object-contain mix-blend-multiply transition-transform duration-300 group-hover:scale-105"
                  />
                </div>

                {/* Nội dung thẻ */}
                <div className="flex flex-1 flex-col px-5 pb-5 pt-3">
                  <span
                    className={`w-fit rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${item.categoryClass}`}
                  >
                    {item.category}
                  </span>

                  <h3 className="mt-2.5 text-sm font-bold text-text-primary sm:text-base">
                    {item.title}
                  </h3>

                  <p className="mt-1 text-xs leading-relaxed text-text-muted sm:text-sm">
                    {item.subtitle}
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
