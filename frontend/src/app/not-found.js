import Link from "next/link";

export const metadata = {
  title: "404 - Không tìm thấy trang | STEM Lab",
  description: "Trang bạn đang tìm kiếm không tồn tại trên STEM Lab.",
};

function StemFlaskIllustration() {
  return (
    <svg
      viewBox="0 0 180 140"
      fill="none"
      className="mx-auto h-32 w-auto sm:h-36"
      aria-hidden="true"
    >
      {/* Vòng quỹ đạo nguyên tử mờ phía sau */}
      <ellipse
        cx="90"
        cy="72"
        rx="68"
        ry="24"
        transform="rotate(-18 90 72)"
        stroke="#86efac"
        strokeWidth="2"
        strokeDasharray="5 5"
      />
      <ellipse
        cx="90"
        cy="72"
        rx="68"
        ry="24"
        transform="rotate(18 90 72)"
        stroke="#bbf7d0"
        strokeWidth="2"
      />

      {/* Các hạt electron nhỏ */}
      <circle cx="34" cy="54" r="4" fill="#16a34a" />
      <circle cx="148" cy="88" r="4" fill="#f97316" />
      <circle cx="136" cy="44" r="3" fill="#facc15" />

      {/* Bình tam giác thí nghiệm (Erlenmeyer flask) */}
      <path
        d="M76 26h28M80 26v24l-26 48a10 10 0 0 0 8.8 14.8h54.4A10 10 0 0 0 126 98l-26-48V26"
        stroke="#166534"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="#ffffff"
      />

      {/* Dung dịch xanh lá bên trong bình */}
      <path
        d="M64.5 79h51l10.5 19a10 10 0 0 1-8.8 14.8H62.8A10 10 0 0 1 54 98l10.5-19Z"
        fill="#dcfce7"
      />
      <path
        d="M64.5 79c8 4 17-4 25.5 0s17.5 4 25.5 0"
        stroke="#16a34a"
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      {/* Bọt khí nổi lên */}
      <circle cx="80" cy="95" r="3.5" fill="#16a34a" fillOpacity="0.65" />
      <circle cx="96" cy="89" r="2.5" fill="#16a34a" fillOpacity="0.5" />
      <circle cx="104" cy="99" r="3" fill="#16a34a" fillOpacity="0.7" />
      <circle cx="89" cy="64" r="2.5" fill="#86efac" />
      <circle cx="95" cy="54" r="2" fill="#86efac" />
    </svg>
  );
}

export default function NotFound() {
  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#f8fafc] px-4 py-12 sm:px-6">
      {/* Nền ánh xanh lá nhẹ đồng bộ trang đăng nhập */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -top-28 -right-24 h-96 w-96 rounded-full bg-emerald-200/45 blur-3xl sm:h-[30rem] sm:w-[30rem]" />
        <div className="absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-green-200/45 blur-3xl sm:h-[28rem] sm:w-[28rem]" />
      </div>

      <main className="relative z-10 w-full max-w-lg text-center">
        {/* Minh họa STEM */}
        <div>
          <StemFlaskIllustration />
        </div>

        {/* Số 404 nổi bật */}
        <p className="mt-2 bg-gradient-to-r from-primary-dark via-primary to-emerald-500 bg-clip-text text-7xl font-extrabold tracking-tight text-transparent sm:text-8xl">
          404
        </p>

        <h1 className="mt-3 text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
          Không tìm thấy trang
        </h1>

        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-text-muted sm:text-base">
          Đường dẫn bạn truy cập không tồn tại hoặc đã được di chuyển. Hãy quay
          lại trang chủ để tiếp tục khám phá STEM Lab nhé!
        </p>

        {/* 1 nút duy nhất: Về trang chủ */}
        <div className="mt-7">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-primary-hover focus:ring-4 focus:ring-primary/25 focus:outline-none"
          >
            Về trang chủ
          </Link>
        </div>
      </main>
    </div>
  );
}
