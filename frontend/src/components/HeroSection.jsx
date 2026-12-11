import Image from "next/image";
import { HERO_FEATURES } from "@/constants/home";

export default function HeroSection() {
  return (
    <section
      id="hero-section"
      className="relative overflow-hidden bg-linear-to-br from-secondary-light via-surface to-[#fefce8]"
    >
      {/* Vệt màu trang trí bằng radial-gradient (nhẹ GPU hơn blur-3xl) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_8%_12%,rgba(134,239,172,0.28),transparent_42%),radial-gradient(circle_at_92%_92%,rgba(250,204,21,0.22),transparent_45%)]"
      />

      <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pt-6 pb-10 sm:px-6 md:pt-8 md:pb-12 lg:grid-cols-2 lg:gap-8 lg:px-8 lg:pt-8 lg:pb-14">
        {/* Nội dung bên trái */}
        <div className="text-center lg:text-left">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-orange/40 bg-surface px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-accent-orange shadow-xs sm:text-sm">
            <span aria-hidden="true">✨</span>
            Phòng thí nghiệm STEM ảo cho học sinh THCS
          </span>

          <h1 className="mt-6 text-3xl font-black uppercase leading-tight tracking-tight text-text-primary sm:text-4xl xl:text-5xl">
            Thực hành <span className="text-accent-orange">STEM</span>
            <br />
            <span className="text-primary">không giới hạn</span>
            <br />
            dễ dàng ngay tại nhà
          </h1>

          <p className="mt-6 text-lg font-semibold text-text-primary sm:text-xl">
            Tự tay làm thí nghiệm STEM
            <br className="hidden sm:block" /> bằng mô phỏng kéo thả trực quan.
          </p>

          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-text-muted sm:text-base lg:mx-0">
            Khám phá thế giới khoa học qua các thí nghiệm ảo sinh động và bám
            sát chương trình của BGD. Dành cho học sinh từ Lớp 6 đến Lớp 9.
          </p>

          <ul className="mt-8 flex flex-wrap justify-center gap-2.5 lg:justify-start">
            {HERO_FEATURES.map((f) => (
              <li
                key={f.label}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium sm:text-sm ${f.className}`}
              >
                <span aria-hidden="true">{f.icon}</span>
                {f.label}
              </li>
            ))}
          </ul>
        </div>

        {/* Ảnh minh họa bên phải */}
        <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
          <Image
            src="/images/hero_section/hero-section.png"
            alt="Mô phỏng phòng thí nghiệm STEM ảo với các môn Vật lý, Hóa học, Sinh học và Toán học"
            width={2336}
            height={1752}
            preload={true}
            sizes="(min-width: 1280px) 640px, (min-width: 1024px) 50vw, 100vw"
            className="h-auto w-full rounded-3xl"
          />
        </div>
      </div>
    </section>
  );
}
