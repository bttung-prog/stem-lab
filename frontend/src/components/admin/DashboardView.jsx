"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AdminErrorState,
  AdminPageHeader,
  formatPercent,
  formatScore,
  formatShortDateVi,
} from "@/components/admin/AdminPrimitives";
import useClientMounted from "@/components/simulations/common/useClientMounted";
import { getApiErrorMessage } from "@/lib/axios";
import { getAdminDashboard } from "@/services/adminService";

function DashboardSkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-6">
      <p className="text-sm font-medium text-admin-ink-muted">
        Đang tải số liệu tổng quan vận hành...
      </p>
      <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-admin-border bg-admin-border sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="bg-admin-surface p-5">
            <div className="h-3.5 w-28 animate-pulse rounded bg-admin-surface-muted" />
            <div className="mt-3 h-7 w-24 animate-pulse rounded bg-admin-surface-muted" />
            <div className="mt-2 h-3.5 w-36 animate-pulse rounded bg-admin-surface-muted" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          <div className="h-80 animate-pulse rounded-xl border border-admin-border bg-admin-surface" />
          <div className="h-72 animate-pulse rounded-xl border border-admin-border bg-admin-surface" />
        </div>
        <div className="space-y-6 xl:col-span-4">
          <div className="h-64 animate-pulse rounded-xl border border-admin-border bg-admin-surface" />
          <div className="h-52 animate-pulse rounded-xl border border-admin-border bg-admin-surface" />
        </div>
      </div>
    </div>
  );
}

export default function DashboardView() {
  const [days, setDays] = useState(7);
  const [reloadTick, setReloadTick] = useState(0);
  const [data, setData] = useState(null);
  const [loadedKey, setLoadedKey] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const chartsReady = useClientMounted();

  const requestKey = `${days}-${reloadTick}`;
  const isLoading = loadedKey !== requestKey;

  useEffect(() => {
    let active = true;
    getAdminDashboard(days)
      .then((response) => {
        if (!active) return;
        setData(response?.data || null);
        setErrorMessage("");
      })
      .catch((error) => {
        if (!active) return;
        setErrorMessage(
          getApiErrorMessage(error, "Không thể tải dữ liệu tổng quan."),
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
  }, [days, requestKey]);

  const retryLoad = () => setReloadTick((n) => n + 1);

  const overview = data?.overview || null;
  const students = overview?.students || {
    total: 0,
    active: 0,
    inactive: 0,
    new_in_period: 0,
  };
  const content = overview?.content || {
    grades: 0,
    topics: 0,
    lessons_total: 0,
    lessons_published: 0,
    lessons_draft: 0,
    questions: 0,
  };
  const learning = overview?.learning || {
    quiz_attempts_total: 0,
    passed_quiz_attempts_total: 0,
    average_quiz_score: null,
    quiz_pass_rate: null,
    lesson_completions_total: 0,
  };

  const dailyTrends = Array.isArray(data?.daily_trends)
    ? data.daily_trends.map((item) => ({
        ...item,
        label: formatShortDateVi(item.date),
      }))
    : [];

  const byGrade = Array.isArray(data?.by_grade) ? data.by_grade : [];

  const hasTrendActivity = dailyTrends.some(
    (item) =>
      item.lesson_completions > 0 ||
      item.quiz_attempts > 0 ||
      item.new_students > 0,
  );

  const activeStudentPct =
    students.total > 0
      ? Math.round((students.active / students.total) * 100)
      : 0;

  return (
    <div>
      <AdminPageHeader
        title="Tổng quan vận hành"
        actions={
          <div
            role="group"
            aria-label="Chọn chu kỳ thống kê"
            className="inline-flex rounded-lg border border-admin-border-control-surface bg-admin-surface p-1"
          >
            {[7, 30].map((option) => {
              const active = days === option;
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDays(option)}
                  className={`min-h-[38px] rounded-md px-3.5 text-sm font-semibold transition-colors sm:min-h-[32px] ${
                    active
                      ? "bg-admin-primary text-white"
                      : "text-admin-ink-secondary hover:bg-admin-surface-muted hover:text-admin-ink"
                  }`}
                >
                  {option} ngày
                </button>
              );
            })}
          </div>
        }
      />

      {isLoading && !data && <DashboardSkeleton />}

      {!isLoading && errorMessage && !data && (
        <AdminErrorState
          title="Không tải được báo cáo tổng quan"
          message={errorMessage}
          onRetry={retryLoad}
        />
      )}

      {data && (
        <div className="space-y-6">
          {errorMessage && (
            <AdminErrorState
              title="Cập nhật dữ liệu không thành công"
              message={errorMessage}
              onRetry={retryLoad}
            />
          )}

          <section
            aria-label="Chỉ số chính của hệ thống"
            className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-admin-border bg-admin-border sm:grid-cols-2 xl:grid-cols-4"
          >
            <div className="bg-admin-surface p-5">
              <p className="text-xs font-semibold text-admin-ink-muted">
                Học sinh đang hoạt động
              </p>
              <p className="mt-2 text-2xl font-bold text-admin-ink tabular-nums">
                {students.active}
                <span className="text-base font-medium text-admin-ink-muted">
                  {" "}
                  / {students.total}
                </span>
              </p>
              <p className="mt-1.5 text-xs text-admin-ink-muted tabular-nums">
                +{students.new_in_period} học sinh mới trong {days} ngày qua
              </p>
            </div>

            <div className="bg-admin-surface p-5">
              <p className="text-xs font-semibold text-admin-ink-muted">
                Bài học đã xuất bản
              </p>
              <p className="mt-2 text-2xl font-bold text-admin-ink tabular-nums">
                {content.lessons_published}
                <span className="text-base font-medium text-admin-ink-muted">
                  {" "}
                  / {content.lessons_total}
                </span>
              </p>
              <p className="mt-1.5 text-xs tabular-nums">
                {content.lessons_draft > 0 ? (
                  <span className="font-semibold text-admin-accent-text">
                    {content.lessons_draft} bài đang ở trạng thái bản nháp
                  </span>
                ) : (
                  <span className="text-admin-ink-muted">
                    Toàn bộ bài học đã được xuất bản
                  </span>
                )}
              </p>
            </div>

            <div className="bg-admin-surface p-5">
              <p className="text-xs font-semibold text-admin-ink-muted">
                Tỷ lệ đạt Quiz (từ 5.0 điểm)
              </p>
              <p className="mt-2 text-2xl font-bold text-admin-ink tabular-nums">
                {formatPercent(learning.quiz_pass_rate)}
              </p>
              <p className="mt-1.5 text-xs text-admin-ink-muted tabular-nums">
                Điểm trung bình: {formatScore(learning.average_quiz_score)} (
                {learning.passed_quiz_attempts_total}/
                {learning.quiz_attempts_total} lượt đạt)
              </p>
            </div>

            <div className="bg-admin-surface p-5">
              <p className="text-xs font-semibold text-admin-ink-muted">
                Lượt hoàn thành bài học
              </p>
              <p className="mt-2 text-2xl font-bold text-admin-ink tabular-nums">
                {learning.lesson_completions_total}
              </p>
              <p className="mt-1.5 text-xs text-admin-ink-muted tabular-nums">
                Trên tổng số {learning.quiz_attempts_total} lượt nộp bài kiểm
                tra
              </p>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className="space-y-6 xl:col-span-8">
              <section className="rounded-xl border border-admin-border bg-admin-surface p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h2 className="text-[17px] font-bold text-admin-ink">
                    Học sinh học và làm bài thay đổi ra sao trong {days} ngày
                    qua?
                  </h2>
                  {isLoading && (
                    <span className="text-xs font-medium text-admin-ink-muted">
                      Đang cập nhật...
                    </span>
                  )}
                </div>

                {!hasTrendActivity ? (
                  <div className="mt-5 rounded-lg border border-admin-border bg-admin-canvas px-4 py-8 text-center">
                    <p className="text-sm font-semibold text-admin-ink">
                      Chưa phát sinh hoạt động học tập trong {days} ngày qua
                    </p>
                    <p className="mt-1 text-xs text-admin-ink-muted">
                      Biểu đồ sẽ cập nhật ngay khi có học sinh đăng ký mới, hoàn
                      thành bài học hoặc nộp bài quiz.
                    </p>
                  </div>
                ) : (
                  <div className="mt-5 h-72 w-full">
                    {chartsReady && (
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart
                          data={dailyTrends}
                          margin={{ top: 8, right: 16, left: -12, bottom: 4 }}
                        >
                          <CartesianGrid
                            stroke="#dde5df"
                            strokeDasharray="3 3"
                            vertical={false}
                          />
                          <XAxis
                            dataKey="label"
                            tick={{ fill: "#4b5b52", fontSize: 12 }}
                            tickLine={false}
                            axisLine={{ stroke: "#dde5df" }}
                          />
                          <YAxis
                            allowDecimals={false}
                            tick={{ fill: "#4b5b52", fontSize: 12 }}
                            tickLine={false}
                            axisLine={false}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "#ffffff",
                              border: "1px solid #dde5df",
                              borderRadius: "8px",
                              fontSize: "13px",
                              color: "#0f172a",
                            }}
                          />
                          <Legend
                            wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
                          />
                          <Line
                            type="monotone"
                            dataKey="lesson_completions"
                            name="Hoàn thành bài"
                            stroke="#15803d"
                            strokeWidth={2.5}
                            dot={{ r: 3, fill: "#15803d" }}
                            activeDot={{ r: 5 }}
                            isAnimationActive={false}
                          />
                          <Line
                            type="monotone"
                            dataKey="quiz_attempts"
                            name="Lượt làm quiz"
                            stroke="#c2410c"
                            strokeWidth={2.5}
                            strokeDasharray="6 4"
                            dot={{ r: 3, fill: "#c2410c" }}
                            activeDot={{ r: 5 }}
                            isAnimationActive={false}
                          />
                          <Line
                            type="monotone"
                            dataKey="new_students"
                            name="Học sinh mới"
                            stroke="#0f172a"
                            strokeWidth={2}
                            strokeDasharray="2 3"
                            dot={{ r: 3, fill: "#ffffff", stroke: "#0f172a", strokeWidth: 2 }}
                            activeDot={{ r: 5 }}
                            isAnimationActive={false}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                )}
              </section>

              <section className="rounded-xl border border-admin-border bg-admin-surface p-5">
                <h2 className="text-[17px] font-bold text-admin-ink">
                  Khối lớp nào có mức độ hoàn thành và làm quiz cao nhất?
                </h2>

                {byGrade.length === 0 ? (
                  <div className="mt-5 rounded-lg border border-admin-border bg-admin-canvas px-4 py-8 text-center">
                    <p className="text-sm font-semibold text-admin-ink">
                      Chưa có khối lớp nào trong hệ thống
                    </p>
                    <p className="mt-1 text-xs text-admin-ink-muted">
                      Hãy tạo khối lớp đầu tiên để bắt đầu tổ chức chương trình
                      STEM.
                    </p>
                    <Link
                      href="/admin/grades"
                      className="mt-4 inline-flex min-h-[40px] items-center rounded-lg bg-admin-primary px-4 text-sm font-medium text-white hover:bg-admin-primary-hover"
                    >
                      Quản lý khối lớp
                    </Link>
                  </div>
                ) : (
                  <>
                    <div className="mt-5 h-60 w-full">
                      {chartsReady && (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={byGrade}
                            barGap={6}
                            margin={{ top: 8, right: 16, left: -12, bottom: 4 }}
                          >
                            <CartesianGrid
                              stroke="#dde5df"
                              strokeDasharray="3 3"
                              vertical={false}
                            />
                            <XAxis
                              dataKey="name"
                              tick={{ fill: "#334155", fontSize: 12 }}
                              tickLine={false}
                              axisLine={{ stroke: "#dde5df" }}
                            />
                            <YAxis
                              allowDecimals={false}
                              tick={{ fill: "#4b5b52", fontSize: 12 }}
                              tickLine={false}
                              axisLine={false}
                            />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: "#ffffff",
                                border: "1px solid #dde5df",
                                borderRadius: "8px",
                                fontSize: "13px",
                                color: "#0f172a",
                              }}
                            />
                            <Legend
                              wrapperStyle={{
                                fontSize: "12px",
                                paddingTop: "8px",
                              }}
                            />
                            <Bar
                              dataKey="lesson_completions"
                              name="Hoàn thành bài"
                              fill="#15803d"
                              radius={[4, 4, 0, 0]}
                              isAnimationActive={false}
                            />
                            <Bar
                              dataKey="quiz_attempts"
                              name="Lượt làm quiz"
                              fill="#c2410c"
                              radius={[4, 4, 0, 0]}
                              isAnimationActive={false}
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      )}
                    </div>

                    <div className="admin-scroll-hint mt-5 hidden overflow-x-auto rounded-lg border border-admin-border sm:block">
                      <table className="w-full border-collapse text-left text-sm">
                        <thead>
                          <tr className="border-b border-admin-border bg-admin-surface-muted text-xs font-semibold text-admin-ink-muted">
                            <th className="px-3.5 py-2.5">Khối lớp</th>
                            <th className="px-3.5 py-2.5">Bài xuất bản</th>
                            <th className="px-3.5 py-2.5">Hoàn thành</th>
                            <th className="px-3.5 py-2.5">Lượt quiz</th>
                            <th className="px-3.5 py-2.5">Điểm TB</th>
                            <th className="px-3.5 py-2.5 text-right">Đi tới</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-admin-border">
                          {byGrade.map((grade) => (
                            <tr
                              key={grade.grade_id}
                              className="hover:bg-admin-canvas/70"
                            >
                              <td className="px-3.5 py-3 font-semibold text-admin-ink">
                                {grade.name}
                              </td>
                              <td className="px-3.5 py-3 text-admin-ink-secondary tabular-nums">
                                {grade.lessons_published} / {grade.lessons_total}
                              </td>
                              <td className="px-3.5 py-3 text-admin-ink-secondary tabular-nums">
                                {grade.lesson_completions}
                              </td>
                              <td className="px-3.5 py-3 text-admin-ink-secondary tabular-nums">
                                {grade.quiz_attempts}
                              </td>
                              <td className="px-3.5 py-3 font-medium text-admin-ink tabular-nums">
                                {formatScore(grade.average_quiz_score)}
                              </td>
                              <td className="px-3.5 py-3 text-right">
                                <Link
                                  href={`/admin/lessons?grade_id=${grade.grade_id}`}
                                  className="text-xs font-semibold text-admin-primary hover:text-admin-primary-hover hover:underline"
                                >
                                  Bài học
                                </Link>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="mt-5 space-y-3 sm:hidden">
                      {byGrade.map((grade) => (
                        <div
                          key={grade.grade_id}
                          className="rounded-lg border border-admin-border bg-admin-canvas p-3.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-admin-ink">
                              {grade.name}
                            </span>
                            <Link
                              href={`/admin/lessons?grade_id=${grade.grade_id}`}
                              className="min-h-[36px] inline-flex items-center text-xs font-semibold text-admin-primary hover:underline"
                            >
                              Xem bài học
                            </Link>
                          </div>
                          <dl className="mt-2.5 grid grid-cols-2 gap-2 text-xs">
                            <div>
                              <dt className="text-admin-ink-muted">Xuất bản</dt>
                              <dd className="font-semibold text-admin-ink tabular-nums">
                                {grade.lessons_published}/{grade.lessons_total}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-admin-ink-muted">Điểm TB</dt>
                              <dd className="font-semibold text-admin-ink tabular-nums">
                                {formatScore(grade.average_quiz_score)}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-admin-ink-muted">Hoàn thành</dt>
                              <dd className="font-semibold text-admin-ink tabular-nums">
                                {grade.lesson_completions}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-admin-ink-muted">Lượt quiz</dt>
                              <dd className="font-semibold text-admin-ink tabular-nums">
                                {grade.quiz_attempts}
                              </dd>
                            </div>
                          </dl>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </section>
            </div>

            <div className="space-y-6 xl:col-span-4">
              <section className="rounded-xl border border-admin-border bg-admin-surface p-5">
                <h2 className="text-[17px] font-bold text-admin-ink">
                  Kho nội dung STEM Lab
                </h2>

                <dl className="mt-4 divide-y divide-admin-border text-sm">
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-admin-ink-secondary">Khối lớp</dt>
                    <dd className="flex items-center gap-3 tabular-nums">
                      <span className="font-bold text-admin-ink">
                        {content.grades}
                      </span>
                      <Link
                        href="/admin/grades"
                        className="text-xs font-semibold text-admin-primary hover:underline"
                      >
                        Quản lý
                      </Link>
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-admin-ink-secondary">Chủ đề học tập</dt>
                    <dd className="flex items-center gap-3 tabular-nums">
                      <span className="font-bold text-admin-ink">
                        {content.topics}
                      </span>
                      <Link
                        href="/admin/topics"
                        className="text-xs font-semibold text-admin-primary hover:underline"
                      >
                        Quản lý
                      </Link>
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-admin-ink-secondary">
                      Bài học đã xuất bản
                    </dt>
                    <dd className="flex items-center gap-3 tabular-nums">
                      <span className="font-bold text-admin-primary-hover">
                        {content.lessons_published}
                      </span>
                      <Link
                        href="/admin/lessons?is_published=true"
                        className="text-xs font-semibold text-admin-primary hover:underline"
                      >
                        Xem
                      </Link>
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-admin-ink-secondary">
                      Bài học bản nháp
                    </dt>
                    <dd className="flex items-center gap-3 tabular-nums">
                      <span
                        className={`font-bold ${
                          content.lessons_draft > 0
                            ? "text-admin-accent-text"
                            : "text-admin-ink"
                        }`}
                      >
                        {content.lessons_draft}
                      </span>
                      <Link
                        href="/admin/lessons?is_published=false"
                        className="text-xs font-semibold text-admin-primary hover:underline"
                      >
                        Rà soát
                      </Link>
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-admin-ink-secondary">
                      Ngân hàng câu hỏi Quiz
                    </dt>
                    <dd className="flex items-center gap-3 tabular-nums">
                      <span className="font-bold text-admin-ink">
                        {content.questions}
                      </span>
                      <Link
                        href="/admin/quizzes"
                        className="text-xs font-semibold text-admin-primary hover:underline"
                      >
                        Biên tập
                      </Link>
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 flex flex-col gap-2">
                  {content.lessons_draft > 0 && (
                    <Link
                      href="/admin/lessons?is_published=false"
                      className="flex min-h-[44px] items-center justify-center rounded-lg border border-orange-300 bg-admin-accent-bg px-4 py-2 text-sm font-semibold text-admin-accent-text transition-colors hover:bg-orange-100 sm:min-h-[38px]"
                    >
                      Kiểm tra {content.lessons_draft} bài học bản nháp
                    </Link>
                  )}
                  <Link
                    href="/admin/lessons/new"
                    className="flex min-h-[44px] items-center justify-center rounded-lg bg-admin-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-admin-primary-hover sm:min-h-[38px]"
                  >
                    Tạo bài học mới
                  </Link>
                </div>
              </section>

              <section className="rounded-xl border border-admin-border bg-admin-surface p-5">
                <h2 className="text-[17px] font-bold text-admin-ink">
                  Tình trạng tài khoản học sinh
                </h2>

                <div className="mt-4">
                  <div className="flex items-baseline justify-between text-xs font-semibold tabular-nums">
                    <span className="text-admin-primary-hover">
                      Hoạt động: {students.active} ({activeStudentPct}%)
                    </span>
                    <span className="text-admin-danger-text">
                      Bị khóa: {students.inactive}
                    </span>
                  </div>
                  <div
                    aria-hidden="true"
                    className="mt-2 flex h-2.5 overflow-hidden rounded-sm border border-admin-border bg-admin-surface-muted"
                  >
                    <div
                      className="bg-admin-primary"
                      style={{ width: `${activeStudentPct}%` }}
                    />
                    {students.inactive > 0 && (
                      <div
                        className="bg-admin-danger"
                        style={{ width: `${100 - activeStudentPct}%` }}
                      />
                    )}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <Link
                    href="/admin/users?role=student"
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-lg border border-admin-border-control-surface bg-admin-surface px-3 text-sm font-medium text-admin-ink hover:bg-admin-surface-muted sm:min-h-[38px]"
                  >
                    Danh sách học sinh
                  </Link>
                  <Link
                    href="/admin/attempts"
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-lg border border-admin-border-control-surface bg-admin-surface px-3 text-sm font-medium text-admin-ink hover:bg-admin-surface-muted sm:min-h-[38px]"
                  >
                    Lịch sử làm bài
                  </Link>
                </div>
              </section>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
