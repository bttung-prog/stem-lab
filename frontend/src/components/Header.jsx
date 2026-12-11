import Image from "next/image";
import Link from "next/link";
import GradeNav from "./GradeNav";

export default function Header() {
  return (
    <>
      <header className="bg-surface">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-2.5 px-4 py-3 sm:px-6 md:flex-row md:justify-between md:gap-4 lg:px-8">
          {/* Logo bên trái (Icon + Chữ STEMLAB) */}
          <Link
            href="/"
            aria-label="Trang chủ STEM Lab"
            className="flex shrink-0 items-center gap-2.5 transition-opacity hover:opacity-90"
          >
            <Image
              src="/images/header/logo-icon.png"
              alt="STEM Lab Icon"
              width={742}
              height={782}
              preload={true}
              className="h-9 w-auto sm:h-10"
            />
            <Image
              src="/images/header/logo-text.png"
              alt="STEM Lab"
              width={1774}
              height={312}
              preload={true}
              className="h-5 w-auto sm:h-6"
            />
          </Link>

          {/* Slogan ở giữa (nằm giữa logo và 2 nút trên mobile) */}
          <p className="text-center text-sm font-medium uppercase text-primary md:flex-1 md:text-base">
            Khơi nguồn khám phá - Thắp sáng đam mê
          </p>

          {/* 2 ô Đăng ký và Đăng nhập bên phải */}
          <nav
            aria-label="Tài khoản"
            className="flex shrink-0 items-center gap-2 sm:gap-2.5"
          >
            <Link
              href="/dang-ky"
              className="whitespace-nowrap rounded-lg border border-primary bg-surface px-3.5 py-2 text-sm font-medium text-primary transition-colors hover:bg-secondary-light sm:px-4"
            >
              Đăng ký
            </Link>
            <Link
              href="/dang-nhap"
              className="whitespace-nowrap rounded-lg bg-primary px-3.5 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-primary-hover sm:px-4"
            >
              Đăng nhập
            </Link>
          </nav>
        </div>
      </header>

      {/* Thanh danh mục lớp 6 - 9 (dính trên cùng khi cuộn) */}
      <GradeNav />
    </>
  );
}
