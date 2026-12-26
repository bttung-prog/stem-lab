"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HomeIcon } from "@/components/icons/UiIcons";
import { GRADES } from "@/constants/grades";

export default function GradeNav() {
  const pathname = usePathname();

  const itemClass = (active) =>
    `flex items-center whitespace-nowrap px-4 py-2.5 text-sm font-semibold uppercase tracking-wide transition-colors ${
      active ? "bg-primary-dark" : "hover:bg-primary-hover"
    }`;

  return (
    <nav
      aria-label="Danh mục lớp học"
      className="sticky top-0 z-50 bg-primary text-white shadow-sm"
    >
      <ul className="mx-auto flex max-w-7xl items-stretch overflow-x-auto px-4 sm:px-6 lg:px-8">
        <li>
          <Link
            href="/"
            aria-label="Trang chủ"
            aria-current={pathname === "/" ? "page" : undefined}
            className={itemClass(pathname === "/")}
          >
            <HomeIcon className="h-5 w-5" />
          </Link>
        </li>
        {GRADES.map((grade) => {
          const href = `/lop-${grade}`;
          const active = pathname === href || pathname === `/grade/${grade}`;
          return (
            <li key={grade}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={itemClass(active)}
              >
                Lớp {grade}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
