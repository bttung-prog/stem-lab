"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ADMIN_INPUT_CLASS,
  AdminButton,
  AdminDrawer,
  AdminEmptyState,
  AdminErrorState,
  AdminPageHeader,
  AdminPagination,
  AdminTableSkeleton,
  StatusBadge,
  formatDateTimeVi,
  formatIndex,
  formatScore,
  getInitials,
} from "@/components/admin/AdminPrimitives";
import { AlertIcon, CheckCircleIcon } from "@/components/icons/AdminIcons";
import { getApiErrorMessage } from "@/lib/axios";
import {
  getAdminAttemptDetail,
  getAdminAttempts,
  getAdminGrades,
  getAdminLessons,
  getAdminTopics,
} from "@/services/adminService";

export default function AttemptsView() {
  const searchParams = useSearchParams();
  const initGrade = searchParams.get("grade_id") || "";
  const initTopic = searchParams.get("topic_id") || "";
  const initLesson = searchParams.get("lesson_id") || "";
  const initUser = searchParams.get("user_id") || "";
  const initPassed = searchParams.get("passed") || "";

  return (
    <AttemptsViewContent
      key={`${initGrade}|${initTopic}|${initLesson}|${initUser}|${initPassed}`}
      initGrade={initGrade}
      initTopic={initTopic}
      initLesson={initLesson}
      initUser={initUser}
      initPassed={initPassed}
    />
  );
}

function AttemptsViewContent({
  initGrade,
  initTopic,
  initLesson,
  initUser,
  initPassed,
}) {
  const [grades, setGrades] = useState([]);
  const [topics, setTopics] = useState([]);
  const [lessons, setLessons] = useState([]);

  const [gradeId, setGradeId] = useState(initGrade);
  const [topicId, setTopicId] = useState(initTopic);
  const [lessonId, setLessonId] = useState(initLesson);
  const [userIdFilter, setUserIdFilter] = useState(initUser);
  const [passedFilter, setPassedFilter] = useState(initPassed);
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);
  const [loadedKey, setLoadedKey] = useState("");

  const [attempts, setAttempts] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");

  const [selectedAttemptId, setSelectedAttemptId] = useState(null);
  const [attemptDetail, setAttemptDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const detailReqIdRef = useRef(0);

  useEffect(() => {
    let active = true;
    Promise.all([getAdminGrades(), getAdminTopics(), getAdminLessons()])
      .then(([gRes, tRes, lRes]) => {
        if (!active) return;
        setGrades(Array.isArray(gRes?.data) ? gRes.data : []);
        setTopics(Array.isArray(tRes?.data) ? tRes.data : []);
        setLessons(Array.isArray(lRes?.data) ? lRes.data : []);
      })
      .catch(() => {
        // Filter options remain optional
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredTopics = useMemo(() => {
    if (!gradeId) return topics;
    return topics.filter((t) => String(t.grade_id) === String(gradeId));
  }, [topics, gradeId]);

  const filteredLessons = useMemo(() => {
    return lessons.filter((l) => {
      if (gradeId && String(l.grade?.id || l.topic?.grade_id) !== String(gradeId)) {
        return false;
      }
      if (topicId && String(l.topic_id) !== String(topicId)) {
        return false;
      }
      return true;
    });
  }, [lessons, gradeId, topicId]);

  const requestKey = `${gradeId}|${topicId}|${lessonId}|${userIdFilter}|${passedFilter}|${page}|${reloadTick}`;
  const isLoading = loadedKey !== requestKey;

  useEffect(() => {
    let active = true;
    getAdminAttempts({
      gradeId: gradeId || null,
      topicId: topicId || null,
      lessonId: lessonId || null,
      userId: userIdFilter || null,
      passed: passedFilter,
      page,
      perPage: 20,
    })
      .then((res) => {
        if (!active) return;
        setAttempts(Array.isArray(res?.data) ? res.data : []);
        setPagination(res?.meta?.pagination || null);
        setErrorMessage("");
      })
      .catch((error) => {
        if (!active) return;
        setErrorMessage(
          getApiErrorMessage(error, "Không thể tải lịch sử làm bài quiz."),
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
  }, [gradeId, topicId, lessonId, userIdFilter, passedFilter, page, requestKey]);

  const loadAttempts = () => setReloadTick((n) => n + 1);

  async function openDetail(attemptId) {
    const reqId = detailReqIdRef.current + 1;
    detailReqIdRef.current = reqId;
    setSelectedAttemptId(attemptId);
    setAttemptDetail(null);
    setDetailError("");
    setDetailLoading(true);
    try {
      const res = await getAdminAttemptDetail(attemptId);
      if (detailReqIdRef.current !== reqId) return;
      setAttemptDetail(res?.data || null);
    } catch (error) {
      if (detailReqIdRef.current !== reqId) return;
      setDetailError(
        getApiErrorMessage(error, "Không thể tải chi tiết lượt làm bài."),
      );
    } finally {
      if (detailReqIdRef.current === reqId) {
        setDetailLoading(false);
      }
    }
  }

  const hasFilters = Boolean(
    gradeId || topicId || lessonId || userIdFilter || passedFilter,
  );

  function resetFilters() {
    setGradeId("");
    setTopicId("");
    setLessonId("");
    setUserIdFilter("");
    setPassedFilter("");
    setPage(1);
  }

  return (
    <div>
      <AdminPageHeader title="Lịch sử làm bài Quiz" />

      <section
        aria-label="Bộ lọc lịch sử làm bài"
        className="mb-5 space-y-3 rounded-xl border border-admin-border bg-admin-surface p-4"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label
              htmlFor="attempt-filter-grade"
              className="mb-1 block text-xs font-semibold text-admin-ink-muted"
            >
              Khối lớp
            </label>
            <select
              id="attempt-filter-grade"
              value={gradeId}
              onChange={(e) => {
                setGradeId(e.target.value);
                setTopicId("");
                setLessonId("");
                setPage(1);
              }}
              className={ADMIN_INPUT_CLASS}
            >
              <option value="">Tất cả khối</option>
              {grades.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="attempt-filter-topic"
              className="mb-1 block text-xs font-semibold text-admin-ink-muted"
            >
              Chủ đề
            </label>
            <select
              id="attempt-filter-topic"
              value={topicId}
              onChange={(e) => {
                setTopicId(e.target.value);
                setLessonId("");
                setPage(1);
              }}
              className={ADMIN_INPUT_CLASS}
            >
              <option value="">Tất cả chủ đề</option>
              {filteredTopics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="attempt-filter-lesson"
              className="mb-1 block text-xs font-semibold text-admin-ink-muted"
            >
              Bài học
            </label>
            <select
              id="attempt-filter-lesson"
              value={lessonId}
              onChange={(e) => {
                setLessonId(e.target.value);
                setPage(1);
              }}
              className={ADMIN_INPUT_CLASS}
            >
              <option value="">Tất cả bài học</option>
              {filteredLessons.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="attempt-filter-passed"
              className="mb-1 block text-xs font-semibold text-admin-ink-muted"
            >
              Kết quả (mức đạt 5.0)
            </label>
            <select
              id="attempt-filter-passed"
              value={passedFilter}
              onChange={(e) => {
                setPassedFilter(e.target.value);
                setPage(1);
              }}
              className={ADMIN_INPUT_CLASS}
            >
              <option value="">Tất cả kết quả</option>
              <option value="true">Đạt (&gt;= 5.0)</option>
              <option value="false">Chưa đạt (&lt; 5.0)</option>
            </select>
          </div>
        </div>

        {userIdFilter && (
          <div className="flex flex-wrap items-center gap-2 border-t border-admin-border pt-3 text-xs">
            <span className="rounded-md border border-admin-border bg-admin-canvas px-2.5 py-1 font-semibold text-admin-ink tabular-nums">
              Đang lọc theo Mã người dùng #{userIdFilter}
            </span>
            <button
              type="button"
              onClick={() => {
                setUserIdFilter("");
                setPage(1);
              }}
              className="font-semibold text-admin-primary hover:underline"
            >
              Bỏ lọc người dùng
            </button>
          </div>
        )}
      </section>

      {isLoading && (
        <AdminTableSkeleton
          rows={6}
          columns={5}
          label="Đang tải lịch sử làm bài quiz..."
        />
      )}

      {!isLoading && errorMessage && (
        <AdminErrorState
          title="Không tải được lịch sử làm bài"
          message={errorMessage}
          onRetry={loadAttempts}
        />
      )}

      {!isLoading && !errorMessage && attempts.length === 0 && (
        <AdminEmptyState
          title={
            hasFilters
              ? "Không có lượt làm bài nào khớp bộ lọc"
              : "Chưa có lượt làm bài Quiz nào"
          }
          description={
            hasFilters
              ? "Thử đặt lại điều kiện lọc khối lớp, bài học hoặc trạng thái đạt."
              : "Khi học sinh hoàn thành bài kiểm tra trắc nghiệm, kết quả sẽ xuất hiện tại đây."
          }
          action={
            hasFilters ? (
              <AdminButton variant="secondary" onClick={resetFilters}>
                Đặt lại bộ lọc
              </AdminButton>
            ) : null
          }
        />
      )}

      {!isLoading && !errorMessage && attempts.length > 0 && (
        <>
          <div className="admin-scroll-hint hidden overflow-x-auto rounded-xl border border-admin-border bg-admin-surface lg:block">
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-admin-border bg-admin-surface-muted text-xs font-semibold text-admin-ink-muted">
                  <th className="px-4 py-3">Học sinh</th>
                  <th className="px-4 py-3">Bài học</th>
                  <th className="w-28 px-4 py-3">Điểm số</th>
                  <th className="w-24 px-4 py-3">Câu đúng</th>
                  <th className="w-32 px-4 py-3">Kết quả</th>
                  <th className="w-40 px-4 py-3">Thời gian nộp</th>
                  <th className="w-28 px-4 py-3 text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-admin-border">
                {attempts.map((attempt) => (
                  <tr key={attempt.id} className="hover:bg-admin-canvas/70">
                    <td className="px-4 py-3.5">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-admin-primary-tint text-xs font-bold text-admin-primary-deep"
                        >
                          {getInitials(
                            attempt.user?.fullname,
                            attempt.user?.username,
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-admin-ink">
                            {attempt.user?.fullname || `User #${attempt.user_id}`}
                          </p>
                          <p className="truncate text-xs text-admin-ink-muted">
                            @{attempt.user?.username || attempt.user_id}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-admin-ink">
                        {attempt.lesson?.title || `Bài học #${attempt.lesson_id}`}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 font-bold text-admin-ink tabular-nums">
                      {formatScore(attempt.score)}
                    </td>
                    <td className="px-4 py-3.5 text-admin-ink-secondary tabular-nums">
                      {attempt.correct_count}/{attempt.total_questions}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge
                        status={attempt.passed ? "passed" : "failed"}
                      />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-admin-ink-muted tabular-nums">
                      {formatDateTimeVi(attempt.created_at)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <AdminButton
                        variant="secondary"
                        size="sm"
                        onClick={() => openDetail(attempt.id)}
                      >
                        Xem bài
                      </AdminButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
            {attempts.map((attempt) => (
              <article
                key={attempt.id}
                className="rounded-xl border border-admin-border bg-admin-surface p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-bold text-admin-ink">
                      {attempt.user?.fullname || `User #${attempt.user_id}`}
                    </p>
                    <p className="mt-0.5 text-sm text-admin-ink-secondary">
                      {attempt.lesson?.title || `Bài học #${attempt.lesson_id}`}
                    </p>
                  </div>
                  <StatusBadge status={attempt.passed ? "passed" : "failed"} />
                </div>

                <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-admin-border pt-3 text-xs tabular-nums">
                  <div>
                    <dt className="text-admin-ink-muted">Điểm / Số câu đúng</dt>
                    <dd className="font-bold text-admin-ink">
                      {formatScore(attempt.score)} ({attempt.correct_count}/
                      {attempt.total_questions})
                    </dd>
                  </div>
                  <div>
                    <dt className="text-admin-ink-muted">Nộp lúc</dt>
                    <dd className="font-medium text-admin-ink-secondary">
                      {formatDateTimeVi(attempt.created_at)}
                    </dd>
                  </div>
                </dl>

                <div className="mt-3">
                  <AdminButton
                    variant="secondary"
                    className="w-full"
                    onClick={() => openDetail(attempt.id)}
                  >
                    Xem chi tiết từng câu trả lời
                  </AdminButton>
                </div>
              </article>
            ))}
          </div>

          <AdminPagination
            pagination={pagination}
            isLoading={isLoading}
            onPageChange={setPage}
          />
        </>
      )}

      <AdminDrawer
        open={Boolean(selectedAttemptId)}
        onClose={() => setSelectedAttemptId(null)}
        title={
          selectedAttemptId
            ? `Chi tiết lượt làm bài #${selectedAttemptId}`
            : "Chi tiết lượt làm bài"
        }
        widthClass="max-w-2xl"
        footer={
          attemptDetail?.lesson?.id && (
            <Link
              href={`/admin/quizzes?lesson_id=${attemptDetail.lesson.id}`}
              className="inline-flex min-h-[44px] items-center rounded-lg border border-admin-border-control-surface bg-admin-surface px-4 text-sm font-medium text-admin-ink hover:bg-admin-surface-muted sm:min-h-[38px]"
            >
              Mở bộ câu hỏi bài này
            </Link>
          )
        }
      >
        {detailLoading && (
          <div role="status" aria-live="polite" className="space-y-3">
            <p className="text-sm text-admin-ink-muted">
              Đang tải chi tiết bài làm...
            </p>
            <div className="h-24 animate-pulse rounded-xl bg-admin-surface-muted" />
            <div className="h-32 animate-pulse rounded-xl bg-admin-surface-muted" />
          </div>
        )}

        {!detailLoading && detailError && (
          <AdminErrorState
            title="Không tải được chi tiết bài làm"
            message={detailError}
            onRetry={() => selectedAttemptId && openDetail(selectedAttemptId)}
          />
        )}

        {!detailLoading && !detailError && attemptDetail && (
          <div className="space-y-5">
            <section className="rounded-xl border border-admin-border bg-admin-canvas p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-base font-bold text-admin-ink">
                    {attemptDetail.user?.fullname ||
                      `User #${attemptDetail.user_id}`}
                  </p>
                  <p className="text-xs text-admin-ink-muted">
                    {attemptDetail.lesson?.title ||
                      `Bài học #${attemptDetail.lesson_id}`}
                  </p>
                </div>
                <StatusBadge
                  status={attemptDetail.passed ? "passed" : "failed"}
                />
              </div>

              <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-admin-border pt-3 text-xs tabular-nums">
                <div>
                  <dt className="text-admin-ink-muted">Điểm số</dt>
                  <dd className="mt-0.5 text-lg font-bold text-admin-ink">
                    {formatScore(attemptDetail.score)}
                  </dd>
                </div>
                <div>
                  <dt className="text-admin-ink-muted">Trả lời đúng</dt>
                  <dd className="mt-0.5 text-lg font-bold text-admin-ink">
                    {attemptDetail.correct_count}/{attemptDetail.total_questions}
                  </dd>
                </div>
                <div>
                  <dt className="text-admin-ink-muted">Thời gian nộp</dt>
                  <dd className="mt-1 font-semibold text-admin-ink-secondary">
                    {formatDateTimeVi(attemptDetail.created_at)}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="space-y-3">
              <h3 className="text-sm font-bold text-admin-ink">
                Chi tiết từng câu hỏi ({(attemptDetail.answers_detail || []).length})
              </h3>
              {(attemptDetail.answers_detail || []).map((ans, index) => (
                <article
                  key={`${ans.question_id}-${index}`}
                  className="rounded-lg border border-admin-border bg-admin-surface p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-admin-ink">
                      <span className="mr-1.5 text-admin-ink-muted tabular-nums">
                        Câu {formatIndex(index + 1)}.
                      </span>
                      {ans.question_content}
                    </p>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold ${
                        ans.is_correct
                          ? "border-emerald-300 bg-admin-primary-tint text-admin-primary-deep"
                          : "border-orange-300 bg-admin-accent-bg text-admin-accent-text"
                      }`}
                    >
                      {ans.is_correct ? (
                        <CheckCircleIcon className="h-3.5 w-3.5" />
                      ) : (
                        <AlertIcon className="h-3.5 w-3.5" />
                      )}
                      <span>{ans.is_correct ? "Đúng" : "Sai"}</span>
                    </span>
                  </div>

                  <dl className="mt-2.5 space-y-1 text-xs">
                    <div>
                      <dt className="inline font-semibold text-admin-ink-muted">
                        Học sinh chọn:{" "}
                      </dt>
                      <dd
                        className={`inline font-medium ${
                          ans.is_correct
                            ? "text-admin-primary-deep"
                            : "text-admin-danger-text"
                        }`}
                      >
                        {ans.selected_option_text || "Không chọn đáp án"}
                      </dd>
                    </div>
                    {!ans.is_correct && (
                      <div>
                        <dt className="inline font-semibold text-admin-ink-muted">
                          Đáp án đúng:{" "}
                        </dt>
                        <dd className="inline font-semibold text-admin-primary-deep">
                          {ans.correct_option_text || "Chưa xác định"}
                        </dd>
                      </div>
                    )}
                    {ans.explanation && (
                      <div className="mt-2 rounded bg-admin-canvas px-2.5 py-2 text-admin-ink-secondary">
                        <strong className="text-admin-ink">Giải thích: </strong>
                        {ans.explanation}
                      </div>
                    )}
                  </dl>
                </article>
              ))}
            </section>
          </div>
        )}
      </AdminDrawer>
    </div>
  );
}
