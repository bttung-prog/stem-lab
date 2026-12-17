import Image from "next/image";
import Link from "next/link";
import GradeNav from "./GradeNav";
import HeaderAuthMenu from "./HeaderAuthMenu";

export default function Header() {
  return (
    <>
      <header className="relative z-60 bg-surface">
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

          {/* Khu vực tài khoản (Đăng ký/Đăng nhập hoặc Dropdown người dùng) */}
          <HeaderAuthMenu />
        </div>
      </header>

      {/* Thanh danh mục lớp 6 - 9 (dính trên cùng khi cuộn) */}
      <GradeNav />
    </>
  );
}
