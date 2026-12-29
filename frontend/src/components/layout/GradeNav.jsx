"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { HomeIcon } from "@/components/icons/UiIcons";
import { getGradeHref, getGrades } from "@/services/gradeService";

function isGradeActive(pathname, slug) {
  const href = getGradeHref(slug);
  if (pathname === href || pathname.startsWith(`${href}/`)) {
    return true;
  }

  const match = /^lop-(.+)$/.exec(String(slug || ""));
  if (match) {
    const gradeParam = match[1];
    const internalHref = `/grade/${gradeParam}`;
    if (pathname === internalHref || pathname.startsWith(`${internalHref}/`)) {
      return true;
    }
  }

  return false;
}

export default function GradeNav() {
  const pathname = usePathname();
  const [grades, setGrades] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const fetchGrades = useCallback(async () => {
    setIsLoading(true);
    setHasError(false);

    try {
      const result = await getGrades({ force: true });
      const list = Array.isArray(result?.data) ? result.data : [];
      setGrades(list);
    } catch {
      setGrades([]);
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    getGrades()
      .then((result) => {
        if (!active) return;
        const list = Array.isArray(result?.data) ? result.data : [];
        setGrades(list);
        setHasError(false);
      })
      .catch(() => {
        if (!active) return;
        setGrades([]);
        setHasError(true);
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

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

        {isLoading &&
          Array.from({ length: 4 }, (_, index) => (
            <li
              key={`grade-skeleton-${index}`}
              aria-hidden="true"
              className="flex items-center px-3 py-2.5"
            >
              <span className="h-4 w-12 animate-pulse rounded bg-white/25" />
            </li>
          ))}

        {!isLoading && hasError && (
          <li className="flex items-center gap-2 px-4 py-2.5 text-xs text-white/90">
            <span>Không tải được danh sách lớp.</span>
            <button
              type="button"
              onClick={fetchGrades}
              className="cursor-pointer rounded bg-white/15 px-2 py-0.5 font-semibold text-white transition-colors hover:bg-white/25"
            >
              Thử lại
            </button>
          </li>
        )}

        {!isLoading &&
          !hasError &&
          grades.map((grade) => {
            const href = getGradeHref(grade.slug);
            const active = isGradeActive(pathname, grade.slug);
            return (
              <li key={grade.id}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={itemClass(active)}
                >
                  {grade.name}
                </Link>
              </li>
            );
          })}
      </ul>
    </nav>
  );
}
