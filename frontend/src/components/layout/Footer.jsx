"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  FacebookIcon,
  InfoCircleIcon,
  MailIcon,
  YouTubeIcon,
} from "@/components/icons/UiIcons";
import { getGradeHref, getGrades } from "@/services/gradeService";

const CONTACT_EMAIL = "info@stemlab.com";

export default function Footer() {
  const [grades, setGrades] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const handleRetry = useCallback(async () => {
    setIsLoading(true);
    setHasError(false);

    try {
      const result = await getGrades({ force: true });
      setGrades(Array.isArray(result?.data) ? result.data : []);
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
        setGrades(Array.isArray(result?.data) ? result.data : []);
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
              <li>
                <Link
                  href="/"
                  className="text-sm text-emerald-100/90 transition-colors hover:text-white"
                >
                  Trang chủ
                </Link>
              </li>

              {isLoading &&
                Array.from({ length: 4 }, (_, index) => (
                  <li
                    key={`footer-grade-skeleton-${index}`}
                    aria-hidden="true"
                    className="py-1"
                  >
                    <span className="block h-3.5 w-14 animate-pulse rounded bg-white/20" />
                  </li>
                ))}

              {!isLoading && hasError && (
                <li>
                  <button
                    type="button"
                    onClick={handleRetry}
                    className="cursor-pointer text-xs text-emerald-100/80 underline underline-offset-2 transition-colors hover:text-white"
                  >
                    Không tải được danh sách lớp - Thử lại
                  </button>
                </li>
              )}

              {!isLoading &&
                !hasError &&
                grades.map((grade) => (
                  <li key={grade.id}>
                    <Link
                      href={getGradeHref(grade.slug)}
                      className="text-sm text-emerald-100/90 transition-colors hover:text-white"
                    >
                      {grade.name}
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
