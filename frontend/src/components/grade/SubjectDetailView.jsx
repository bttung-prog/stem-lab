"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { getApiErrorMessage } from "@/lib/axios";
import {
  extractGradeNumber,
  findGradeInList,
  findTopicInList,
  isImageUrl,
  mapLessonToExperiment,
  mapTopicToSubject,
} from "@/lib/learningAdapter";
import { getGrades } from "@/services/gradeService";
import { getLessons } from "@/services/lessonService";
import { getMyProgress } from "@/services/progressService";
import { getTopics } from "@/services/topicService";
import { ExperimentIllustration } from "./SubjectIcons";

export default function SubjectDetailView({ grade, subjectSlug }) {
  const gradeNumber = extractGradeNumber(grade);
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth();

  const [subject, setSubject] = useState(null);
  const [experiments, setExperiments] = useState([]);
  const [completedLessonIds, setCompletedLessonIds] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [notFoundState, setNotFoundState] = useState(false);

  const fetchSubjectData = useCallback(
    async ({ forceGrades = false } = {}) => {
      const gradesRes = await getGrades({ force: forceGrades });
      const gradesList = Array.isArray(gradesRes?.data) ? gradesRes.data : [];
      const matchedGrade = findGradeInList(gradesList, gradeNumber);

      if (!matchedGrade) {
        return { notFound: true };
      }

      const topicsRes = await getTopics(matchedGrade.id);
      const apiTopics = Array.isArray(topicsRes?.data) ? topicsRes.data : [];
      const matchedTopic = findTopicInList(apiTopics, subjectSlug);

      if (!matchedTopic) {
        return { notFound: true };
      }

      const lessonsRes = await getLessons({ topicId: matchedTopic.id });
      const apiLessons = Array.isArray(lessonsRes?.data)
        ? lessonsRes.data
        : [];

      return {
        notFound: false,
        subject: mapTopicToSubject(matchedTopic, gradeNumber),
        experiments: apiLessons.map(mapLessonToExperiment),
      };
    },
    [gradeNumber, subjectSlug],
  );

  const handleRetry = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage("");
    setNotFoundState(false);

    try {
      const outcome = await fetchSubjectData({ forceGrades: true });
      if (outcome.notFound) {
        setNotFoundState(true);
      } else {
        setSubject(outcome.subject);
        setExperiments(outcome.experiments);
      }
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          "Không thể tải danh sách bài học. Vui lòng thử lại.",
        ),
      );
    } finally {
      setIsLoading(false);
    }
  }, [fetchSubjectData]);

  useEffect(() => {
    let active = true;

    fetchSubjectData()
      .then((outcome) => {
        if (!active) return;
        if (outcome.notFound) {
          setNotFoundState(true);
        } else {
          setSubject(outcome.subject);
          setExperiments(outcome.experiments);
        }
        setErrorMessage("");
      })
      .catch((error) => {
        if (!active) return;
        setErrorMessage(
          getApiErrorMessage(
            error,
            "Không thể tải danh sách bài học. Vui lòng thử lại.",
          ),
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fetchSubjectData]);

  const canFetchProgress =
    !isAuthLoading && isAuthenticated && Boolean(subject?.topicId);

  // Lấy tiến độ hoàn thành của user cho các bài trong môn (chỉ khi đã đăng nhập & dữ liệu từ API)
  useEffect(() => {
    if (!canFetchProgress) return;

    let active = true;
    getMyProgress({ topicId: subject.topicId })
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res?.data) ? res.data : [];
        const map = {};
        for (const item of list) {
          if (item?.is_completed && item?.lesson_id) {
            map[item.lesson_id] = true;
          }
        }
        setCompletedLessonIds(map);
      })
      .catch(() => {
        if (active) setCompletedLessonIds({});
      });

    return () => {
      active = false;
    };
  }, [canFetchProgress, subject?.topicId]);

  const effectiveCompletedIds = canFetchProgress ? completedLessonIds : {};

  if (notFoundState) {
    return (
      <main className="min-h-[60vh] bg-background py-16">
        <div className="mx-auto max-w-xl px-4 text-center">
          <h1 className="text-2xl font-extrabold text-text-primary">
            Không tìm thấy môn học này
          </h1>
          <p className="mt-2 text-sm text-text-muted">
            Môn học bạn tìm kiếm không tồn tại hoặc chưa có nội dung.
          </p>
          <Link
            href={`/lop-${gradeNumber}`}
            className="mt-6 inline-flex items-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
          >
            ← Quay lại Lớp {gradeNumber}
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="bg-background">
      {/* ===== 1. BANNER MÔN HỌC ===== */}
      <section className="relative overflow-hidden border-b border-border/60 bg-linear-to-br from-secondary-light via-surface to-[#fefce8]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_8%_18%,rgba(134,239,172,0.26),transparent_42%),radial-gradient(circle_at_92%_85%,rgba(250,204,21,0.18),transparent_44%)]"
        />

        <div className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              {isLoading ? (
                <div className="space-y-2.5" aria-hidden="true">
                  <div className="h-9 w-72 animate-pulse rounded-lg bg-slate-200/80" />
                  <div className="h-4 w-full max-w-xl animate-pulse rounded bg-slate-200/60" />
                </div>
              ) : (
                <>
                  <h1 className="text-2xl font-black tracking-tight text-text-primary sm:text-3xl lg:text-4xl">
                    {subject?.name || "Môn học"}{" "}
                    <span className="text-primary">Lớp {gradeNumber}</span>
                  </h1>

                  {subject?.description && (
                    <p className="mt-2 text-sm leading-relaxed text-text-muted sm:text-base">
                      {subject.description}
                    </p>
                  )}
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href={`/lop-${gradeNumber}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-4 py-2 text-xs font-semibold text-text-secondary shadow-xs transition-colors hover:border-primary/40 hover:text-primary sm:text-sm"
              >
                ← Quay lại Lớp {gradeNumber}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ===== 2. DANH SÁCH BÀI HỌC & THÍ NGHIỆM MÔ PHỎNG ===== */}
      <section
        aria-labelledby="lessons-heading"
        className="py-10 sm:py-12 lg:py-14"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="lessons-heading"
                className="text-xl font-extrabold tracking-tight text-text-primary sm:text-2xl"
              >
                Bài học &amp; Thí nghiệm mô phỏng
              </h2>
              <p className="mt-1 text-xs text-text-muted sm:text-sm">
                Tổng cộng{" "}
                <span className="font-semibold text-text-primary">
                  {isLoading ? "—" : experiments.length}
                </span>{" "}
                bài học
              </p>
            </div>
          </div>

          {errorMessage && (
            <div className="mx-auto mt-6 max-w-xl rounded-2xl border border-rose-200 bg-rose-50 p-5 text-center">
              <p className="text-sm font-semibold text-rose-800">
                {errorMessage}
              </p>
              <button
                type="button"
                onClick={handleRetry}
                className="mt-3 inline-flex cursor-pointer items-center rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-primary-hover"
              >
                Thử tải lại
              </button>
            </div>
          )}

          {isLoading && (
            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((idx) => (
                <div
                  key={`lesson-skeleton-${idx}`}
                  aria-hidden="true"
                  className="overflow-hidden rounded-2xl border border-border/80 bg-surface shadow-sm"
                >
                  <div className="h-40 animate-pulse bg-slate-100" />
                  <div className="space-y-2.5 p-5">
                    <div className="h-5 w-4/5 animate-pulse rounded bg-slate-200/80" />
                    <div className="h-3.5 w-full animate-pulse rounded bg-slate-100" />
                    <div className="h-3.5 w-2/3 animate-pulse rounded bg-slate-100" />
                    <div className="mt-4 h-9 w-full animate-pulse rounded-xl bg-slate-200/80" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {!isLoading && !errorMessage && experiments.length === 0 && (
            <div className="mt-6 rounded-2xl border border-border bg-surface p-8 text-center shadow-xs">
              <p className="text-sm font-semibold text-text-primary">
                Chưa có bài học nào được xuất bản trong môn này
              </p>
              <p className="mt-1 text-xs text-text-muted">
                Các bài học và thí nghiệm mô phỏng sẽ sớm được cập nhật.
              </p>
            </div>
          )}

          {/* Lưới thẻ bài học / thí nghiệm */}
          {!isLoading && !errorMessage && experiments.length > 0 && (
            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {experiments.map((exp) => {
                const lessonSlug = exp.slug || exp.id;
                const lessonHref = `/lop-${gradeNumber}/${subject.slug}/${lessonSlug}`;
                const isCompleted =
                  Boolean(exp.lessonId) &&
                  Boolean(effectiveCompletedIds[exp.lessonId]);

                return (
                  <article
                    key={exp.lessonId || exp.id}
                    className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border/80 bg-surface shadow-sm transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-md"
                  >
                    <Link
                      href={lessonHref}
                      className={`relative flex h-40 w-full items-center justify-center overflow-hidden bg-linear-to-b px-5 py-4 ${subject.bannerClass}`}
                    >
                      {isCompleted && (
                        <span className="absolute right-3 top-3 z-10 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-xs">
                          ✓ Hoàn thành
                        </span>
                      )}

                      <div className="transition-transform duration-300 group-hover:scale-105">
                        {isImageUrl(exp.thumbnail) ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={exp.thumbnail}
                            alt={exp.title}
                            className="h-32 w-auto object-contain"
                          />
                        ) : (
                          <ExperimentIllustration name={exp.illustration} />
                        )}
                      </div>
                    </Link>

                    <div className="flex flex-1 flex-col px-5 pb-5 pt-4">
                      <h3 className="text-base font-bold leading-snug text-text-primary transition-colors group-hover:text-primary">
                        <Link href={lessonHref}>{exp.title}</Link>
                      </h3>

                      {exp.description && (
                        <p className="mt-1.5 text-xs leading-relaxed text-text-muted sm:text-sm">
                          {exp.description}
                        </p>
                      )}

                      <div className="mt-auto pt-5">
                        <Link
                          href={lessonHref}
                          className="inline-flex w-full items-center justify-center rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-primary-hover sm:text-sm"
                        >
                          Xem chi tiết
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
