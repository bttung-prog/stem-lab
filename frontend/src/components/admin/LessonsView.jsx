"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ADMIN_INPUT_CLASS,
  AdminButton,
  AdminConfirmDialog,
  AdminDrawer,
  AdminEmptyState,
  AdminErrorState,
  AdminNotice,
  AdminPageHeader,
  AdminTableSkeleton,
  StatusBadge,
  formatIndex,
  formatPercent,
  formatScore,
} from "@/components/admin/AdminPrimitives";
import { ExperimentIllustration } from "@/components/grade/SubjectIcons";
import {
  BarChartIcon,
  CloseIcon,
  EditIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
} from "@/components/icons/AdminIcons";
import { getApiErrorMessage } from "@/lib/axios";
import { isImageUrl } from "@/lib/learningAdapter";
import {
  deleteAdminLesson,
  getAdminGrades,
  getAdminLessons,
  getAdminLessonStats,
  getAdminTopics,
  updateAdminLesson,
} from "@/services/adminService";

function LessonThumb({ thumbnail, title }) {
  const [failedSrc, setFailedSrc] = useState("");
  const imgFailed = Boolean(thumbnail) && failedSrc === thumbnail;

  if (thumbnail && isImageUrl(thumbnail) && !imgFailed) {
    return (
      <div className="h-11 w-16 shrink-0 overflow-hidden rounded-lg border border-admin-border bg-admin-canvas">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={thumbnail}
          alt={`Ảnh minh họa bài ${title}`}
          width={64}
          height={44}
          onError={() => setFailedSrc(thumbnail)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="flex h-11 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-admin-border bg-admin-canvas p-1"
    >
      <div className="scale-[0.38]">
        <ExperimentIllustration name={thumbnail || "measurement"} />
      </div>
    </div>
  );
}

export default function LessonsView() {
  const searchParams = useSearchParams();
  const initGrade = searchParams.get("grade_id") || "";
  const initTopic = searchParams.get("topic_id") || "";
  const initPublished = searchParams.get("is_published") || "";

  return (
    <LessonsViewContent
      key={`${initGrade}|${initTopic}|${initPublished}`}
      initGrade={initGrade}
      initTopic={initTopic}
      initPublished={initPublished}
    />
  );
}

function LessonsViewContent({ initGrade, initTopic, initPublished }) {
  const [grades, setGrades] = useState([]);
  const [topics, setTopics] = useState([]);
  const [lessons, setLessons] = useState([]);

  const [gradeId, setGradeId] = useState(initGrade);
  const [topicId, setTopicId] = useState(initTopic);
  const [isPublishedFilter, setIsPublishedFilter] = useState(initPublished);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [reloadTick, setReloadTick] = useState(0);
  const [loadedKey, setLoadedKey] = useState("");

  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState(null);
  const [togglingId, setTogglingId] = useState(null);

  const [statsLesson, setStatsLesson] = useState(null);
  const [statsData, setStatsData] = useState(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState("");
  const statsReqIdRef = useRef(0);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => window.clearTimeout(id);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    Promise.all([getAdminGrades(), getAdminTopics()])
      .then(([gradesRes, topicsRes]) => {
        if (!active) return;
        setGrades(Array.isArray(gradesRes?.data) ? gradesRes.data : []);
        setTopics(Array.isArray(topicsRes?.data) ? topicsRes.data : []);
      })
      .catch(() => {
        // Filter options remain empty if lookup fails
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredTopicOptions = useMemo(() => {
    if (!gradeId) return topics;
    return topics.filter((t) => String(t.grade_id) === String(gradeId));
  }, [topics, gradeId]);

  const requestKey = `${gradeId}|${topicId}|${isPublishedFilter}|${debouncedSearch}|${reloadTick}`;
  const isLoading = loadedKey !== requestKey;

  useEffect(() => {
    let active = true;
    getAdminLessons({
      gradeId: gradeId || null,
      topicId: topicId || null,
      isPublished: isPublishedFilter,
      search: debouncedSearch,
    })
      .then((response) => {
        if (!active) return;
        setLessons(Array.isArray(response?.data) ? response.data : []);
        setErrorMessage("");
      })
      .catch((error) => {
        if (!active) return;
        setErrorMessage(
          getApiErrorMessage(error, "Không thể tải danh sách bài học."),
        );
      })
      .finally(() => {
        if (active) {
          setLoadedKey(requestKey);
        }
      });

    return () => {
      active = false;
    };
  }, [gradeId, topicId, isPublishedFilter, debouncedSearch, requestKey]);

  const loadLessons = () => setReloadTick((n) => n + 1);

  async function handleTogglePublish(lesson) {
    if (togglingId) return;
    setTogglingId(lesson.id);
    setNotice(null);
    const nextPublished = !lesson.is_published;
    try {
      await updateAdminLesson(lesson.id, { is_published: nextPublished });
      if (isPublishedFilter !== "") {
        loadLessons();
      } else {
        setLessons((prev) =>
          prev.map((item) =>
            item.id === lesson.id
              ? { ...item, is_published: nextPublished }
              : item,
          ),
        );
      }
      setNotice({
        tone: "success",
        message: nextPublished
          ? `Đã xuất bản bài "${lesson.title}".`
          : `Đã chuyển bài "${lesson.title}" về trạng thái bản nháp.`,
      });
    } catch (error) {
      setNotice({
        tone: "error",
        message: getApiErrorMessage(
          error,
          "Không thể cập nhật trạng thái xuất bản.",
        ),
      });
    } finally {
      setTogglingId(null);
    }
  }

  async function openStatsDrawer(lesson) {
    const reqId = statsReqIdRef.current + 1;
    statsReqIdRef.current = reqId;
    setStatsLesson(lesson);
    setStatsData(null);
    setStatsError("");
    setStatsLoading(true);
    try {
      const res = await getAdminLessonStats(lesson.id);
      if (statsReqIdRef.current !== reqId) return;
      setStatsData(res?.data || null);
    } catch (error) {
      if (statsReqIdRef.current !== reqId) return;
      setStatsError(
        getApiErrorMessage(error, "Không thể tải thống kê bài học."),
      );
    } finally {
      if (statsReqIdRef.current === reqId) {
        setStatsLoading(false);
      }
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    setDeleteError("");
    try {
      const res = await deleteAdminLesson(deleteTarget.id);
      setDeleteTarget(null);
      setNotice({
        tone: "success",
        message: res?.message || "Đã xóa bài học.",
      });
      loadLessons();
    } catch (error) {
      setDeleteError(getApiErrorMessage(error, "Không thể xóa bài học."));
    } finally {
      setIsDeleting(false);
    }
  }

  const hasFilters = Boolean(
    gradeId || topicId || isPublishedFilter || debouncedSearch,
  );

  function resetFilters() {
    setGradeId("");
    setTopicId("");
    setIsPublishedFilter("");
    setSearchInput("");
  }

  return (
    <div>
      <AdminPageHeader
        title="Quản lý Bài học"
        actions={
          <Link
            href="/admin/lessons/new"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-admin-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-admin-primary-hover sm:min-h-[38px]"
          >
            <PlusIcon className="h-4 w-4" />
            <span>Tạo bài học mới</span>
          </Link>
        }
      />

      <AdminNotice
        tone={notice?.tone}
        message={notice?.message}
        onDismiss={() => setNotice(null)}
      />

      <section
        aria-label="Bộ lọc bài học"
        className="mb-5 grid grid-cols-1 gap-3 rounded-xl border border-admin-border bg-admin-surface p-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div>
          <label
            htmlFor="lesson-filter-grade"
            className="mb-1 block text-xs font-semibold text-admin-ink-muted"
          >
            Khối lớp
          </label>
          <select
            id="lesson-filter-grade"
            value={gradeId}
            onChange={(e) => {
              setGradeId(e.target.value);
              setTopicId("");
            }}
            className={ADMIN_INPUT_CLASS}
          >
            <option value="">Tất cả khối lớp</option>
            {grades.map((grade) => (
              <option key={grade.id} value={grade.id}>
                {grade.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="lesson-filter-topic"
            className="mb-1 block text-xs font-semibold text-admin-ink-muted"
          >
            Chủ đề
          </label>
          <select
            id="lesson-filter-topic"
            value={topicId}
            onChange={(e) => setTopicId(e.target.value)}
            className={ADMIN_INPUT_CLASS}
          >
            <option value="">Tất cả chủ đề</option>
            {filteredTopicOptions.map((topic) => (
              <option key={topic.id} value={topic.id}>
                {topic.grade?.name ? `${topic.grade.name} - ` : ""}
                {topic.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="lesson-filter-status"
            className="mb-1 block text-xs font-semibold text-admin-ink-muted"
          >
            Trạng thái xuất bản
          </label>
          <select
            id="lesson-filter-status"
            value={isPublishedFilter}
            onChange={(e) => setIsPublishedFilter(e.target.value)}
            className={ADMIN_INPUT_CLASS}
          >
            <option value="">Tất cả trạng thái</option>
            <option value="true">Đã xuất bản</option>
            <option value="false">Bản nháp</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="lesson-filter-search"
            className="mb-1 block text-xs font-semibold text-admin-ink-muted"
          >
            Tìm kiếm
          </label>
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-admin-ink-muted" />
            <input
              id="lesson-filter-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tên bài học..."
              className={`${ADMIN_INPUT_CLASS} pr-9 pl-9`}
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-admin-ink-muted hover:bg-admin-surface-muted hover:text-admin-ink"
              >
                <CloseIcon className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </section>

      {isLoading && (
        <AdminTableSkeleton
          rows={6}
          columns={5}
          label="Đang tải danh sách bài học..."
        />
      )}

      {!isLoading && errorMessage && (
        <AdminErrorState
          title="Không tải được danh sách bài học"
          message={errorMessage}
          onRetry={loadLessons}
        />
      )}

      {!isLoading && !errorMessage && lessons.length === 0 && (
        <AdminEmptyState
          title={
            hasFilters
              ? "Không tìm thấy bài học phù hợp"
              : "Chưa có bài học nào trong hệ thống"
          }
          description={
            hasFilters
              ? "Thử đặt lại bộ lọc khối lớp, chủ đề hoặc trạng thái xuất bản."
              : "Tạo bài học đầu tiên với lý thuyết, dụng cụ và hoạt động mô phỏng tương tác."
          }
          action={
            hasFilters ? (
              <AdminButton variant="secondary" onClick={resetFilters}>
                Đặt lại bộ lọc
              </AdminButton>
            ) : (
              <Link
                href="/admin/lessons/new"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-admin-primary px-4 py-2 text-sm font-medium text-white hover:bg-admin-primary-hover sm:min-h-[38px]"
              >
                <PlusIcon className="h-4 w-4" />
                <span>Tạo bài học đầu tiên</span>
              </Link>
            )
          }
        />
      )}

      {!isLoading && !errorMessage && lessons.length > 0 && (
        <>
          <div className="admin-scroll-hint hidden overflow-x-auto rounded-xl border border-admin-border bg-admin-surface lg:block">
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-admin-border bg-admin-surface-muted text-xs font-semibold text-admin-ink-muted">
                  <th className="w-16 px-4 py-3">TT</th>
                  <th className="px-4 py-3">Bài học</th>
                  <th className="w-40 px-4 py-3">Trạng thái</th>
                  <th className="w-32 px-4 py-3">Câu hỏi Quiz</th>
                  <th className="w-72 px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-admin-border">
                {lessons.map((lesson) => {
                  const isBusy = togglingId === lesson.id;
                  const questionCount = lesson.questions_count || 0;
                  return (
                    <tr key={lesson.id} className="hover:bg-admin-canvas/70">
                      <td className="px-4 py-3.5 align-top font-semibold text-admin-ink-muted tabular-nums">
                        {formatIndex(lesson.order_index)}
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <div className="flex min-w-0 items-start gap-3">
                          <LessonThumb
                            thumbnail={lesson.thumbnail}
                            title={lesson.title}
                          />
                          <div className="min-w-0 flex-1">
                            <Link
                              href={`/admin/lessons/${lesson.id}`}
                              className="font-semibold text-admin-ink hover:text-admin-primary hover:underline"
                            >
                              {lesson.title}
                            </Link>
                            <p className="mt-0.5 text-xs text-admin-ink-muted">
                              {lesson.grade?.name || "Khối"} /{" "}
                              {lesson.topic?.name || `Chủ đề #${lesson.topic_id}`}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <div className="flex flex-col items-start gap-1.5">
                          <StatusBadge
                            status={lesson.is_published ? "published" : "draft"}
                          />
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleTogglePublish(lesson)}
                            className="text-xs font-semibold text-admin-primary hover:text-admin-primary-hover hover:underline disabled:opacity-50"
                          >
                            {isBusy
                              ? "Đang cập nhật..."
                              : lesson.is_published
                                ? "Chuyển về nháp"
                                : "Xuất bản ngay"}
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 align-top tabular-nums">
                        <Link
                          href={`/admin/quizzes?lesson_id=${lesson.id}`}
                          className={`text-sm font-semibold hover:underline ${
                            questionCount === 0
                              ? "text-admin-accent-text"
                              : "text-admin-primary"
                          }`}
                        >
                          {questionCount} câu hỏi
                        </Link>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <div className="flex items-center justify-end gap-2">
                          <AdminButton
                            variant="secondary"
                            size="sm"
                            onClick={() => openStatsDrawer(lesson)}
                          >
                            <BarChartIcon className="h-3.5 w-3.5" />
                            <span>Thống kê</span>
                          </AdminButton>
                          <Link
                            href={`/admin/lessons/${lesson.id}`}
                            className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-admin-border-control-surface bg-admin-surface px-3 text-xs font-medium text-admin-ink hover:bg-admin-surface-muted"
                          >
                            <EditIcon className="h-3.5 w-3.5" />
                            <span>Sửa</span>
                          </Link>
                          <AdminButton
                            variant="danger-outline"
                            size="sm"
                            onClick={() => {
                              setDeleteError("");
                              setDeleteTarget(lesson);
                            }}
                          >
                            <TrashIcon className="h-3.5 w-3.5" />
                            <span>Xóa</span>
                          </AdminButton>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
            {lessons.map((lesson) => {
              const isBusy = togglingId === lesson.id;
              const questionCount = lesson.questions_count || 0;
              return (
                <article
                  key={lesson.id}
                  className="rounded-xl border border-admin-border bg-admin-surface p-4"
                >
                  <div className="flex items-start gap-3">
                    <LessonThumb
                      thumbnail={lesson.thumbnail}
                      title={lesson.title}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-admin-ink-muted tabular-nums">
                        {formatIndex(lesson.order_index)} •{" "}
                        {lesson.grade?.name || "Khối"} /{" "}
                        {lesson.topic?.name || `Chủ đề #${lesson.topic_id}`}
                      </p>
                      <h2 className="mt-0.5 text-base font-bold text-admin-ink">
                        {lesson.title}
                      </h2>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-admin-border pt-3">
                    <StatusBadge
                      status={lesson.is_published ? "published" : "draft"}
                    />
                    <Link
                      href={`/admin/quizzes?lesson_id=${lesson.id}`}
                      className={`text-sm font-semibold tabular-nums hover:underline ${
                        questionCount === 0
                          ? "text-admin-accent-text"
                          : "text-admin-primary"
                      }`}
                    >
                      {questionCount} câu hỏi Quiz
                    </Link>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <AdminButton
                      variant="secondary"
                      disabled={isBusy}
                      onClick={() => handleTogglePublish(lesson)}
                    >
                      {isBusy
                        ? "Đang lưu..."
                        : lesson.is_published
                          ? "Chuyển nháp"
                          : "Xuất bản"}
                    </AdminButton>
                    <AdminButton
                      variant="secondary"
                      onClick={() => openStatsDrawer(lesson)}
                    >
                      <BarChartIcon className="h-4 w-4" />
                      <span>Thống kê</span>
                    </AdminButton>
                    <Link
                      href={`/admin/lessons/${lesson.id}`}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-admin-primary px-3 text-sm font-medium text-white hover:bg-admin-primary-hover"
                    >
                      <EditIcon className="h-4 w-4" />
                      <span>Chỉnh sửa</span>
                    </Link>
                    <AdminButton
                      variant="danger-outline"
                      onClick={() => {
                        setDeleteError("");
                        setDeleteTarget(lesson);
                      }}
                    >
                      <TrashIcon className="h-4 w-4" />
                      <span>Xóa</span>
                    </AdminButton>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      <AdminDrawer
        open={Boolean(statsLesson)}
        onClose={() => setStatsLesson(null)}
        title={statsLesson ? `Thống kê: ${statsLesson.title}` : "Thống kê bài học"}
        widthClass="max-w-md"
        footer={
          statsLesson && (
            <>
              <Link
                href={`/admin/attempts?lesson_id=${statsLesson.id}`}
                className="inline-flex min-h-[44px] items-center rounded-lg border border-admin-border-control-surface bg-admin-surface px-4 text-sm font-medium text-admin-ink hover:bg-admin-surface-muted sm:min-h-[38px]"
              >
                Xem lịch sử làm bài
              </Link>
              <Link
                href={`/admin/lessons/${statsLesson.id}`}
                className="inline-flex min-h-[44px] items-center rounded-lg bg-admin-primary px-4 text-sm font-medium text-white hover:bg-admin-primary-hover sm:min-h-[38px]"
              >
                Mở trình soạn thảo
              </Link>
            </>
          )
        }
      >
        {statsLoading && (
          <div role="status" aria-live="polite" className="space-y-3">
            <p className="text-sm text-admin-ink-muted">
              Đang tải số liệu thống kê bài học...
            </p>
            <div className="h-24 animate-pulse rounded-xl bg-admin-surface-muted" />
            <div className="h-24 animate-pulse rounded-xl bg-admin-surface-muted" />
          </div>
        )}

        {!statsLoading && statsError && (
          <AdminErrorState
            title="Không tải được thống kê"
            message={statsError}
            onRetry={() => statsLesson && openStatsDrawer(statsLesson)}
          />
        )}

        {!statsLoading && !statsError && statsData && (
          <div className="space-y-5">
            <section className="rounded-xl border border-admin-border bg-admin-canvas p-4">
              <h3 className="text-sm font-bold text-admin-ink">
                Tiến độ học bài
              </h3>
              <dl className="mt-3 grid grid-cols-2 gap-4 tabular-nums">
                <div>
                  <dt className="text-xs text-admin-ink-muted">
                    Học sinh đã bắt đầu
                  </dt>
                  <dd className="mt-0.5 text-xl font-bold text-admin-ink">
                    {statsData.started_students_count}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-admin-ink-muted">
                    Đã hoàn thành đủ 3 bước
                  </dt>
                  <dd className="mt-0.5 text-xl font-bold text-admin-primary-hover">
                    {statsData.completed_students_count}
                  </dd>
                </div>
              </dl>
              <div className="mt-3">
                <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
                  <span className="text-admin-ink-muted">Tỷ lệ hoàn thành</span>
                  <span className="text-admin-ink">
                    {formatPercent(statsData.completion_rate)}
                  </span>
                </div>
                <div
                  aria-hidden="true"
                  className="mt-1.5 h-2 overflow-hidden rounded-sm border border-admin-border bg-admin-surface"
                >
                  <div
                    className="h-full bg-admin-primary"
                    style={{
                      width: `${Math.min(100, Math.max(0, statsData.completion_rate || 0))}%`,
                    }}
                  />
                </div>
              </div>
            </section>

            <section className="rounded-xl border border-admin-border bg-admin-canvas p-4">
              <h3 className="text-sm font-bold text-admin-ink">
                Kết quả kiểm tra Quiz
              </h3>
              <dl className="mt-3 grid grid-cols-2 gap-4 tabular-nums">
                <div>
                  <dt className="text-xs text-admin-ink-muted">
                    Tổng lượt nộp bài
                  </dt>
                  <dd className="mt-0.5 text-xl font-bold text-admin-ink">
                    {statsData.quiz_attempts_count}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-admin-ink-muted">
                    Lượt đạt (&gt;= 5.0)
                  </dt>
                  <dd className="mt-0.5 text-xl font-bold text-admin-primary-hover">
                    {statsData.passed_quiz_attempts_count}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-admin-ink-muted">Điểm trung bình</dt>
                  <dd className="mt-0.5 text-base font-bold text-admin-ink">
                    {formatScore(statsData.average_quiz_score)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-admin-ink-muted">Tỷ lệ đạt</dt>
                  <dd className="mt-0.5 text-base font-bold text-admin-ink">
                    {formatPercent(statsData.quiz_pass_rate)}
                  </dd>
                </div>
              </dl>
            </section>
          </div>
        )}
      </AdminDrawer>

      <AdminConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Xác nhận xóa bài học"
        message={
          deleteTarget
            ? `Bạn có chắc muốn xóa bài học "${deleteTarget.title}"? Nếu bài học đã có câu hỏi quiz, lượt làm bài hoặc tiến độ học sinh, hệ thống sẽ chặn xóa để bảo toàn dữ liệu.`
            : ""
        }
        confirmLabel="Xóa bài học"
        isSubmitting={isDeleting}
        errorMessage={deleteError}
      />
    </div>
  );
}
