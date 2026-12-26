import { StemIcon } from "@/components/icons/FeatureIcons";
import { AtomCoreDecoration } from "@/components/icons/ScienceDecorations";
import { PLATFORM_FEATURES } from "@/constants/home";

function FeatureCard({ item }) {
  const isLeft = item.side === "left";

  return (
    <div className="group relative h-full">
      <article
        className={`relative flex h-full flex-col items-center justify-center rounded-2xl border-2 bg-surface px-5 pt-8 pb-5 text-center shadow-sm transition-[transform,box-shadow,border-color] duration-200 group-hover:-translate-y-1 group-hover:shadow-md sm:min-h-44 ${item.borderClass}`}
      >
        {/* Icon tròn nổi ở cạnh trên */}
        <span
          className={`absolute -top-6 left-1/2 flex h-12 w-12 -translate-x-1/2 items-center justify-center rounded-full shadow-sm ring-4 ring-surface ${item.badgeClass}`}
        >
          <StemIcon name={item.icon} fallback="quiz-badge" />
        </span>

        {/* Chấm kết nối về trung tâm trên desktop */}
        <span
          aria-hidden="true"
          className={`absolute top-1/2 hidden h-3 w-3 -translate-y-1/2 rounded-full ring-4 lg:block ${item.dotClass} ${
            isLeft ? "-right-1.5" : "-left-1.5"
          }`}
        />

        <h3
          className={`text-sm font-extrabold tracking-tight sm:text-base ${item.titleClass}`}
        >
          {item.title}
        </h3>

        <p className="mt-2 text-xs leading-relaxed text-text-muted sm:text-sm">
          {item.description}
        </p>
      </article>
    </div>
  );
}

export default function FeaturesSection() {
  const leftFeatures = PLATFORM_FEATURES.filter((f) => f.side === "left");
  const rightFeatures = PLATFORM_FEATURES.filter((f) => f.side === "right");

  return (
    <section
      aria-labelledby="features-heading"
      className="relative overflow-hidden border-t border-border/60 bg-surface py-10 sm:py-12 lg:py-16"
    >
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Phần tiêu đề */}
        <div className="mx-auto max-w-3xl text-center">
          <h2
            id="features-heading"
            className="text-xl font-extrabold tracking-tight text-text-primary sm:text-2xl lg:text-3xl"
          >
            Khám phá những{" "}
            <span className="text-primary">tính năng nổi bật</span>
          </h2>

          <p className="mx-auto mt-3 max-w-2xl text-xs leading-relaxed text-text-muted sm:text-sm">
            Kết nối công nghệ - Nâng tầm tri thức
          </p>
        </div>

        {/* Sơ đồ trung tâm & 4 thẻ tính năng */}
        <div className="relative mt-10 lg:mt-14">
          {/* Vòng quỹ đạo & đường nối nét đứt trên desktop */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1000 420"
            fill="none"
            className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block"
            preserveAspectRatio="none"
          >
            {/* 4 đường nét đứt nối từ trung tâm ra 4 thẻ */}
            <line
              x1="315"
              y1="95"
              x2="435"
              y2="165"
              stroke="#34d399"
              strokeWidth="2"
              strokeDasharray="5 5"
            />
            <line
              x1="685"
              y1="95"
              x2="565"
              y2="165"
              stroke="#fbbf24"
              strokeWidth="2"
              strokeDasharray="5 5"
            />
            <line
              x1="315"
              y1="325"
              x2="435"
              y2="255"
              stroke="#a78bfa"
              strokeWidth="2"
              strokeDasharray="5 5"
            />
            <line
              x1="685"
              y1="325"
              x2="565"
              y2="255"
              stroke="#fb7185"
              strokeWidth="2"
              strokeDasharray="5 5"
            />
          </svg>

          <div className="relative grid grid-cols-1 items-center gap-y-12 lg:grid-cols-[minmax(0,300px)_1fr_minmax(0,300px)] lg:gap-x-8">
            {/* Trung tâm STEMLAB (lên đầu trên mobile, ở giữa trên desktop) */}
            <div className="order-1 flex flex-col items-center justify-center lg:order-2">
              <div className="relative flex items-center justify-center">
                {/* Vòng quỹ đạo nét đứt ngoài */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute h-72 w-72 rounded-full border border-dashed border-primary/25 sm:h-80 sm:w-80"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute h-60 w-60 rounded-full border border-dashed border-primary/35 sm:h-64 sm:w-64"
                />

                {/* Vòng tròn trung tâm */}
                <div className="relative flex h-48 w-48 items-center justify-center rounded-full bg-surface p-2.5 shadow-lg ring-1 ring-border sm:h-52 sm:w-52">
                  <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-full bg-linear-to-br from-emerald-500 via-primary to-teal-800 text-white shadow-inner">
                    {/* Họa tiết nguyên tử mờ bên trong lõi */}
                    <AtomCoreDecoration className="pointer-events-none absolute inset-0 h-full w-full text-white/20" />

                    <span className="relative text-2xl font-black tracking-wider drop-shadow-xs sm:text-3xl">
                      STEMLAB
                    </span>
                    <span className="relative mt-1 text-[10px] font-medium uppercase tracking-widest text-emerald-100">
                      THCS • Lớp 6 – 9
                    </span>
                  </div>
                </div>
              </div>

              {/* Nhãn phía dưới vòng tròn */}
              <span className="relative z-10 -mt-3 rounded-full bg-primary-dark px-4 py-1.5 text-[11px] font-bold tracking-wider text-white shadow-sm">
                Phòng thí nghiệm tương tác ảo
              </span>
            </div>

            {/* 4 thẻ xếp đúng thứ tự 1 -> 2 -> 3 -> 4 trên mobile & tablet */}
            <div className="order-2 grid grid-cols-1 gap-x-5 gap-y-10 sm:auto-rows-fr sm:grid-cols-2 lg:hidden">
              {PLATFORM_FEATURES.map((item) => (
                <FeatureCard key={item.id} item={item} />
              ))}
            </div>

            {/* 2 thẻ bên trái (1, 3) trên desktop */}
            <div className="hidden lg:order-1 lg:grid lg:grid-cols-1 lg:gap-y-12">
              {leftFeatures.map((item) => (
                <FeatureCard key={item.id} item={item} />
              ))}
            </div>

            {/* 2 thẻ bên phải (2, 4) trên desktop */}
            <div className="hidden lg:order-3 lg:grid lg:grid-cols-1 lg:gap-y-12">
              {rightFeatures.map((item) => (
                <FeatureCard key={item.id} item={item} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
