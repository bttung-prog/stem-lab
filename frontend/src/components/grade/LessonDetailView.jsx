"use client";

import { createElement, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { SIMULATION_REGISTRY } from "@/components/simulations/registry";
import { SimulationProvider } from "@/components/simulations/common";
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
import { getLessonBySlug, getLessons } from "@/services/lessonService";
import {
  getMyLessonProgress,
  getMyProgress,
  updateMyLessonProgress,
} from "@/services/progressService";
import { getQuizByLesson, submitQuiz } from "@/services/quizService";
import { getTopics } from "@/services/topicService";
import { ExperimentIllustration } from "./SubjectIcons";

const TABS = [
  { id: "overview", label: "Tổng quan & Lý thuyết" },
  { id: "simulation", label: "Thí nghiệm mô phỏng" },
  { id: "quiz", label: "Câu hỏi củng cố" },
];

const EMPTY_PROGRESS = {
  theory_read: false,
  simulation_completed: false,
  quiz_completed: false,
  is_completed: false,
  progress_percent: 0,
};

const EMPTY_COMPLETED_MAP = {};

export default function LessonDetailView({
  grade,
  subjectSlug,
  experimentSlug,
}) {
  const gradeNumber = extractGradeNumber(grade);
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth();

  // Dữ liệu bài học từ API
  const [subject, setSubject] = useState(null);
  const [experiments, setExperiments] = useState([]);
  const [experiment, setExperiment] = useState(null);
  const [isLoadingLesson, setIsLoadingLesson] = useState(true);
  const [lessonError, setLessonError] = useState("");
  const [notFoundState, setNotFoundState] = useState(false);

  // Dữ liệu Quiz từ API
  const [quizData, setQuizData] = useState(null);
  const [isLoadingQuiz, setIsLoadingQuiz] = useState(false);
  const [quizLoadError, setQuizLoadError] = useState("");
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [isSubmittingQuiz, setIsSubmittingQuiz] = useState(false);
  const [quizSubmitError, setQuizSubmitError] = useState("");
  const [submitResult, setSubmitResult] = useState(null);

  // Tiến độ bài học từ API (chỉ khi đã đăng nhập)
  const [lessonProgress, setLessonProgress] = useState(EMPTY_PROGRESS);
  const [completedTopicLessonIds, setCompletedTopicLessonIds] =
    useState(EMPTY_COMPLETED_MAP);
  const [isSavingProgress, setIsSavingProgress] = useState(false);
  const [progressError, setProgressError] = useState("");

  // Tiến độ hoạt động con cục bộ trong phiên (KHÔNG dùng localStorage)
  const [localCompletedIds, setLocalCompletedIds] = useState([]);
  const [isPracticingAgain, setIsPracticingAgain] = useState(false);

  // Tab đang mở
  const [activeTab, setActiveTab] = useState("overview");

  // 1. Tải thông tin môn học, danh sách bài & chi tiết bài học từ API
  const fetchLessonBundle = useCallback(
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

      let lessonsListRes;
      let lessonDetailRes;
      try {
        [lessonsListRes, lessonDetailRes] = await Promise.all([
          getLessons({ topicId: matchedTopic.id }),
          getLessonBySlug(experimentSlug),
        ]);
      } catch (err) {
        if (err?.response?.status === 404) {
          return { notFound: true };
        }
        throw err;
      }

      const rawDetail = lessonDetailRes?.data;
      if (
        !rawDetail ||
        Number(rawDetail.topic_id) !== Number(matchedTopic.id)
      ) {
        return { notFound: true };
      }

      const mappedSubject = mapTopicToSubject(matchedTopic, gradeNumber);
      const apiLessons = Array.isArray(lessonsListRes?.data)
        ? lessonsListRes.data
        : [];

      return {
        notFound: false,
        subject: mappedSubject,
        experiments: apiLessons.map(mapLessonToExperiment),
        experiment: mapLessonToExperiment(rawDetail),
      };
    },
    [gradeNumber, subjectSlug, experimentSlug],
  );

  const handleRetryLesson = useCallback(async () => {
    setIsLoadingLesson(true);
    setLessonError("");
    setNotFoundState(false);

    try {
      const outcome = await fetchLessonBundle({ forceGrades: true });
      if (outcome.notFound) {
        setNotFoundState(true);
      } else {
        setSubject(outcome.subject);
        setExperiments(outcome.experiments);
        setExperiment(outcome.experiment);
      }
    } catch (error) {
      setLessonError(
        getApiErrorMessage(
          error,
          "Không thể tải nội dung bài học. Vui lòng thử lại.",
        ),
      );
    } finally {
      setIsLoadingLesson(false);
    }
  }, [fetchLessonBundle]);

  useEffect(() => {
    let active = true;

    fetchLessonBundle()
      .then((outcome) => {
        if (!active) return;
        if (outcome.notFound) {
          setNotFoundState(true);
        } else {
          setSubject(outcome.subject);
          setExperiments(outcome.experiments);
          setExperiment(outcome.experiment);
        }
        setLessonError("");
      })
      .catch((error) => {
        if (!active) return;
        setLessonError(
          getApiErrorMessage(
            error,
            "Không thể tải nội dung bài học. Vui lòng thử lại.",
          ),
        );
      })
      .finally(() => {
        if (active) setIsLoadingLesson(false);
      });

    return () => {
      active = false;
    };
  }, [fetchLessonBundle]);

  const currentLessonId = experiment?.lessonId || null;
  const currentTopicId = subject?.topicId || experiment?.topicId || null;

  // 2. Tải danh sách câu hỏi Quiz từ API
  const handleRetryQuizLoad = useCallback(async () => {
    if (!currentLessonId) return;
    setIsLoadingQuiz(true);
    setQuizLoadError("");
    try {
      const res = await getQuizByLesson(currentLessonId);
      setQuizData(res?.data || null);
    } catch (error) {
      setQuizData(null);
      setQuizLoadError(
        getApiErrorMessage(error, "Không thể tải danh sách câu hỏi củng cố."),
      );
    } finally {
      setIsLoadingQuiz(false);
    }
  }, [currentLessonId]);

  useEffect(() => {
    if (!currentLessonId) return;
    let active = true;

    getQuizByLesson(currentLessonId)
      .then((res) => {
        if (!active) return;
        setQuizData(res?.data || null);
        setQuizLoadError("");
      })
      .catch((error) => {
        if (!active) return;
        setQuizData(null);
        setQuizLoadError(
          getApiErrorMessage(error, "Không thể tải danh sách câu hỏi củng cố."),
        );
      })
      .finally(() => {
        if (active) setIsLoadingQuiz(false);
      });

    return () => {
      active = false;
    };
  }, [currentLessonId]);

  const canSaveProgress = isAuthenticated && Boolean(currentLessonId);

  // 3. Tải tiến độ từ DB (chỉ khi đã đăng nhập)
  useEffect(() => {
    if (isAuthLoading || !canSaveProgress || !currentLessonId) return;

    let active = true;

    Promise.all([
      getMyLessonProgress(currentLessonId),
      currentTopicId
        ? getMyProgress({ topicId: currentTopicId })
        : Promise.resolve({ data: [] }),
    ])
      .then(([detailRes, listRes]) => {
        if (!active) return;
        const detail = detailRes?.data;
        if (detail) {
          setLessonProgress({
            theory_read: Boolean(detail.theory_read),
            simulation_completed: Boolean(detail.simulation_completed),
            quiz_completed: Boolean(detail.quiz_completed),
            is_completed: Boolean(detail.is_completed),
            progress_percent: Number(detail.progress_percent) || 0,
          });
        } else {
          setLessonProgress(EMPTY_PROGRESS);
        }

        const list = Array.isArray(listRes?.data) ? listRes.data : [];
        const completedMap = {};
        for (const item of list) {
          if (item?.is_completed && item?.lesson_id) {
            completedMap[item.lesson_id] = true;
          }
        }
        setCompletedTopicLessonIds(completedMap);
      })
      .catch(() => {
        if (!active) return;
        setLessonProgress(EMPTY_PROGRESS);
        setCompletedTopicLessonIds(EMPTY_COMPLETED_MAP);
      });

    return () => {
      active = false;
    };
  }, [isAuthLoading, canSaveProgress, currentLessonId, currentTopicId]);

  const effectiveProgress = canSaveProgress ? lessonProgress : EMPTY_PROGRESS;
  const effectiveCompletedTopicIds = canSaveProgress
    ? completedTopicLessonIds
    : EMPTY_COMPLETED_MAP;

  const applyServerProgress = useCallback(
    (nextProgress) => {
      if (!nextProgress) return;
      setLessonProgress({
        theory_read: Boolean(nextProgress.theory_read),
        simulation_completed: Boolean(nextProgress.simulation_completed),
        quiz_completed: Boolean(nextProgress.quiz_completed),
        is_completed: Boolean(nextProgress.is_completed),
        progress_percent: Number(nextProgress.progress_percent) || 0,
      });

      if (nextProgress.is_completed && currentLessonId) {
        setCompletedTopicLessonIds((prev) => ({
          ...prev,
          [currentLessonId]: true,
        }));
      }
    },
    [currentLessonId],
  );

  // Ghi nhận hoàn thành Lý thuyết (1 chiều, không bỏ tick)
  const handleMarkTheoryCompleted = useCallback(async () => {
    if (
      !canSaveProgress ||
      !currentLessonId ||
      effectiveProgress.theory_read ||
      isSavingProgress
    ) {
      return;
    }

    setIsSavingProgress(true);
    setProgressError("");
    try {
      const res = await updateMyLessonProgress(currentLessonId, {
        theory_read: true,
      });
      applyServerProgress(res?.data);
    } catch (error) {
      setProgressError(
        getApiErrorMessage(error, "Không thể lưu tiến độ lý thuyết."),
      );
    } finally {
      setIsSavingProgress(false);
    }
  }, [
    canSaveProgress,
    currentLessonId,
    effectiveProgress.theory_read,
    isSavingProgress,
    applyServerProgress,
  ]);

  const handleCompleteOverviewAndNext = async () => {
    if (canSaveProgress && !effectiveProgress.theory_read) {
      await handleMarkTheoryCompleted();
    }
    setActiveTab("simulation");
  };

  // Ghi nhận hoàn thành mô phỏng lên DB khi hoàn thành đủ N/N hoạt động con
  const syncSimulationCompletedToServer = useCallback(async () => {
    if (
      !canSaveProgress ||
      !currentLessonId ||
      effectiveProgress.simulation_completed ||
      isSavingProgress
    ) {
      return;
    }

    setIsSavingProgress(true);
    setProgressError("");
    try {
      const res = await updateMyLessonProgress(currentLessonId, {
        simulation_completed: true,
      });
      applyServerProgress(res?.data);
    } catch (error) {
      setProgressError(
        getApiErrorMessage(error, "Không thể lưu tiến độ mô phỏng."),
      );
    } finally {
      setIsSavingProgress(false);
    }
  }, [
    canSaveProgress,
    currentLessonId,
    effectiveProgress.simulation_completed,
    isSavingProgress,
    applyServerProgress,
  ]);

  const handleMarkActivityDone = useCallback(
    (activityId, allActivityIds) => {
      if (!canSaveProgress || !activityId) return;
      const validAll =
        Array.isArray(allActivityIds) && allActivityIds.length > 0
          ? allActivityIds
          : ["__main__"];

      const base =
        effectiveProgress.simulation_completed && !isPracticingAgain
          ? validAll
          : localCompletedIds;
      const next = base.includes(activityId) ? base : [...base, activityId];
      const validNext = validAll.filter((id) => next.includes(id));

      setLocalCompletedIds(validNext);

      if (
        validNext.length >= validAll.length &&
        !effectiveProgress.simulation_completed
      ) {
        syncSimulationCompletedToServer();
      }
    },
    [
      canSaveProgress,
      effectiveProgress.simulation_completed,
      isPracticingAgain,
      localCompletedIds,
      syncSimulationCompletedToServer,
    ],
  );

  const handleToggleActivityDone = useCallback(
    (activityId, allActivityIds) => {
      if (!canSaveProgress || !activityId) return;
      if (effectiveProgress.simulation_completed && !isPracticingAgain) return;

      const validAll =
        Array.isArray(allActivityIds) && allActivityIds.length > 0
          ? allActivityIds
          : ["__main__"];

      const next = localCompletedIds.includes(activityId)
        ? localCompletedIds.filter((id) => id !== activityId)
        : [...localCompletedIds, activityId];
      const validNext = validAll.filter((id) => next.includes(id));

      setLocalCompletedIds(validNext);

      if (
        validNext.length >= validAll.length &&
        !effectiveProgress.simulation_completed
      ) {
        syncSimulationCompletedToServer();
      }
    },
    [
      canSaveProgress,
      effectiveProgress.simulation_completed,
      isPracticingAgain,
      localCompletedIds,
      syncSimulationCompletedToServer,
    ],
  );

  // Làm lại tiến trình cục bộ trong phòng mô phỏng (KHÔNG làm mất ✓ đã lưu trên DB)
  const handleResetLocalProgress = useCallback(() => {
    setIsPracticingAgain(true);
    setLocalCompletedIds([]);
  }, []);

  const showQuizLoading =
    isLoadingQuiz ||
    (Boolean(currentLessonId) && quizData === null && !quizLoadError);

  // Quiz handlers
  const quizQuestions = useMemo(
    () => (Array.isArray(quizData?.questions) ? quizData.questions : []),
    [quizData],
  );
  const passScore = quizData?.pass_score ?? 5;

  const answerDetailByQuestionId = useMemo(() => {
    const map = {};
    const details = submitResult?.answers_detail;
    if (Array.isArray(details)) {
      for (const item of details) {
        if (item?.question_id) {
          map[item.question_id] = item;
        }
      }
    }
    return map;
  }, [submitResult]);

  const handleSelectOption = (questionId, optionId) => {
    if (!isAuthenticated || Boolean(submitResult) || isSubmittingQuiz) return;
    setSelectedAnswers((prev) => ({ ...prev, [questionId]: optionId }));
  };

  const handleSubmitQuiz = async () => {
    if (!canSaveProgress || isSubmittingQuiz || quizQuestions.length === 0) {
      return;
    }

    setIsSubmittingQuiz(true);
    setQuizSubmitError("");
    try {
      const answersPayload = quizQuestions.map((q) => ({
        question_id: q.id,
        selected_option_id: selectedAnswers[q.id] ?? null,
      }));
      const res = await submitQuiz(currentLessonId, answersPayload);
      const data = res?.data || null;
      setSubmitResult(data);

      if (data?.lesson_progress) {
        applyServerProgress(data.lesson_progress);
      }
    } catch (error) {
      setQuizSubmitError(
        getApiErrorMessage(
          error,
          "Không thể nộp bài lúc này. Vui lòng thử lại.",
        ),
      );
    } finally {
      setIsSubmittingQuiz(false);
    }
  };

  const handleRetryQuiz = () => {
    setSelectedAnswers({});
    setSubmitResult(null);
    setQuizSubmitError("");
  };

  const currentIndex = useMemo(() => {
    if (!experiment) return -1;
    return experiments.findIndex(
      (item) => item.lessonId === experiment.lessonId,
    );
  }, [experiments, experiment]);

  const completedSections = useMemo(() => {
    if (!canSaveProgress) return [];
    const list = [];
    if (effectiveProgress.theory_read) list.push("overview");
    if (effectiveProgress.simulation_completed) list.push("simulation");
    if (effectiveProgress.quiz_completed) list.push("quiz");
    return list;
  }, [canSaveProgress, effectiveProgress]);

  const completedCount = completedSections.length;
  const progressPercent = canSaveProgress
    ? effectiveProgress.progress_percent
    : 0;
  const isLessonCompleted = canSaveProgress && effectiveProgress.is_completed;

  const completedLessonsInSubject = useMemo(() => {
    if (!canSaveProgress) return 0;
    return experiments.filter(
      (item) => item.lessonId && effectiveCompletedTopicIds[item.lessonId],
    ).length;
  }, [canSaveProgress, experiments, effectiveCompletedTopicIds]);

  const SimulationComponent = experiment
    ? SIMULATION_REGISTRY[experiment.simulationKey] ||
      SIMULATION_REGISTRY[experiment.id] ||
      null
    : null;
  const hasRealSim = Boolean(SimulationComponent);

  const backHref = subject
    ? `/lop-${gradeNumber}/${subject.slug}`
    : `/lop-${gradeNumber}`;

  const simulationContextValue = useMemo(
    () => ({
      grade: gradeNumber,
      subject,
      experiment,
      isAuthenticated,
      canSaveProgress,
      serverSimCompleted: effectiveProgress.simulation_completed,
      isPracticingAgain,
      isSavingProgress,
      localCompletedIds,
      onMarkActivityDone: handleMarkActivityDone,
      onToggleActivityDone: handleToggleActivityDone,
      onResetLocalProgress: handleResetLocalProgress,
    }),
    [
      gradeNumber,
      subject,
      experiment,
      isAuthenticated,
      canSaveProgress,
      effectiveProgress.simulation_completed,
      isPracticingAgain,
      isSavingProgress,
      localCompletedIds,
      handleMarkActivityDone,
      handleToggleActivityDone,
      handleResetLocalProgress,
    ],
  );

  // ===== TRẠNG THÁI KHÔNG TÌM THẤY =====
  if (notFoundState) {
    return (
      <main className="min-h-[60vh] bg-background py-16">
        <div className="mx-auto max-w-xl px-4 text-center">
          <h1 className="text-2xl font-extrabold text-text-primary">
            Không tìm thấy bài học này
          </h1>
          <p className="mt-2 text-sm text-text-muted">
            Bài học bạn tìm kiếm không tồn tại hoặc chưa được xuất bản.
          </p>
          <Link
            href={backHref}
            className="mt-6 inline-flex items-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
          >
            ← Quay lại danh sách bài học
          </Link>
        </div>
      </main>
    );
  }

  // ===== TRẠNG THÁI LỖI TẢI BÀI HỌC =====
  if (lessonError && !isLoadingLesson) {
    return (
      <main className="min-h-[60vh] bg-background py-16">
        <div className="mx-auto max-w-xl px-4 text-center">
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6">
            <p className="text-sm font-semibold text-rose-800">{lessonError}</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={handleRetryLesson}
                className="cursor-pointer rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-primary-hover"
              >
                Thử tải lại
              </button>
              <Link
                href={backHref}
                className="rounded-xl border border-border bg-surface px-4 py-2 text-xs font-semibold text-text-secondary transition-colors hover:border-primary/40 hover:text-primary"
              >
                ← Quay lại
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  // ===== TRẠNG THÁI ĐANG TẢI BÀI HỌC =====
  if (isLoadingLesson || !experiment || !subject) {
    return (
      <main className="min-h-[75vh] bg-background">
        <section className="border-b border-border/60 bg-linear-to-br from-secondary-light via-surface to-[#fefce8]">
          <div className="mx-auto max-w-7xl space-y-3 px-4 py-8 sm:px-6 lg:px-8">
            <div className="h-8 w-80 animate-pulse rounded-lg bg-slate-200/80" />
            <div className="h-4 w-full max-w-2xl animate-pulse rounded bg-slate-200/60" />
          </div>
        </section>
        <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8 xl:col-span-9">
              <div className="h-14 animate-pulse rounded-2xl bg-slate-200/70" />
              <div className="h-64 animate-pulse rounded-2xl bg-slate-200/60" />
            </div>
            <div className="space-y-4 lg:col-span-4 xl:col-span-3">
              <div className="h-52 animate-pulse rounded-2xl bg-slate-200/70" />
              <div className="h-72 animate-pulse rounded-2xl bg-slate-200/60" />
            </div>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-[75vh] bg-background">
      {/* ===== 1. HEADER BÀI HỌC ===== */}
      <section className="relative overflow-hidden border-b border-border/60 bg-linear-to-br from-secondary-light via-surface to-[#fefce8]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_8%_18%,rgba(134,239,172,0.22),transparent_42%),radial-gradient(circle_at_92%_85%,rgba(250,204,21,0.16),transparent_44%)]"
        />

        <div className="relative mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <h1 className="text-2xl font-black tracking-tight text-text-primary sm:text-3xl">
                {experiment.title}
              </h1>

              {experiment.description && (
                <p className="mt-2 text-sm leading-relaxed text-text-muted sm:text-base">
                  {experiment.description}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0">
              <Link
                href={backHref}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-4 py-2 text-xs font-semibold text-text-secondary shadow-xs transition-colors hover:border-primary/40 hover:text-primary sm:text-sm"
              >
                ← Danh sách bài học
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ===== 2. NỘI DUNG CHÍNH (2 CỘT: BÀI HỌC | SIDEBAR MỤC LỤC) ===== */}
      <section className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
        {progressError && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700"
          >
            {progressError}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* CỘT CHÍNH */}
          <div className="space-y-6 lg:col-span-8 xl:col-span-9">
            {/* Thanh chuyển tab nội dung bài học */}
            <div
              role="tablist"
              aria-label="Các phần của bài học"
              className="flex flex-wrap gap-2 rounded-2xl border border-border/80 bg-surface p-2 shadow-xs"
            >
              {TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                const isDone = completedSections.includes(tab.id);
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-center text-xs font-bold transition-colors sm:text-sm ${
                      isActive
                        ? "bg-primary text-white shadow-xs"
                        : "text-text-secondary hover:bg-secondary-light hover:text-primary-dark"
                    }`}
                  >
                    {isDone && (
                      <span
                        aria-label="Đã hoàn thành"
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold ${
                          isActive
                            ? "bg-white text-primary"
                            : "bg-primary text-white"
                        }`}
                      >
                        ✓
                      </span>
                    )}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* ===== TAB 1: TỔNG QUAN & LÝ THUYẾT ===== */}
            {activeTab === "overview" && (
              <div className="space-y-5">
                {/* Minh họa & Mục tiêu */}
                <div className="overflow-hidden rounded-2xl border border-border/80 bg-surface shadow-xs">
                  <div
                    className={`flex flex-col items-center justify-between gap-4 border-b border-border/60 bg-linear-to-r px-6 py-5 sm:flex-row ${subject.bannerClass}`}
                  >
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-primary-dark">
                        Mục tiêu kiến thức cần đạt
                      </p>
                      <h2 className="mt-1 text-base font-extrabold text-text-primary sm:text-lg">
                        Sau bài học này, học sinh có thể:
                      </h2>
                    </div>
                    <div className="shrink-0">
                      {isImageUrl(experiment.thumbnail) ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={experiment.thumbnail}
                          alt={experiment.title}
                          className="h-24 w-auto object-contain"
                        />
                      ) : (
                        <ExperimentIllustration name={experiment.illustration} />
                      )}
                    </div>
                  </div>

                  <div className="p-5 sm:p-6">
                    {experiment.objectives.length > 0 ? (
                      <ul className="space-y-2.5">
                        {experiment.objectives.map((obj) => (
                          <li
                            key={obj}
                            className="flex items-start gap-2.5 text-sm leading-relaxed text-text-secondary"
                          >
                            <span
                              className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-light text-xs font-bold text-primary-dark"
                              aria-hidden="true"
                            >
                              ✓
                            </span>
                            <span>{obj}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-text-muted">
                        Chưa có mục tiêu bài học cho nội dung này.
                      </p>
                    )}
                  </div>
                </div>

                {/* Kiến thức trọng tâm */}
                <div className="rounded-2xl border border-border/80 bg-surface p-5 shadow-xs sm:p-6">
                  <h2 className="text-base font-extrabold text-text-primary sm:text-lg">
                    Kiến thức trọng tâm
                  </h2>

                  {experiment.theory.length > 0 ? (
                    <div className="mt-3.5 space-y-3 text-sm leading-relaxed text-text-secondary">
                      {experiment.theory.map((block, i) => (
                        <div
                          key={block.heading || i}
                          className="rounded-xl border border-border/70 bg-background p-4"
                        >
                          {block.heading && (
                            <h3 className="text-sm font-bold text-text-primary">
                              {block.heading}
                            </h3>
                          )}
                          <p className="mt-1.5 whitespace-pre-line">
                            {block.body}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-3 text-sm text-text-muted">
                      Chưa có nội dung kiến thức trọng tâm cho bài học này.
                    </p>
                  )}
                </div>

                {/* Các hoạt động thành phần (nếu có) */}
                {Array.isArray(experiment.activities) &&
                  experiment.activities.length > 0 && (
                    <div className="rounded-2xl border border-border/80 bg-surface p-5 shadow-xs sm:p-6">
                      <h2 className="text-base font-extrabold text-text-primary sm:text-lg">
                        Các hoạt động thí nghiệm thành phần
                      </h2>
                      <div className="mt-3.5 space-y-3">
                        {experiment.activities.map((act, idx) => (
                          <div
                            key={act.id}
                            className="rounded-xl border border-border/80 bg-background p-4"
                          >
                            <div className="flex items-center gap-2">
                              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">
                                {idx + 1}
                              </span>
                              <h3 className="text-sm font-bold text-primary-dark">
                                {act.title}
                              </h3>
                            </div>
                            {act.description && (
                              <p className="mt-2 text-xs leading-relaxed text-text-secondary sm:text-sm">
                                {act.description}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                {/* Dụng cụ & nguyên liệu mô phỏng */}
                {experiment.materials.length > 0 && (
                  <div className="rounded-2xl border border-border/80 bg-surface p-5 shadow-xs">
                    <h2 className="text-sm font-extrabold tracking-wide text-text-primary">
                      Dụng cụ &amp; nguyên liệu mô phỏng
                    </h2>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {experiment.materials.map((mat) => (
                        <span
                          key={mat}
                          className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-text-secondary"
                        >
                          {mat}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Thanh hành động mục 1 */}
                <div className="flex flex-wrap items-center justify-end gap-2">
                  {canSaveProgress ? (
                    <>
                      <button
                        type="button"
                        disabled={
                          effectiveProgress.theory_read || isSavingProgress
                        }
                        onClick={handleMarkTheoryCompleted}
                        className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                          effectiveProgress.theory_read
                            ? "cursor-default border-emerald-300 bg-emerald-50 text-emerald-800"
                            : "cursor-pointer border-border bg-surface text-text-secondary hover:border-primary/40 hover:text-primary disabled:opacity-60"
                        }`}
                      >
                        {effectiveProgress.theory_read
                          ? "✓ Đã hoàn thành lý thuyết"
                          : isSavingProgress
                            ? "Đang lưu..."
                            : "Đánh dấu hoàn thành"}
                      </button>

                      <button
                        type="button"
                        disabled={isSavingProgress}
                        onClick={handleCompleteOverviewAndNext}
                        className="cursor-pointer rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-primary-hover disabled:opacity-60"
                      >
                        {effectiveProgress.theory_read
                          ? "Sang mô phỏng →"
                          : "Hoàn thành & Sang mô phỏng →"}
                      </button>
                    </>
                  ) : (
                    <>
                      <Link
                        href="/dang-nhap"
                        className="rounded-xl border border-primary/40 bg-secondary-light px-3.5 py-2 text-xs font-semibold text-primary-dark transition-colors hover:bg-primary hover:text-white"
                      >
                        Đăng nhập để lưu tiến độ
                      </Link>
                      <button
                        type="button"
                        onClick={() => setActiveTab("simulation")}
                        className="cursor-pointer rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-primary-hover"
                      >
                        Sang mô phỏng →
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* ===== TAB 2: PHÒNG THÍ NGHIỆM MÔ PHỎNG ===== */}
            {activeTab === "simulation" && (
              <div className="space-y-4">
                {hasRealSim ? (
                  <SimulationProvider value={simulationContextValue}>
                    {createElement(SimulationComponent, {
                      grade: gradeNumber,
                      subject,
                      experiment,
                      backHref,
                    })}
                  </SimulationProvider>
                ) : (
                  <div className="rounded-2xl border border-border/80 bg-surface p-8 text-center shadow-xs">
                    <div className="mx-auto flex justify-center">
                      <ExperimentIllustration name={experiment.illustration} />
                    </div>
                    <h2 className="mt-4 text-base font-extrabold text-text-primary">
                      Mô phỏng tương tác cho bài học này đang được phát triển
                    </h2>
                    <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-text-muted sm:text-sm">
                      Phòng thí nghiệm ảo sẽ tự động hiển thị tại đây ngay khi
                      được cập nhật.
                    </p>
                  </div>
                )}

                {/* Thanh chuyển sang Câu hỏi củng cố */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/80 bg-surface px-5 py-4 shadow-xs">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                        effectiveProgress.simulation_completed
                          ? "bg-emerald-600 text-white"
                          : "bg-primary-light text-primary-dark"
                      }`}
                    >
                      {effectiveProgress.simulation_completed ? "✓" : "2"}
                    </span>
                    <p className="text-xs font-bold text-text-primary sm:text-sm">
                      {!isAuthenticated
                        ? "Đăng nhập để lưu trạng thái hoàn thành mô phỏng"
                        : effectiveProgress.simulation_completed
                          ? "Đã hoàn thành mục Thí nghiệm mô phỏng"
                          : hasRealSim
                            ? "Hoàn thành các hoạt động mô phỏng phía trên để hệ thống ghi nhận"
                            : "Mô phỏng tương tác chưa sẵn sàng cho bài học này"}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveTab("quiz")}
                    className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                      effectiveProgress.simulation_completed
                        ? "bg-primary text-white shadow-xs hover:bg-primary-hover"
                        : "border border-border bg-background text-text-secondary hover:border-primary/40 hover:text-primary"
                    }`}
                  >
                    {effectiveProgress.simulation_completed
                      ? "Tiếp tục làm Câu hỏi củng cố →"
                      : "Sang Câu hỏi củng cố →"}
                  </button>
                </div>
              </div>
            )}

            {/* ===== TAB 3: CÂU HỎI CỦNG CỐ (QUIZ) ===== */}
            {activeTab === "quiz" && (
              <div className="rounded-2xl border border-border/80 bg-surface p-5 shadow-xs sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-4">
                  <div>
                    <h2 className="text-base font-extrabold text-text-primary sm:text-lg">
                      Câu hỏi củng cố kiến thức
                    </h2>
                    <p className="mt-0.5 text-xs text-text-muted">
                      Chọn đáp án đúng nhất cho từng câu hỏi. Đạt từ {passScore}
                      /10 điểm để hoàn thành mục Quiz.
                    </p>
                  </div>
                </div>

                {/* Đang tải câu hỏi từ API */}
                {showQuizLoading && (
                  <div className="mt-5 space-y-4" aria-hidden="true">
                    {[0, 1, 2].map((idx) => (
                      <div
                        key={`quiz-skeleton-${idx}`}
                        className="space-y-3 rounded-xl border border-border/80 bg-background/70 p-4"
                      >
                        <div className="h-5 w-3/4 animate-pulse rounded bg-slate-200/80" />
                        <div className="h-10 w-full animate-pulse rounded-xl bg-slate-200/60" />
                        <div className="h-10 w-full animate-pulse rounded-xl bg-slate-200/60" />
                      </div>
                    ))}
                  </div>
                )}

                {/* Lỗi tải câu hỏi */}
                {!showQuizLoading && quizLoadError && (
                  <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-5 text-center">
                    <p className="text-sm font-semibold text-rose-800">
                      {quizLoadError}
                    </p>
                    <button
                      type="button"
                      onClick={handleRetryQuizLoad}
                      className="mt-3 cursor-pointer rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary-hover"
                    >
                      Thử tải lại
                    </button>
                  </div>
                )}

                {/* Bài học chưa có câu hỏi nào */}
                {!showQuizLoading &&
                  !quizLoadError &&
                  quizQuestions.length === 0 && (
                    <div className="mt-5 rounded-xl border border-border bg-background p-6 text-center">
                      <p className="text-sm font-semibold text-text-primary">
                        Bài học này chưa có câu hỏi củng cố
                      </p>
                      <p className="mt-1 text-xs text-text-muted">
                        Nội dung câu hỏi sẽ sớm được bổ sung.
                      </p>
                    </div>
                  )}

                {/* Danh sách câu hỏi từ API */}
                {!showQuizLoading &&
                  !quizLoadError &&
                  quizQuestions.length > 0 && (
                    <>
                      {!isAuthenticated && (
                        <div className="mt-4 flex flex-col items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-3 sm:flex-row sm:items-center">
                          <p className="text-xs leading-relaxed text-amber-900 sm:text-sm">
                            Bạn cần <strong>đăng nhập</strong> để chọn đáp án,
                            nộp bài chấm điểm và lưu tiến độ hoàn thành.
                          </p>
                          <Link
                            href="/dang-nhap"
                            className="shrink-0 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-primary-hover"
                          >
                            Đăng nhập ngay
                          </Link>
                        </div>
                      )}

                      {submitResult && (
                        <div
                          className={`mt-4 flex flex-col justify-between gap-3 rounded-xl border px-4 py-3.5 sm:flex-row sm:items-center ${
                            submitResult.passed
                              ? "border-emerald-200 bg-emerald-50"
                              : "border-amber-200 bg-amber-50"
                          }`}
                        >
                          <div>
                            <p
                              className={`text-sm font-extrabold ${
                                submitResult.passed
                                  ? "text-emerald-800"
                                  : "text-amber-900"
                              }`}
                            >
                              {submitResult.passed
                                ? "🎉 Chúc mừng! Bạn đã đạt yêu cầu bài kiểm tra."
                                : `Chưa đạt yêu cầu (cần từ ${submitResult.pass_score ?? passScore}/10 điểm).`}
                            </p>
                            <p className="mt-0.5 text-xs text-text-secondary">
                              Điểm số:{" "}
                              <strong className="text-text-primary">
                                {submitResult.score}/10
                              </strong>{" "}
                              • Trả lời đúng{" "}
                              <strong className="text-text-primary">
                                {submitResult.correct_count}/
                                {submitResult.total_questions}
                              </strong>{" "}
                              câu
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={handleRetryQuiz}
                            className="shrink-0 cursor-pointer rounded-xl border border-primary bg-surface px-4 py-2 text-xs font-bold text-primary transition-colors hover:bg-primary hover:text-white"
                          >
                            ↺ Làm lại bài
                          </button>
                        </div>
                      )}

                      {quizSubmitError && (
                        <div
                          role="alert"
                          className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700"
                        >
                          {quizSubmitError}
                        </div>
                      )}

                      <div className="mt-5 space-y-5">
                        {quizQuestions.map((q, qIdx) => {
                          const detail = answerDetailByQuestionId[q.id];
                          const chosenOptionId = detail
                            ? detail.selected_option_id
                            : selectedAnswers[q.id];

                          return (
                            <div
                              key={q.id}
                              className="rounded-xl border border-border/80 bg-background/70 p-4"
                            >
                              <p className="text-sm font-bold text-text-primary">
                                Câu {qIdx + 1}: {q.content}
                              </p>

                              <div className="mt-3 space-y-2">
                                {(q.options || []).map((opt, optIdx) => {
                                  const isSelected = chosenOptionId === opt.id;
                                  const isCorrect =
                                    detail &&
                                    opt.id === detail.correct_option_id;

                                  let optionStyle =
                                    "border-border bg-surface text-text-secondary hover:border-primary/40 hover:bg-secondary-light/50";
                                  if (submitResult && detail) {
                                    if (isCorrect) {
                                      optionStyle =
                                        "border-emerald-400 bg-emerald-50 text-emerald-900 font-semibold";
                                    } else if (isSelected && !isCorrect) {
                                      optionStyle =
                                        "border-rose-300 bg-rose-50 text-rose-900";
                                    } else {
                                      optionStyle =
                                        "border-border bg-surface text-text-muted";
                                    }
                                  } else if (isSelected) {
                                    optionStyle =
                                      "border-primary bg-secondary-light text-primary-dark font-semibold";
                                  } else if (!isAuthenticated) {
                                    optionStyle =
                                      "border-border bg-surface/80 text-text-secondary opacity-85";
                                  }

                                  return (
                                    <button
                                      key={opt.id}
                                      type="button"
                                      disabled={
                                        !isAuthenticated ||
                                        Boolean(submitResult) ||
                                        isSubmittingQuiz
                                      }
                                      onClick={() =>
                                        handleSelectOption(q.id, opt.id)
                                      }
                                      className={`flex w-full items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-xs leading-relaxed transition-colors sm:text-sm ${
                                        !isAuthenticated ||
                                        Boolean(submitResult) ||
                                        isSubmittingQuiz
                                          ? "cursor-default"
                                          : "cursor-pointer"
                                      } ${optionStyle}`}
                                    >
                                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current text-[11px] font-bold">
                                        {String.fromCharCode(65 + optIdx)}
                                      </span>
                                      <span>{opt.option_text}</span>
                                    </button>
                                  );
                                })}
                              </div>

                              {submitResult && detail?.explanation && (
                                <p className="mt-3 rounded-lg bg-surface px-3 py-2 text-xs leading-relaxed text-text-secondary">
                                  <strong className="text-primary-dark">
                                    Giải thích:{" "}
                                  </strong>
                                  {detail.explanation}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-4">
                        {submitResult ? (
                          <p className="text-sm font-bold text-primary-dark">
                            Kết quả: {submitResult.score}/10 điểm (
                            {submitResult.correct_count}/
                            {submitResult.total_questions} câu đúng)
                          </p>
                        ) : isAuthenticated ? (
                          <p className="text-xs text-text-muted">
                            Đã chọn {Object.keys(selectedAnswers).length}/
                            {quizQuestions.length} câu
                          </p>
                        ) : (
                          <p className="text-xs text-text-muted">
                            Đăng nhập để làm và nộp bài kiểm tra.
                          </p>
                        )}

                        <div className="flex items-center gap-2">
                          {!isAuthenticated ? (
                            <Link
                              href="/dang-nhap"
                              className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-primary-hover"
                            >
                              Đăng nhập để nộp bài
                            </Link>
                          ) : submitResult ? (
                            <button
                              type="button"
                              onClick={handleRetryQuiz}
                              className="cursor-pointer rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-primary-hover"
                            >
                              ↺ Làm lại bài
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={handleSubmitQuiz}
                              disabled={
                                isSubmittingQuiz ||
                                Object.keys(selectedAnswers).length <
                                  quizQuestions.length
                              }
                              className="cursor-pointer rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {isSubmittingQuiz
                                ? "Đang chấm điểm..."
                                : "Nộp bài & Chấm điểm"}
                            </button>
                          )}
                        </div>
                      </div>
                    </>
                  )}
              </div>
            )}
          </div>

          {/* ===== SIDEBAR PHẢI: TIẾN ĐỘ HOÀN THÀNH & DANH SÁCH BÀI HỌC ===== */}
          <aside className="space-y-4 lg:col-span-4 xl:col-span-3">
            {/* Thẻ tiến độ hoàn thành các mục của bài hiện tại */}
            <div className="rounded-2xl border border-border/80 bg-surface p-4 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-extrabold tracking-wide text-text-primary sm:text-sm">
                  Tiến độ bài học
                </h2>
                {canSaveProgress && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      isLessonCompleted
                        ? "bg-primary text-white"
                        : "bg-primary-light text-primary-dark"
                    }`}
                  >
                    {completedCount}/{TABS.length} mục ({progressPercent}%)
                  </span>
                )}
              </div>

              {!isAuthenticated ? (
                <div className="mt-3 rounded-xl border border-dashed border-primary/40 bg-secondary-light/60 p-3.5 text-center">
                  <p className="text-xs leading-relaxed text-text-secondary">
                    Đăng nhập để lưu tiến độ học tập và đồng bộ kết quả bài làm
                    của bạn.
                  </p>
                  <Link
                    href="/dang-nhap"
                    className="mt-2.5 inline-flex w-full items-center justify-center rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-primary-hover"
                  >
                    Đăng nhập ngay
                  </Link>
                </div>
              ) : (
                <>
                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-primary transition-[width] duration-300"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>

                  <ul className="mt-3 space-y-1.5">
                    {TABS.map((tab) => {
                      const isDone = completedSections.includes(tab.id);
                      const isOverview = tab.id === "overview";
                      const isSim = tab.id === "simulation";
                      const isQuiz = tab.id === "quiz";

                      return (
                        <li
                          key={tab.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-border/60 bg-background/70 px-3 py-2 text-xs"
                        >
                          <button
                            type="button"
                            onClick={() => setActiveTab(tab.id)}
                            className={`cursor-pointer truncate text-left font-medium transition-colors hover:text-primary ${
                              isDone
                                ? "text-primary-dark line-through decoration-primary/50"
                                : "text-text-secondary"
                            }`}
                          >
                            {tab.label}
                          </button>

                          {isOverview && (
                            <button
                              type="button"
                              disabled={isDone || isSavingProgress}
                              onClick={handleMarkTheoryCompleted}
                              aria-label={
                                isDone
                                  ? "Đã hoàn thành Tổng quan & Lý thuyết"
                                  : "Đánh dấu hoàn thành Tổng quan & Lý thuyết"
                              }
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-[11px] font-bold transition-colors ${
                                isDone
                                  ? "cursor-default border-emerald-600 bg-emerald-600 text-white"
                                  : "cursor-pointer border-slate-300 bg-surface text-transparent hover:border-primary"
                              }`}
                            >
                              ✓
                            </button>
                          )}

                          {isSim && (
                            <button
                              type="button"
                              onClick={() => setActiveTab("simulation")}
                              className={`shrink-0 cursor-pointer rounded-md px-2 py-0.5 text-[10px] font-extrabold transition-colors ${
                                isDone
                                  ? "bg-emerald-600 text-white"
                                  : "border border-slate-200 bg-surface text-text-muted hover:border-primary/40"
                              }`}
                            >
                              {isDone ? "✓ Xong" : "Làm ngay"}
                            </button>
                          )}

                          {isQuiz && (
                            <button
                              type="button"
                              onClick={() => setActiveTab("quiz")}
                              title={`Đạt từ ${passScore}/10 điểm để hoàn thành`}
                              className={`shrink-0 cursor-pointer rounded-md px-2 py-0.5 text-[10px] font-extrabold transition-colors ${
                                isDone
                                  ? "bg-emerald-600 text-white"
                                  : "border border-slate-200 bg-surface text-text-muted hover:border-primary/40"
                              }`}
                            >
                              {isDone ? "✓ Đạt" : `≥ ${passScore}đ`}
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>

                  {isLessonCompleted && (
                    <p className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-center text-xs font-bold text-emerald-800">
                      🎉 Bạn đã hoàn thành bài học này!
                    </p>
                  )}
                </>
              )}
            </div>

            {/* Danh sách bài học trong môn */}
            <div className="sticky top-20 rounded-2xl border border-border/80 bg-surface p-4 shadow-xs">
              <div className="flex items-center justify-between gap-2 border-b border-border/70 pb-3">
                <div>
                  <h2 className="text-xs font-extrabold tracking-wide text-text-primary sm:text-sm">
                    Bài học {subject.shortLabel}
                  </h2>
                  {canSaveProgress && (
                    <p className="mt-0.5 text-[11px] text-text-muted">
                      Đã xong {completedLessonsInSubject}/{experiments.length}{" "}
                      bài
                    </p>
                  )}
                </div>
                {currentIndex >= 0 && (
                  <span className="rounded-full bg-primary-light px-2 py-0.5 text-[11px] font-bold text-primary-dark">
                    {currentIndex + 1}/{experiments.length}
                  </span>
                )}
              </div>

              <ul className="mt-3 max-h-[52vh] space-y-1.5 overflow-y-auto pr-1">
                {experiments.map((item, idx) => {
                  const isCurrent = item.lessonId === experiment.lessonId;
                  const itemDone =
                    canSaveProgress &&
                    Boolean(item.lessonId) &&
                    Boolean(effectiveCompletedTopicIds[item.lessonId]);
                  const itemSlug = item.slug || item.id;

                  return (
                    <li key={item.lessonId || item.id}>
                      <Link
                        href={`/lop-${gradeNumber}/${subject.slug}/${itemSlug}`}
                        className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-xs transition-colors ${
                          isCurrent
                            ? "border-primary/40 bg-secondary-light font-bold text-primary-dark"
                            : "border-transparent text-text-secondary hover:border-border hover:bg-background hover:text-text-primary"
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                            itemDone
                              ? "bg-emerald-600 text-white"
                              : isCurrent
                                ? "bg-primary text-white"
                                : "bg-slate-100 text-text-muted"
                          }`}
                        >
                          {itemDone ? "✓" : idx + 1}
                        </span>
                        <span className="min-w-0 flex-1 leading-snug">
                          {item.title}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
