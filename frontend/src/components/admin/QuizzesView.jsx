"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ADMIN_INPUT_CLASS,
  ADMIN_LABEL_CLASS,
  AdminButton,
  AdminConfirmDialog,
  AdminDrawer,
  AdminEmptyState,
  AdminErrorState,
  AdminModal,
  AdminNotice,
  AdminPageHeader,
  AdminTableSkeleton,
  formatIndex,
} from "@/components/admin/AdminPrimitives";
import {
  CheckCircleIcon,
  EditIcon,
  PlusIcon,
  TrashIcon,
  UploadListIcon,
} from "@/components/icons/AdminIcons";
import { getApiErrorMessage, getApiFieldErrors } from "@/lib/axios";
import {
  createAdminQuestion,
  createAdminQuestionsBulk,
  deleteAdminQuestion,
  getAdminGrades,
  getAdminLessonQuestions,
  getAdminLessons,
  getAdminTopics,
  updateAdminQuestion,
} from "@/services/adminService";

const OPTION_LETTERS = ["A", "B", "C", "D", "E", "F"];

function makeDefaultOptions() {
  return [
    { option_text: "", is_correct: true },
    { option_text: "", is_correct: false },
    { option_text: "", is_correct: false },
    { option_text: "", is_correct: false },
  ];
}

function makeBulkRow() {
  return {
    content: "",
    explanation: "",
    options: makeDefaultOptions(),
  };
}

const SAMPLE_BULK_JSON = JSON.stringify(
  [
    {
      content: "Đơn vị đo chiều dài hợp pháp trong hệ SI là gì?",
      explanation: "Trong hệ đo lường quốc tế SI, đơn vị đo chiều dài là mét (m).",
      options: [
        { option_text: "Mét (m)", is_correct: true },
        { option_text: "Kilôgam (kg)", is_correct: false },
        { option_text: "Giây (s)", is_correct: false },
        { option_text: "Lít (L)", is_correct: false },
      ],
    },
  ],
  null,
  2,
);

function validateQuestionItem(item, indexLabel = "") {
  const prefix = indexLabel ? `${indexLabel}: ` : "";
  const content = String(item?.content || "").trim();
  if (content.length < 2) {
    return `${prefix}Nội dung câu hỏi phải có ít nhất 2 ký tự.`;
  }

  const rawOptions = Array.isArray(item?.options) ? item.options : [];
  if (rawOptions.length < 2 || rawOptions.length > 6) {
    return `${prefix}Mỗi câu hỏi cần từ 2 đến 6 đáp án.`;
  }

  const seen = new Set();
  let correctCount = 0;

  for (let i = 0; i < rawOptions.length; i += 1) {
    const text = String(rawOptions[i]?.option_text || "").trim();
    if (!text) {
      return `${prefix}Đáp án ${OPTION_LETTERS[i] || i + 1} không được để trống.`;
    }
    const key = text.toLowerCase();
    if (seen.has(key)) {
      return `${prefix}Các đáp án không được trùng nội dung nhau.`;
    }
    seen.add(key);
    if (Boolean(rawOptions[i]?.is_correct)) {
      correctCount += 1;
    }
  }

  if (correctCount !== 1) {
    return `${prefix}Mỗi câu hỏi phải chọn chính xác 1 đáp án đúng.`;
  }

  return null;
}

export default function QuizzesView() {
  const searchParams = useSearchParams();
  const initialLessonParam = searchParams.get("lesson_id") || "";

  const [grades, setGrades] = useState([]);
  const [topics, setTopics] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [isLoadingMeta, setIsLoadingMeta] = useState(true);

  const [gradeId, setGradeId] = useState("");
  const [topicId, setTopicId] = useState("");
  const [lessonId, setLessonId] = useState(initialLessonParam);

  const [questions, setQuestions] = useState([]);
  const [questionsReloadTick, setQuestionsReloadTick] = useState(0);
  const [questionsLoadedKey, setQuestionsLoadedKey] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [qContent, setQContent] = useState("");
  const [qExplanation, setQExplanation] = useState("");
  const [qOrderIndex, setQOrderIndex] = useState("");
  const [qOptions, setQOptions] = useState(makeDefaultOptions());
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkTab, setBulkTab] = useState("visual");
  const [bulkRows, setBulkRows] = useState([makeBulkRow()]);
  const [bulkJsonText, setBulkJsonText] = useState("");
  const [bulkError, setBulkError] = useState("");
  const [isBulkSaving, setIsBulkSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([getAdminGrades(), getAdminTopics(), getAdminLessons()])
      .then(([gradesRes, topicsRes, lessonsRes]) => {
        if (!active) return;
        const g = Array.isArray(gradesRes?.data) ? gradesRes.data : [];
        const t = Array.isArray(topicsRes?.data) ? topicsRes.data : [];
        const l = Array.isArray(lessonsRes?.data) ? lessonsRes.data : [];
        setGrades(g);
        setTopics(t);
        setLessons(l);

        if (initialLessonParam) {
          const found = l.find(
            (item) => String(item.id) === String(initialLessonParam),
          );
          if (found) {
            setLessonId(String(found.id));
            setTopicId(String(found.topic_id || ""));
            setGradeId(String(found.grade?.id || found.topic?.grade_id || ""));
          }
        }
      })
      .catch(() => {
        // Keep empty selector lists; error displays if user fetches questions
      })
      .finally(() => {
        if (active) {
          setIsLoadingMeta(false);
        }
      });

    return () => {
      active = false;
    };
  }, [initialLessonParam]);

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

  const selectedLesson = useMemo(
    () => lessons.find((l) => String(l.id) === String(lessonId)) || null,
    [lessons, lessonId],
  );

  const lessonsMissingQuiz = useMemo(
    () => lessons.filter((l) => (l.questions_count || 0) === 0).slice(0, 8),
    [lessons],
  );

  const questionsRequestKey = lessonId
    ? `${lessonId}|${questionsReloadTick}`
    : "";
  const isLoadingQuestions =
    Boolean(lessonId) && questionsLoadedKey !== questionsRequestKey;

  useEffect(() => {
    if (!lessonId) return undefined;
    let active = true;
    getAdminLessonQuestions(lessonId)
      .then((response) => {
        if (!active) return;
        const list = Array.isArray(response?.data) ? response.data : [];
        setQuestions(list);
        setErrorMessage("");
        setLessons((prev) =>
          prev.map((item) =>
            String(item.id) === String(lessonId)
              ? { ...item, questions_count: list.length }
              : item,
          ),
        );
      })
      .catch((error) => {
        if (!active) return;
        setErrorMessage(
          getApiErrorMessage(error, "Không thể tải danh sách câu hỏi."),
        );
      })
      .finally(() => {
        if (active) {
          setQuestionsLoadedKey(questionsRequestKey);
        }
      });

    return () => {
      active = false;
    };
  }, [lessonId, questionsRequestKey]);

  const loadQuestions = () => setQuestionsReloadTick((n) => n + 1);

  function openCreateModal() {
    setEditingQuestion(null);
    setQContent("");
    setQExplanation("");
    setQOrderIndex("");
    setQOptions(makeDefaultOptions());
    setFormError("");
    setFieldErrors({});
    setModalOpen(true);
  }

  function openEditModal(question) {
    setEditingQuestion(question);
    setQContent(question.content || "");
    setQExplanation(question.explanation || "");
    setQOrderIndex(String(question.order_index ?? 0));
    const opts = Array.isArray(question.options)
      ? question.options.map((opt) => ({
          option_text: opt.option_text || "",
          is_correct: Boolean(opt.is_correct),
        }))
      : makeDefaultOptions();
    setQOptions(opts.length >= 2 ? opts : makeDefaultOptions());
    setFormError("");
    setFieldErrors({});
    setModalOpen(true);
  }

  async function handleSaveSingle(event) {
    event.preventDefault();
    if (isSaving || !lessonId) return;

    setFormError("");
    setFieldErrors({});

    const validationErr = validateQuestionItem({
      content: qContent,
      options: qOptions,
    });
    if (validationErr) {
      setFormError(validationErr);
      return;
    }

    const payload = {
      lesson_id: Number(lessonId),
      content: qContent.trim(),
      explanation: qExplanation.trim() || null,
      options: qOptions.map((opt) => ({
        option_text: opt.option_text.trim(),
        is_correct: Boolean(opt.is_correct),
      })),
    };

    if (qOrderIndex.trim() !== "") {
      const parsedOrder = Number(qOrderIndex);
      if (!Number.isInteger(parsedOrder) || parsedOrder < 0) {
        setFieldErrors({
          order_index: ["Thứ tự phải là số nguyên lớn hơn hoặc bằng 0."],
        });
        return;
      }
      payload.order_index = parsedOrder;
    } else if (editingQuestion) {
      setFieldErrors({
        order_index: ["Thứ tự không được để trống khi cập nhật."],
      });
      return;
    }

    setIsSaving(true);
    try {
      if (editingQuestion) {
        const res = await updateAdminQuestion(editingQuestion.id, payload);
        setNotice({
          tone: "success",
          message: res?.message || "Đã cập nhật câu hỏi.",
        });
      } else {
        const res = await createAdminQuestion(payload);
        setNotice({
          tone: "success",
          message: res?.message || "Đã thêm câu hỏi mới.",
        });
      }
      setModalOpen(false);
      loadQuestions();
    } catch (error) {
      setFieldErrors(getApiFieldErrors(error));
      setFormError(getApiErrorMessage(error, "Không thể lưu câu hỏi."));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSaveBulk() {
    if (isBulkSaving || !lessonId) return;
    setBulkError("");

    let parsedQuestions = [];
    if (bulkTab === "json") {
      try {
        const data = JSON.parse(bulkJsonText);
        if (!Array.isArray(data)) {
          setBulkError(
            "Dữ liệu JSON phải là một mảng danh sách câu hỏi (bắt đầu bằng [ và kết thúc bằng ]).",
          );
          return;
        }
        parsedQuestions = data;
      } catch {
        setBulkError("Cú pháp JSON chưa hợp lệ. Vui lòng kiểm tra dấu ngoặc và dấu phẩy.");
        return;
      }
    } else {
      parsedQuestions = bulkRows;
    }

    if (parsedQuestions.length < 1 || parsedQuestions.length > 50) {
      setBulkError("Số lượng câu hỏi nhập hàng loạt phải từ 1 đến 50 câu.");
      return;
    }

    const normalizedPayload = [];
    for (let i = 0; i < parsedQuestions.length; i += 1) {
      const item = parsedQuestions[i];
      const err = validateQuestionItem(item, `Câu ${i + 1}`);
      if (err) {
        setBulkError(err);
        return;
      }
      normalizedPayload.push({
        content: String(item.content).trim(),
        explanation: item.explanation ? String(item.explanation).trim() : null,
        options: item.options.map((opt) => ({
          option_text: String(opt.option_text).trim(),
          is_correct: Boolean(opt.is_correct),
        })),
      });
    }

    setIsBulkSaving(true);
    try {
      const res = await createAdminQuestionsBulk(
        Number(lessonId),
        normalizedPayload,
      );
      setBulkOpen(false);
      setBulkRows([makeBulkRow()]);
      setBulkJsonText("");
      setNotice({
        tone: "success",
        message:
          res?.message || `Đã tạo thành công ${normalizedPayload.length} câu hỏi.`,
      });
      loadQuestions();
    } catch (error) {
      setBulkError(
        getApiErrorMessage(error, "Không thể nhập hàng loạt câu hỏi."),
      );
    } finally {
      setIsBulkSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    setDeleteError("");
    try {
      const res = await deleteAdminQuestion(deleteTarget.id);
      setDeleteTarget(null);
      setNotice({
        tone: "success",
        message: res?.message || "Đã xóa câu hỏi.",
      });
      loadQuestions();
    } catch (error) {
      setDeleteError(getApiErrorMessage(error, "Không thể xóa câu hỏi."));
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="Ngân hàng câu hỏi Quiz"
        actions={
          lessonId && (
            <>
              <AdminButton
                variant="secondary"
                onClick={() => {
                  setBulkError("");
                  setBulkOpen(true);
                }}
              >
                <UploadListIcon className="h-4 w-4" />
                <span>Nhập hàng loạt</span>
              </AdminButton>
              <AdminButton variant="primary" onClick={openCreateModal}>
                <PlusIcon className="h-4 w-4" />
                <span>Thêm câu hỏi</span>
              </AdminButton>
            </>
          )
        }
      />

      <AdminNotice
        tone={notice?.tone}
        message={notice?.message}
        onDismiss={() => setNotice(null)}
      />

      <section
        aria-label="Chọn bài học để quản lý câu hỏi"
        className="mb-5 grid grid-cols-1 gap-3 rounded-xl border border-admin-border bg-admin-surface p-4 sm:grid-cols-3"
      >
        <div>
          <label
            htmlFor="quiz-grade-select"
            className="mb-1 block text-xs font-semibold text-admin-ink-muted"
          >
            Khối lớp
          </label>
          <select
            id="quiz-grade-select"
            disabled={isLoadingMeta}
            value={gradeId}
            onChange={(e) => {
              setGradeId(e.target.value);
              setTopicId("");
              setLessonId("");
            }}
            className={ADMIN_INPUT_CLASS}
          >
            <option value="">Tất cả khối lớp</option>
            {grades.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="quiz-topic-select"
            className="mb-1 block text-xs font-semibold text-admin-ink-muted"
          >
            Chủ đề
          </label>
          <select
            id="quiz-topic-select"
            disabled={isLoadingMeta}
            value={topicId}
            onChange={(e) => {
              setTopicId(e.target.value);
              setLessonId("");
            }}
            className={ADMIN_INPUT_CLASS}
          >
            <option value="">Tất cả chủ đề</option>
            {filteredTopics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.grade?.name ? `${t.grade.name} - ` : ""}
                {t.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="quiz-lesson-select"
            className="mb-1 block text-xs font-semibold text-admin-ink-muted"
          >
            Bài học cần biên tập Quiz
          </label>
          <select
            id="quiz-lesson-select"
            disabled={isLoadingMeta}
            value={lessonId}
            onChange={(e) => setLessonId(e.target.value)}
            className={ADMIN_INPUT_CLASS}
          >
            <option value="">Chọn một bài học...</option>
            {filteredLessons.map((l) => (
              <option key={l.id} value={l.id}>
                {l.title} ({l.questions_count || 0} câu)
              </option>
            ))}
          </select>
        </div>
      </section>

      {!lessonId && (
        <section className="rounded-xl border border-admin-border bg-admin-surface p-6">
          <h2 className="text-base font-bold text-admin-ink">
            Chọn bài học để xem hoặc thêm câu hỏi
          </h2>
          <p className="mt-1 text-sm text-admin-ink-muted">
            Mỗi bài học sở hữu một bộ câu hỏi trắc nghiệm riêng (mức đạt từ 5.0/10
            điểm). Hãy chọn bài học ở thanh phía trên.
          </p>

          {lessonsMissingQuiz.length > 0 && (
            <div className="mt-5">
              <p className="text-xs font-semibold text-admin-accent-text">
                Bài học hiện chưa có câu hỏi nào ({lessonsMissingQuiz.length}):
              </p>
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {lessonsMissingQuiz.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => {
                      setGradeId(String(l.grade?.id || l.topic?.grade_id || ""));
                      setTopicId(String(l.topic_id || ""));
                      setLessonId(String(l.id));
                    }}
                    className="flex min-h-[44px] items-center justify-between gap-2 rounded-lg border border-admin-border bg-admin-canvas px-3.5 py-2.5 text-left text-sm hover:border-admin-primary hover:bg-admin-primary-subtle"
                  >
                    <span className="min-w-0 truncate font-medium text-admin-ink">
                      {l.title}
                    </span>
                    <span className="shrink-0 text-xs font-semibold text-admin-accent-text">
                      0 câu
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {lessonId && isLoadingQuestions && (
        <AdminTableSkeleton
          rows={4}
          columns={3}
          label="Đang tải bộ câu hỏi của bài học..."
        />
      )}

      {lessonId && !isLoadingQuestions && errorMessage && (
        <AdminErrorState
          title="Không tải được câu hỏi Quiz"
          message={errorMessage}
          onRetry={() => loadQuestions(lessonId)}
        />
      )}

      {lessonId && !isLoadingQuestions && !errorMessage && questions.length === 0 && (
        <AdminEmptyState
          title="Bài học này chưa có câu hỏi trắc nghiệm nào"
          description={
            selectedLesson
              ? `Thêm câu hỏi đơn lẻ hoặc nhập hàng loạt cho bài "${selectedLesson.title}".`
              : "Bắt đầu thêm câu hỏi đầu tiên cho bài học này."
          }
          action={
            <div className="flex flex-wrap justify-center gap-2.5">
              <AdminButton variant="primary" onClick={openCreateModal}>
                <PlusIcon className="h-4 w-4" />
                <span>Thêm câu hỏi đầu tiên</span>
              </AdminButton>
              <AdminButton
                variant="secondary"
                onClick={() => {
                  setBulkError("");
                  setBulkOpen(true);
                }}
              >
                <UploadListIcon className="h-4 w-4" />
                <span>Nhập hàng loạt</span>
              </AdminButton>
            </div>
          }
        />
      )}

      {lessonId && !isLoadingQuestions && !errorMessage && questions.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-admin-ink-secondary">
            <span>
              Đang hiển thị{" "}
              <strong className="text-admin-ink tabular-nums">
                {questions.length}
              </strong>{" "}
              câu hỏi của bài{" "}
              <strong className="text-admin-ink">{selectedLesson?.title}</strong>
            </span>
          </div>

          {questions.map((question, idx) => (
            <article
              key={question.id}
              className="rounded-xl border border-admin-border bg-admin-surface p-5"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1">
                  <span className="inline-block rounded-md border border-admin-border bg-admin-surface-muted px-2 py-0.5 text-xs font-bold text-admin-ink-secondary tabular-nums">
                    Câu {formatIndex(idx + 1)} (Thứ tự {question.order_index})
                  </span>
                  <h2 className="mt-2 text-base font-semibold leading-snug text-admin-ink">
                    {question.content}
                  </h2>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <AdminButton
                    variant="secondary"
                    size="sm"
                    onClick={() => openEditModal(question)}
                  >
                    <EditIcon className="h-3.5 w-3.5" />
                    <span>Sửa</span>
                  </AdminButton>
                  <AdminButton
                    variant="danger-outline"
                    size="sm"
                    onClick={() => {
                      setDeleteError("");
                      setDeleteTarget(question);
                    }}
                  >
                    <TrashIcon className="h-3.5 w-3.5" />
                    <span>Xóa</span>
                  </AdminButton>
                </div>
              </div>

              <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {(question.options || []).map((opt, optIdx) => (
                  <li
                    key={opt.id || optIdx}
                    className={`flex items-start justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-sm ${
                      opt.is_correct
                        ? "border-emerald-400 bg-admin-primary-subtle font-semibold text-admin-primary-deep"
                        : "border-admin-border bg-admin-canvas text-admin-ink-secondary"
                    }`}
                  >
                    <span className="min-w-0 break-words">
                      <span className="mr-1.5 font-bold">
                        {OPTION_LETTERS[optIdx] || optIdx + 1}.
                      </span>
                      {opt.option_text}
                    </span>
                    {opt.is_correct && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded bg-admin-primary-tint px-1.5 py-0.5 text-xs font-bold text-admin-primary-deep">
                        <CheckCircleIcon className="h-3.5 w-3.5" />
                        <span>Đáp án đúng</span>
                      </span>
                    )}
                  </li>
                ))}
              </ul>

              {question.explanation && (
                <div className="mt-3 rounded-lg border border-admin-border bg-admin-canvas px-3.5 py-2.5 text-xs leading-relaxed text-admin-ink-secondary">
                  <strong className="text-admin-ink">Lời giải thích: </strong>
                  {question.explanation}
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      <AdminModal
        open={modalOpen}
        onClose={isSaving ? () => {} : () => setModalOpen(false)}
        title={editingQuestion ? "Chỉnh sửa câu hỏi" : "Thêm câu hỏi mới"}
        description="Mỗi câu hỏi gồm 2 đến 6 đáp án và chọn đúng 1 đáp án chính xác."
        maxWidth="max-w-2xl"
        footer={
          <>
            <AdminButton
              variant="secondary"
              disabled={isSaving}
              onClick={() => setModalOpen(false)}
            >
              Hủy
            </AdminButton>
            <AdminButton
              type="submit"
              form="single-question-form"
              variant="primary"
              disabled={isSaving}
            >
              {isSaving
                ? "Đang lưu..."
                : editingQuestion
                  ? "Lưu thay đổi"
                  : "Tạo câu hỏi"}
            </AdminButton>
          </>
        }
      >
        <form
          id="single-question-form"
          onSubmit={handleSaveSingle}
          className="space-y-4"
        >
          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-red-300 bg-admin-danger-bg px-3.5 py-2.5 text-sm text-admin-danger-text"
            >
              {formError}
            </div>
          )}

          <div>
            <label htmlFor="q-content" className={ADMIN_LABEL_CLASS}>
              Nội dung câu hỏi <span className="text-admin-danger-text">*</span>
            </label>
            <textarea
              id="q-content"
              required
              rows={3}
              maxLength={5000}
              value={qContent}
              onChange={(e) => setQContent(e.target.value)}
              placeholder="Nhập câu hỏi trắc nghiệm..."
              className={`${ADMIN_INPUT_CLASS} min-h-[84px] resize-y`}
            />
          </div>

          <fieldset className="rounded-lg border border-admin-border bg-admin-canvas p-3.5">
            <legend className="px-1 text-sm font-semibold text-admin-ink">
              Danh sách đáp án ({qOptions.length}/6)
            </legend>
            <p className="mb-3 text-xs text-admin-ink-muted">
              Chọn nút tròn bên trái để đánh dấu đáp án đúng duy nhất.
            </p>

            <div className="space-y-2.5">
              {qOptions.map((opt, index) => (
                <div key={`opt-${index}`} className="flex items-center gap-2">
                  <label
                    htmlFor={`single-opt-radio-${index}`}
                    className="flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-admin-border bg-admin-surface px-2.5 text-xs font-bold text-admin-ink"
                  >
                    <input
                      id={`single-opt-radio-${index}`}
                      type="radio"
                      name="single-correct-option"
                      checked={opt.is_correct}
                      onChange={() =>
                        setQOptions((prev) =>
                          prev.map((item, i) => ({
                            ...item,
                            is_correct: i === index,
                          })),
                        )
                      }
                      aria-label={`Chọn đáp án ${OPTION_LETTERS[index]} là đáp án đúng`}
                      className="h-4 w-4 accent-admin-primary"
                    />
                    <span>{OPTION_LETTERS[index]}</span>
                  </label>
                  <input
                    id={`single-opt-text-${index}`}
                    name={`options[${index}].option_text`}
                    type="text"
                    required
                    maxLength={1000}
                    aria-label={`Nội dung đáp án ${OPTION_LETTERS[index]}`}
                    value={opt.option_text}
                    onChange={(e) =>
                      setQOptions((prev) =>
                        prev.map((item, i) =>
                          i === index
                            ? { ...item, option_text: e.target.value }
                            : item,
                        ),
                      )
                    }
                    placeholder={`Nhập nội dung đáp án ${OPTION_LETTERS[index]}...`}
                    className={ADMIN_INPUT_CLASS}
                  />
                  {qOptions.length > 2 && (
                    <button
                      type="button"
                      onClick={() =>
                        setQOptions((prev) => {
                          const next = prev.filter((_, i) => i !== index);
                          if (!next.some((o) => o.is_correct) && next[0]) {
                            next[0] = { ...next[0], is_correct: true };
                          }
                          return next;
                        })
                      }
                      aria-label={`Xóa đáp án ${OPTION_LETTERS[index]}`}
                      className="flex h-10 w-9 shrink-0 items-center justify-center rounded-lg border border-red-200 bg-admin-surface text-admin-danger-text hover:bg-admin-danger-bg"
                    >
                      <TrashIcon className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {qOptions.length < 6 && (
              <div className="mt-3">
                <AdminButton
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    setQOptions((prev) => [
                      ...prev,
                      { option_text: "", is_correct: false },
                    ])
                  }
                >
                  <PlusIcon className="h-3.5 w-3.5" />
                  <span>Thêm đáp án</span>
                </AdminButton>
              </div>
            )}
          </fieldset>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="q-explanation" className={ADMIN_LABEL_CLASS}>
                Lời giải thích (hiện sau khi học sinh nộp bài)
              </label>
              <textarea
                id="q-explanation"
                rows={2}
                maxLength={5000}
                value={qExplanation}
                onChange={(e) => setQExplanation(e.target.value)}
                placeholder="Giải thích vì sao đáp án được chọn là đúng..."
                className={`${ADMIN_INPUT_CLASS} min-h-[72px] resize-y`}
              />
            </div>

            <div>
              <label htmlFor="q-order" className={ADMIN_LABEL_CLASS}>
                Thứ tự hiển thị
              </label>
              <input
                id="q-order"
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                value={qOrderIndex}
                onChange={(e) => setQOrderIndex(e.target.value)}
                placeholder={editingQuestion ? "Nhập số >= 0" : "Tự động xếp cuối"}
                aria-invalid={Boolean(fieldErrors.order_index)}
                className={ADMIN_INPUT_CLASS}
              />
              {fieldErrors.order_index?.[0] && (
                <p role="alert" className="mt-1 text-xs text-admin-danger-text">
                  {fieldErrors.order_index[0]}
                </p>
              )}
            </div>
          </div>
        </form>
      </AdminModal>

      <AdminDrawer
        open={bulkOpen}
        onClose={isBulkSaving ? () => {} : () => setBulkOpen(false)}
        title="Nhập hàng loạt câu hỏi Quiz"
        description={`Tạo tối đa 50 câu hỏi trong một lần cho bài "${selectedLesson?.title || ""}".`}
        widthClass="max-w-2xl"
        footer={
          <>
            <AdminButton
              variant="secondary"
              disabled={isBulkSaving}
              onClick={() => setBulkOpen(false)}
            >
              Hủy
            </AdminButton>
            <AdminButton
              variant="primary"
              disabled={isBulkSaving}
              onClick={handleSaveBulk}
            >
              {isBulkSaving ? "Đang tạo hàng loạt..." : "Tạo câu hỏi hàng loạt"}
            </AdminButton>
          </>
        }
      >
        <div className="space-y-4">
          <div
            role="tablist"
            aria-label="Chế độ nhập hàng loạt"
            className="inline-flex rounded-lg border border-admin-border bg-admin-canvas p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={bulkTab === "visual"}
              onClick={() => {
                setBulkTab("visual");
                setBulkError("");
              }}
              className={`min-h-[38px] rounded-md px-3.5 text-sm font-semibold sm:min-h-[34px] ${
                bulkTab === "visual"
                  ? "bg-admin-primary text-white"
                  : "text-admin-ink-secondary hover:bg-admin-surface"
              }`}
            >
              Nhập nhiều dòng ({bulkRows.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={bulkTab === "json"}
              onClick={() => {
                setBulkTab("json");
                setBulkError("");
              }}
              className={`min-h-[38px] rounded-md px-3.5 text-sm font-semibold sm:min-h-[34px] ${
                bulkTab === "json"
                  ? "bg-admin-primary text-white"
                  : "text-admin-ink-secondary hover:bg-admin-surface"
              }`}
            >
              Dán dữ liệu JSON
            </button>
          </div>

          {bulkError && (
            <div
              role="alert"
              className="rounded-lg border border-red-300 bg-admin-danger-bg px-3.5 py-2.5 text-sm text-admin-danger-text"
            >
              {bulkError}
            </div>
          )}

          {bulkTab === "visual" ? (
            <div role="tabpanel" className="space-y-4">
              {bulkRows.map((row, rIndex) => (
                <div
                  key={`bulk-row-${rIndex}`}
                  className="rounded-lg border border-admin-border bg-admin-canvas p-4"
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-admin-primary-hover tabular-nums">
                      Câu hỏi {formatIndex(rIndex + 1)}
                    </span>
                    {bulkRows.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setBulkRows((prev) =>
                            prev.filter((_, i) => i !== rIndex),
                          )
                        }
                        aria-label={`Xóa câu hỏi ${rIndex + 1}`}
                        className="text-xs font-semibold text-admin-danger-text hover:underline"
                      >
                        Xóa câu này
                      </button>
                    )}
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label
                        htmlFor={`bulk-q-${rIndex}`}
                        className={ADMIN_LABEL_CLASS}
                      >
                        Nội dung câu hỏi *
                      </label>
                      <input
                        id={`bulk-q-${rIndex}`}
                        type="text"
                        value={row.content}
                        onChange={(e) =>
                          setBulkRows((prev) =>
                            prev.map((item, i) =>
                              i === rIndex
                                ? { ...item, content: e.target.value }
                                : item,
                            ),
                          )
                        }
                        placeholder="Nhập nội dung câu hỏi..."
                        className={ADMIN_INPUT_CLASS}
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {row.options.map((opt, oIndex) => (
                        <div
                          key={`bulk-opt-${rIndex}-${oIndex}`}
                          className="flex items-center gap-1.5"
                        >
                          <input
                            id={`bulk-radio-${rIndex}-${oIndex}`}
                            type="radio"
                            name={`bulk-correct-${rIndex}`}
                            checked={opt.is_correct}
                            onChange={() =>
                              setBulkRows((prev) =>
                                prev.map((item, i) =>
                                  i === rIndex
                                    ? {
                                        ...item,
                                        options: item.options.map((o, oi) => ({
                                          ...o,
                                          is_correct: oi === oIndex,
                                        })),
                                      }
                                    : item,
                                ),
                              )
                            }
                            aria-label={`Câu ${rIndex + 1} chọn đáp án ${OPTION_LETTERS[oIndex]} đúng`}
                            className="h-4 w-4 shrink-0 accent-admin-primary"
                          />
                          <input
                            id={`bulk-opt-${rIndex}-${oIndex}`}
                            name={`bulk[${rIndex}].options[${oIndex}]`}
                            type="text"
                            aria-label={`Câu ${rIndex + 1} đáp án ${OPTION_LETTERS[oIndex]}`}
                            value={opt.option_text}
                            onChange={(e) =>
                              setBulkRows((prev) =>
                                prev.map((item, i) =>
                                  i === rIndex
                                    ? {
                                        ...item,
                                        options: item.options.map((o, oi) =>
                                          oi === oIndex
                                            ? {
                                                ...o,
                                                option_text: e.target.value,
                                              }
                                            : o,
                                        ),
                                      }
                                    : item,
                                ),
                              )
                            }
                            placeholder={`Đáp án ${OPTION_LETTERS[oIndex]}`}
                            className={ADMIN_INPUT_CLASS}
                          />
                        </div>
                      ))}
                    </div>

                    <div>
                      <label
                        htmlFor={`bulk-exp-${rIndex}`}
                        className="mb-1 block text-xs font-medium text-admin-ink-muted"
                      >
                        Lời giải thích (tùy chọn)
                      </label>
                      <input
                        id={`bulk-exp-${rIndex}`}
                        type="text"
                        value={row.explanation}
                        onChange={(e) =>
                          setBulkRows((prev) =>
                            prev.map((item, i) =>
                              i === rIndex
                                ? { ...item, explanation: e.target.value }
                                : item,
                            ),
                          )
                        }
                        placeholder="Giải thích ngắn gọn..."
                        className={ADMIN_INPUT_CLASS}
                      />
                    </div>
                  </div>
                </div>
              ))}

              <AdminButton
                variant="secondary"
                disabled={bulkRows.length >= 50}
                onClick={() => setBulkRows((prev) => [...prev, makeBulkRow()])}
              >
                <PlusIcon className="h-4 w-4" />
                <span>Thêm 1 câu hỏi nữa ({bulkRows.length}/50)</span>
              </AdminButton>
            </div>
          ) : (
            <div role="tabpanel" className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="bulk-json-input" className="text-sm font-medium text-admin-ink">
                  Mảng JSON câu hỏi (1 đến 50 câu)
                </label>
                <AdminButton
                  variant="secondary"
                  size="sm"
                  onClick={() => setBulkJsonText(SAMPLE_BULK_JSON)}
                >
                  Chèn mẫu JSON chuẩn
                </AdminButton>
              </div>
              <textarea
                id="bulk-json-input"
                rows={14}
                value={bulkJsonText}
                onChange={(e) => setBulkJsonText(e.target.value)}
                placeholder='[{"content": "...", "explanation": "...", "options": [{"option_text": "...", "is_correct": true}, {"option_text": "...", "is_correct": false}]}]'
                className={`${ADMIN_INPUT_CLASS} min-h-[260px] font-mono text-xs leading-relaxed`}
              />
            </div>
          )}
        </div>
      </AdminDrawer>

      <AdminConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Xác nhận xóa câu hỏi"
        message={
          deleteTarget
            ? `Bạn có chắc muốn xóa câu hỏi "${deleteTarget.content.slice(0, 90)}"? Thao tác này không thể hoàn tác.`
            : ""
        }
        confirmLabel="Xóa câu hỏi"
        isSubmitting={isDeleting}
        errorMessage={deleteError}
      />
    </div>
  );
}
