import Image from "next/image";
import Link from "next/link";
import {
  FacebookIcon,
  InfoCircleIcon,
  MailIcon,
  YouTubeIcon,
} from "@/components/icons/UiIcons";
import { GRADES } from "@/constants/grades";

const CONTACT_EMAIL = "info@stemlab.com";

const EXPLORE_LINKS = [
  { label: "Trang chủ", href: "/" },
  ...GRADES.map((grade) => ({ label: `Lớp ${grade}`, href: `/lop-${grade}` })),
];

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
                <FacebookIcon className="h-3.5 w-3.5" />
              </a>
              <a
                href="https://www.youtube.com/"
                target="_blank"
                rel="noreferrer"
                aria-label="YouTube STEM Lab"
                className="grid h-7 w-7 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
              >
                <YouTubeIcon className="h-3.5 w-3.5" />
              </a>
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                aria-label="Gửi email đến STEM Lab"
                className="grid h-7 w-7 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
              >
                <MailIcon className="h-3.5 w-3.5" />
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
              href={`mailto:${CONTACT_EMAIL}`}
              className="mt-2 inline-flex items-center gap-1.5 text-sm text-emerald-100/90 transition-colors hover:text-white"
            >
              <MailIcon className="h-3.5 w-3.5" />
              {CONTACT_EMAIL}
            </a>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-emerald-100/90">
              <InfoCircleIcon className="h-3.5 w-3.5" />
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
