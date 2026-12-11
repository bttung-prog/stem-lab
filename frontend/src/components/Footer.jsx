import Image from "next/image";
import Link from "next/link";

const EXPLORE_LINKS = [
  { label: "Trang chủ", href: "/" },
  { label: "Lớp 6", href: "/lop-6" },
  { label: "Lớp 7", href: "/lop-7" },
  { label: "Lớp 8", href: "/lop-8" },
  { label: "Lớp 9", href: "/lop-9" },
];

function SocialIcon({ type }) {
  if (type === "facebook") {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M14 8h3V4h-3c-3.31 0-6 2.69-6 6v2H5v4h3v6h4v-6h3.3l.7-4h-4v-2c0-1.1.9-2 2-2Z" />
      </svg>
    );
  }

  if (type === "youtube") {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  );
}

export default function Footer() {
  return (
    <footer className="bg-primary-dark text-white">
      <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
        <p className="mb-3 text-center text-2xl font-normal text-amber-300 [font-family:var(--font-allura)] sm:text-3xl">
          Giáng sinh an lành · Chúc mừng năm mới 2027
        </p>

        <div className="grid gap-6 md:grid-cols-3 md:gap-8">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-3"
              aria-label="Trang chủ STEM Lab"
            >
              <span className="grid h-8 w-8 place-items-center rounded-md bg-white shadow-sm">
                <Image
                  src="/images/header/logo-icon.png"
                  alt=""
                  width={742}
                  height={782}
                  className="h-6 w-auto"
                />
              </span>
              <span className="text-2xl font-extrabold tracking-tight">
                STEMLAB
              </span>
            </Link>

            <p className="mt-2 text-sm font-semibold text-emerald-50">
              Khơi nguồn khám phá - Thắp sáng đam mê
            </p>

            <div
              className="mt-3 flex items-center gap-2"
              aria-label="Mạng xã hội"
            >
              <a
                href="https://www.facebook.com/"
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook STEM Lab"
                className="grid h-7 w-7 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
              >
                <span className="h-3.5 w-3.5">
                  <SocialIcon type="facebook" />
                </span>
              </a>
              <a
                href="https://www.youtube.com/"
                target="_blank"
                rel="noreferrer"
                aria-label="YouTube STEM Lab"
                className="grid h-7 w-7 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
              >
                <span className="h-3.5 w-3.5">
                  <SocialIcon type="youtube" />
                </span>
              </a>
              <a
                href="mailto:hotro@stemlab.vn"
                aria-label="Gửi email đến STEM Lab"
                className="grid h-7 w-7 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
              >
                <span className="h-3.5 w-3.5">
                  <SocialIcon type="email" />
                </span>
              </a>
            </div>
          </div>

          <div>
            <h2 className="text-lg font-bold">Khám phá</h2>
            <ul className="mt-2 space-y-1">
              {EXPLORE_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-emerald-100/90 transition-colors hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-lg font-bold">Liên hệ</h2>
            <a
              href="mailto:hotro@stemlab.vn"
              className="mt-2 inline-flex items-center gap-1.5 text-sm text-emerald-100/90 transition-colors hover:text-white"
            >
              <span className="h-3.5 w-3.5">
                <SocialIcon type="email" />
              </span>
              info@stemlab.com
            </a>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-emerald-100/90">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="h-3.5 w-3.5"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 11v5m0-8h.01" />
              </svg>
              Thông tin đơn vị
            </p>
          </div>
        </div>

        <div className="mt-4 border-t border-white/20 pt-3 text-center text-sm text-emerald-100/80">
          <p>© 2026 STEMLAB. All rights reserved.</p>
          <p className="mt-1">Made with curiosity and passion for science.</p>
        </div>
      </div>
    </footer>
  );
}
