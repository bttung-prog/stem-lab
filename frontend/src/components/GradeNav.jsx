"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <path d="M11.47 3.84a.75.75 0 0 1 1.06 0l8.69 8.69a.75.75 0 1 1-1.06 1.06l-.97-.97V19.5a1.5 1.5 0 0 1-1.5 1.5h-3a.75.75 0 0 1-.75-.75V16.5h-3v3.75a.75.75 0 0 1-.75.75h-3a1.5 1.5 0 0 1-1.5-1.5v-6.88l-.97.97a.75.75 0 0 1-1.06-1.06l8.69-8.69Z" />
            </svg>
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
