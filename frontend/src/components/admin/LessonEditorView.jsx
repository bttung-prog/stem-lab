"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ADMIN_INPUT_CLASS,
  ADMIN_LABEL_CLASS,
  AdminButton,
  AdminErrorState,
  AdminNotice,
  AdminPageHeader,
  StatusBadge,
  formatIndex,
} from "@/components/admin/AdminPrimitives";
import { ExperimentIllustration } from "@/components/grade/SubjectIcons";
import {
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowUpIcon,
  PlusIcon,
  TrashIcon,
} from "@/components/icons/AdminIcons";
import { getApiErrorMessage, getApiFieldErrors } from "@/lib/axios";
import { isImageUrl } from "@/lib/learningAdapter";
import {
  LESSON_ILLUSTRATION_KEYS,
  createAdminLesson,
  getAdminGrades,
  getAdminLessonById,
  getAdminTopics,
  getRegisteredSimulationKeys,
  updateAdminLesson,
} from "@/services/adminService";

const STUDIO_SECTIONS = [
  { id: "sec-general", label: "1. Thông tin cơ bản" },
  { id: "sec-objectives", label: "2. Mục tiêu học tập" },
  { id: "sec-theory", label: "3. Nội dung lý thuyết" },
  { id: "sec-materials", label: "4. Dụng cụ, vật liệu" },
  { id: "sec-activities", label: "5. Hoạt động & Mô phỏng" },
];

const SIM_KEY_PATTERN = /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/i;

function swapItems(list, index, direction) {
  const target = index + direction;
  if (target < 0 || target >= list.length) return list;
  const next = [...list];
  const temp = next[index];
  next[index] = next[target];
  next[target] = temp;
  return next;
}

export default function LessonEditorView({ lessonId = null }) {
  const router = useRouter();
  const isEditMode = Boolean(lessonId);
  const registeredSimKeys = useMemo(() => getRegisteredSimulationKeys(), []);

  const [grades, setGrades] = useState([]);
  const [topics, setTopics] = useState([]);
  const [reloadTick, setReloadTick] = useState(0);
  const [loadedKey, setLoadedKey] = useState("");
  const [loadError, setLoadError] = useState("");

  const [selectedGradeId, setSelectedGradeId] = useState("");
  const [topicId, setTopicId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [thumbnail, setThumbnail] = useState("");
  const [thumbMode, setThumbMode] = useState("illustration");
  const [thumbImgBroken, setThumbImgBroken] = useState(false);
  const [orderIndex, setOrderIndex] = useState("");
  const [isPublished, setIsPublished] = useState(false);

  const [objectives, setObjectives] = useState([]);
  const [theorySections, setTheorySections] = useState([]);
  const [toolsMaterials, setToolsMaterials] = useState([]);
  const [activities, setActivities] = useState([]);

  const [isSaving, setIsSaving] = useState(false);
  const [notice, setNotice] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  const requestKey = `${lessonId || "new"}-${reloadTick}`;
  const isLoading = loadedKey !== requestKey;

  useEffect(() => {
    let active = true;
    const requests = [getAdminGrades(), getAdminTopics()];
    if (isEditMode) {
      requests.push(getAdminLessonById(lessonId));
    }

    Promise.all(requests)
      .then(([gradesRes, topicsRes, lessonRes]) => {
        if (!active) return;
        const loadedGrades = Array.isArray(gradesRes?.data)
          ? gradesRes.data
          : [];
        const loadedTopics = Array.isArray(topicsRes?.data)
          ? topicsRes.data
          : [];
        setGrades(loadedGrades);
        setTopics(loadedTopics);
        setLoadError("");

        if (isEditMode && lessonRes?.data) {
          const lesson = lessonRes.data;
          const matchedTopic = loadedTopics.find(
            (t) => Number(t.id) === Number(lesson.topic_id),
          );
          setSelectedGradeId(matchedTopic ? String(matchedTopic.grade_id) : "");
          setTopicId(String(lesson.topic_id || ""));
          setTitle(lesson.title || "");
          setDescription(lesson.description || "");
          const thumbValue = lesson.thumbnail || "";
          setThumbnail(thumbValue);
          setThumbMode(isImageUrl(thumbValue) ? "url" : "illustration");
          setThumbImgBroken(false);
          setOrderIndex(String(lesson.order_index ?? 0));
          setIsPublished(Boolean(lesson.is_published));
          setObjectives(
            Array.isArray(lesson.objectives) ? [...lesson.objectives] : [],
          );
          setTheorySections(
            Array.isArray(lesson.theory_content)
              ? lesson.theory_content.map((sec) => ({
                  heading: sec?.heading || "",
                  body: sec?.body || "",
                }))
              : [],
          );
          setToolsMaterials(
            Array.isArray(lesson.tools_materials)
              ? [...lesson.tools_materials]
              : [],
          );
          setActivities(
            Array.isArray(lesson.activities)
              ? lesson.activities.map((act) => ({
                  title: act?.title || "",
                  description: act?.description || "",
                  simulation_key: act?.simulation_key || "",
                }))
              : [],
          );
        } else if (loadedTopics.length > 0) {
          setSelectedGradeId(String(loadedTopics[0].grade_id));
          setTopicId(String(loadedTopics[0].id));
        }
      })
      .catch((error) => {
        if (!active) return;
        setLoadError(
          getApiErrorMessage(
            error,
            "Không thể tải dữ liệu cho trình soạn thảo.",
          ),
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
  }, [isEditMode, lessonId, requestKey]);

  const loadInitialData = () => setReloadTick((n) => n + 1);

  const filteredTopics = useMemo(() => {
    if (!selectedGradeId) return topics;
    return topics.filter((t) => String(t.grade_id) === String(selectedGradeId));
  }, [topics, selectedGradeId]);

  function validateBeforeSave() {
    const errors = {};
    if (!topicId) {
      errors.topic_id = ["Vui lòng chọn chủ đề cho bài học."];
    }
    if (title.trim().length < 2) {
      errors.title = ["Tiêu đề bài học phải có ít nhất 2 ký tự."];
    }
    if (orderIndex.trim() !== "") {
      const parsed = Number(orderIndex);
      if (!Number.isInteger(parsed) || parsed < 0) {
        errors.order_index = ["Thứ tự hiển thị phải là số nguyên >= 0."];
      }
    } else if (isEditMode) {
      errors.order_index = ["Thứ tự hiển thị không được để trống khi cập nhật."];
    }

    for (let i = 0; i < theorySections.length; i += 1) {
      const sec = theorySections[i];
      if (!sec.heading.trim() || !sec.body.trim()) {
        errors.theory_content = [
          `Mục lý thuyết thứ ${i + 1} cần đủ cả tiêu đề và nội dung.`,
        ];
        break;
      }
    }

    for (let i = 0; i < activities.length; i += 1) {
      const act = activities[i];
      if (!act.title.trim()) {
        errors.activities = [
          `Hoạt động thực hành thứ ${i + 1} cần nhập tên hoạt động.`,
        ];
        break;
      }
      if (
        act.simulation_key.trim() &&
        !SIM_KEY_PATTERN.test(act.simulation_key.trim())
      ) {
        errors.activities = [
          `Mã mô phỏng ở hoạt động thứ ${i + 1} chỉ được chứa chữ cái, số, dấu gạch ngang hoặc gạch dưới.`,
        ];
        break;
      }
    }

    return errors;
  }

  async function saveLesson(targetPublished) {
    if (isSaving) return;
    setNotice(null);
    setFieldErrors({});

    const localErrors = validateBeforeSave();
    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      const firstMessage = Object.values(localErrors)[0]?.[0];
      setNotice({
        tone: "error",
        message: firstMessage || "Vui lòng kiểm tra lại các trường bắt buộc.",
      });
      return;
    }

    const cleanObjectives = objectives.map((v) => v.trim()).filter(Boolean);
    const cleanMaterials = toolsMaterials.map((v) => v.trim()).filter(Boolean);
    const cleanTheory = theorySections.map((sec) => ({
      heading: sec.heading.trim(),
      body: sec.body.trim(),
    }));
    const cleanActivities = activities.map((act) => ({
      title: act.title.trim(),
      description: act.description.trim() || null,
      simulation_key: act.simulation_key.trim() || null,
    }));

    const payload = {
      topic_id: Number(topicId),
      title: title.trim(),
      description: description.trim() || null,
      thumbnail: thumbnail.trim() || null,
      objectives: cleanObjectives.length > 0 ? cleanObjectives : null,
      theory_content: cleanTheory.length > 0 ? cleanTheory : null,
      tools_materials: cleanMaterials.length > 0 ? cleanMaterials : null,
      activities: cleanActivities.length > 0 ? cleanActivities : null,
      is_published: targetPublished,
    };

    if (orderIndex.trim() !== "") {
      payload.order_index = Number(orderIndex);
    }

    setIsSaving(true);
    try {
      if (isEditMode) {
        const res = await updateAdminLesson(lessonId, payload);
        setIsPublished(targetPublished);
        setNotice({
          tone: "success",
          message:
            res?.message ||
            (targetPublished
              ? "Đã lưu và xuất bản bài học."
              : "Đã lưu bài học ở trạng thái bản nháp."),
        });
      } else {
        const res = await createAdminLesson(payload);
        const createdId = res?.data?.id;
        setNotice({
          tone: "success",
          message: res?.message || "Đã tạo bài học mới.",
        });
        if (createdId) {
          router.replace(`/admin/lessons/${createdId}`);
        } else {
          router.push("/admin/lessons");
        }
      }
    } catch (error) {
      setFieldErrors(getApiFieldErrors(error));
      setNotice({
        tone: "error",
        message: getApiErrorMessage(error, "Không thể lưu bài học."),
      });
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <div role="status" aria-live="polite" className="space-y-4">
        <p className="text-sm font-medium text-admin-ink-muted">
          Đang tải trình soạn thảo bài học...
        </p>
        <div className="h-16 animate-pulse rounded-xl border border-admin-border bg-admin-surface" />
        <div className="h-96 animate-pulse rounded-xl border border-admin-border bg-admin-surface" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div>
        <AdminPageHeader
          title={isEditMode ? "Chỉnh sửa bài học" : "Tạo bài học mới"}
          breadcrumb={
            <Link
              href="/admin/lessons"
              className="inline-flex items-center gap-1.5 text-admin-primary hover:underline"
            >
              <ArrowLeftIcon className="h-3.5 w-3.5" />
              <span>Quay lại danh sách bài học</span>
            </Link>
          }
        />
        <AdminErrorState
          title="Không mở được bài học"
          message={loadError}
          onRetry={loadInitialData}
        />
      </div>
    );
  }

  return (
    <div>
      <AdminPageHeader
        title={isEditMode ? `Biên tập bài học #${lessonId}` : "Tạo bài học mới"}
        breadcrumb={
          <Link
            href="/admin/lessons"
            className="inline-flex items-center gap-1.5 text-admin-primary hover:underline"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            <span>Quay lại danh sách bài học</span>
          </Link>
        }
        actions={
          <>
            {isEditMode && (
              <StatusBadge status={isPublished ? "published" : "draft"} />
            )}
            <AdminButton
              variant="secondary"
              disabled={isSaving}
              onClick={() => saveLesson(false)}
            >
              {isSaving ? "Đang lưu..." : "Lưu bản nháp"}
            </AdminButton>
            <AdminButton
              variant="primary"
              disabled={isSaving}
              onClick={() => saveLesson(true)}
            >
              {isSaving ? "Đang lưu..." : "Lưu và Xuất bản"}
            </AdminButton>
          </>
        }
      />

      <AdminNotice
        tone={notice?.tone}
        message={notice?.message}
        onDismiss={() => setNotice(null)}
      />

      <nav
        aria-label="Chuyển nhanh phần soạn thảo"
        className="mb-5 flex gap-2 overflow-x-auto pb-1 xl:hidden"
      >
        {STUDIO_SECTIONS.map((sec) => (
          <a
            key={sec.id}
            href={`#${sec.id}`}
            className="inline-flex min-h-[40px] shrink-0 items-center rounded-lg border border-admin-border bg-admin-surface px-3 text-xs font-semibold text-admin-ink-secondary hover:bg-admin-surface-muted hover:text-admin-ink"
          >
            {sec.label}
          </a>
        ))}
      </nav>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <aside className="hidden xl:col-span-3 xl:block">
          <div className="sticky top-6 space-y-4">
            <nav
              aria-label="Mục lục soạn thảo"
              className="rounded-xl border border-admin-border bg-admin-surface p-4"
            >
              <p className="text-xs font-semibold text-admin-ink-muted">
                Cấu trúc bài học
              </p>
              <ul className="mt-2.5 space-y-1">
                {STUDIO_SECTIONS.map((sec) => (
                  <li key={sec.id}>
                    <a
                      href={`#${sec.id}`}
                      className="block rounded-lg px-2.5 py-2 text-sm font-medium text-admin-ink-secondary hover:bg-admin-surface-muted hover:text-admin-ink"
                    >
                      {sec.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            {isEditMode && (
              <div className="rounded-xl border border-admin-border bg-admin-surface p-4">
                <p className="text-xs font-semibold text-admin-ink-muted">
                  Liên kết nhanh
                </p>
                <div className="mt-2.5 flex flex-col gap-2">
                  <Link
                    href={`/admin/quizzes?lesson_id=${lessonId}`}
                    className="inline-flex min-h-[38px] items-center justify-center rounded-lg border border-admin-border-control-surface px-3 text-sm font-medium text-admin-ink hover:bg-admin-surface-muted"
                  >
                    Quản lý câu hỏi Quiz
                  </Link>
                  <Link
                    href={`/admin/attempts?lesson_id=${lessonId}`}
                    className="inline-flex min-h-[38px] items-center justify-center rounded-lg border border-admin-border-control-surface px-3 text-sm font-medium text-admin-ink hover:bg-admin-surface-muted"
                  >
                    Lịch sử làm bài của bài này
                  </Link>
                </div>
              </div>
            )}
          </div>
        </aside>

        <div className="space-y-6 xl:col-span-9">
          <section
            id="sec-general"
            className="scroll-mt-20 rounded-xl border border-admin-border bg-admin-surface p-5 sm:p-6"
          >
            <h2 className="text-[17px] font-bold text-admin-ink">
              1. Thông tin cơ bản
            </h2>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="studio-grade" className={ADMIN_LABEL_CLASS}>
                  Lọc theo khối lớp
                </label>
                <select
                  id="studio-grade"
                  value={selectedGradeId}
                  onChange={(e) => {
                    const nextGrade = e.target.value;
                    setSelectedGradeId(nextGrade);
                    const match = topics.find(
                      (t) =>
                        !nextGrade || String(t.grade_id) === String(nextGrade),
                    );
                    setTopicId(match ? String(match.id) : "");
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
                <label htmlFor="studio-topic" className={ADMIN_LABEL_CLASS}>
                  Chủ đề <span className="text-admin-danger-text">*</span>
                </label>
                <select
                  id="studio-topic"
                  required
                  value={topicId}
                  onChange={(e) => setTopicId(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.topic_id)}
                  className={ADMIN_INPUT_CLASS}
                >
                  <option value="">Chọn chủ đề</option>
                  {filteredTopics.map((topic) => (
                    <option key={topic.id} value={topic.id}>
                      {topic.grade?.name ? `${topic.grade.name} - ` : ""}
                      {topic.name}
                    </option>
                  ))}
                </select>
                {fieldErrors.topic_id?.[0] && (
                  <p role="alert" className="mt-1 text-xs text-admin-danger-text">
                    {fieldErrors.topic_id[0]}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="studio-title" className={ADMIN_LABEL_CLASS}>
                  Tiêu đề bài học <span className="text-admin-danger-text">*</span>
                </label>
                <input
                  id="studio-title"
                  type="text"
                  required
                  minLength={2}
                  maxLength={255}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ví dụ: Đo chiều dài, khối lượng và thời gian"
                  aria-invalid={Boolean(fieldErrors.title)}
                  className={ADMIN_INPUT_CLASS}
                />
                {fieldErrors.title?.[0] && (
                  <p role="alert" className="mt-1 text-xs text-admin-danger-text">
                    {fieldErrors.title[0]}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="studio-order" className={ADMIN_LABEL_CLASS}>
                  Thứ tự trong chủ đề
                </label>
                <input
                  id="studio-order"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  value={orderIndex}
                  onChange={(e) => setOrderIndex(e.target.value)}
                  placeholder={isEditMode ? "Nhập số >= 0" : "Để trống để xếp cuối"}
                  aria-invalid={Boolean(fieldErrors.order_index)}
                  className={ADMIN_INPUT_CLASS}
                />
                {fieldErrors.order_index?.[0] && (
                  <p role="alert" className="mt-1 text-xs text-admin-danger-text">
                    {fieldErrors.order_index[0]}
                  </p>
                )}
              </div>

              <div className="flex items-end">
                <div className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg border border-admin-border bg-admin-canvas px-3.5 py-2 text-sm sm:min-h-[38px]">
                  <span className="font-medium text-admin-ink-secondary">
                    Trạng thái hiện tại
                  </span>
                  <StatusBadge status={isPublished ? "published" : "draft"} />
                </div>
              </div>

              <div className="sm:col-span-2">
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="studio-desc" className="text-sm font-medium text-admin-ink">
                    Mô tả bài học
                  </label>
                  <span className="text-xs text-admin-ink-muted tabular-nums">
                    {description.length}/2000
                  </span>
                </div>
                <textarea
                  id="studio-desc"
                  rows={3}
                  maxLength={2000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Tóm tắt ngắn gọn thí nghiệm và nội dung học sinh sẽ thực hành..."
                  className={`${ADMIN_INPUT_CLASS} min-h-[90px] resize-y`}
                />
              </div>

              <div className="rounded-lg border border-admin-border bg-admin-canvas p-4 sm:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-admin-ink">
                    Ảnh đại diện bài học
                  </span>
                  <div
                    role="group"
                    aria-label="Chọn kiểu ảnh đại diện"
                    className="inline-flex rounded-lg border border-admin-border bg-admin-surface p-0.5"
                  >
                    <button
                      type="button"
                      aria-pressed={thumbMode === "illustration"}
                      onClick={() => setThumbMode("illustration")}
                      className={`min-h-[34px] rounded-md px-3 text-xs font-semibold ${
                        thumbMode === "illustration"
                          ? "bg-admin-primary text-white"
                          : "text-admin-ink-secondary hover:bg-admin-surface-muted"
                      }`}
                    >
                      Minh họa sẵn có
                    </button>
                    <button
                      type="button"
                      aria-pressed={thumbMode === "url"}
                      onClick={() => setThumbMode("url")}
                      className={`min-h-[34px] rounded-md px-3 text-xs font-semibold ${
                        thumbMode === "url"
                          ? "bg-admin-primary text-white"
                          : "text-admin-ink-secondary hover:bg-admin-surface-muted"
                      }`}
                    >
                      Đường dẫn ảnh (URL)
                    </button>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
                  <div className="sm:col-span-8">
                    {thumbMode === "illustration" ? (
                      <>
                        <label htmlFor="studio-illustration" className={ADMIN_LABEL_CLASS}>
                          Chọn hình minh họa STEM Lab
                        </label>
                        <select
                          id="studio-illustration"
                          value={isImageUrl(thumbnail) ? "" : thumbnail}
                          onChange={(e) => {
                            setThumbnail(e.target.value);
                            setThumbImgBroken(false);
                          }}
                          className={ADMIN_INPUT_CLASS}
                        >
                          <option value="">Mặc định (Phép đo)</option>
                          {LESSON_ILLUSTRATION_KEYS.map((item) => (
                            <option key={item.key} value={item.key}>
                              {item.label} ({item.key})
                            </option>
                          ))}
                        </select>
                      </>
                    ) : (
                      <>
                        <label htmlFor="studio-thumb-url" className={ADMIN_LABEL_CLASS}>
                          Đường dẫn ảnh (/images/... hoặc https://...)
                        </label>
                        <input
                          id="studio-thumb-url"
                          type="text"
                          maxLength={255}
                          value={thumbnail}
                          onChange={(e) => {
                            setThumbnail(e.target.value);
                            setThumbImgBroken(false);
                          }}
                          placeholder="/images/discoveries/example.png"
                          className={ADMIN_INPUT_CLASS}
                        />
                      </>
                    )}
                  </div>

                  <div className="sm:col-span-4">
                    <div className="flex aspect-[16/10] w-full items-center justify-center overflow-hidden rounded-lg border border-admin-border bg-admin-surface p-2">
                      {isImageUrl(thumbnail) && !thumbImgBroken ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={thumbnail}
                          alt="Xem trước ảnh đại diện"
                          width={320}
                          height={200}
                          onError={() => setThumbImgBroken(true)}
                          className="h-full w-full rounded object-cover"
                        />
                      ) : (
                        <ExperimentIllustration
                          name={isImageUrl(thumbnail) ? "measurement" : thumbnail || "measurement"}
                        />
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section
            id="sec-objectives"
            className="scroll-mt-20 rounded-xl border border-admin-border bg-admin-surface p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[17px] font-bold text-admin-ink">
                2. Mục tiêu học tập ({objectives.length}/20)
              </h2>
              <AdminButton
                variant="secondary"
                size="sm"
                disabled={objectives.length >= 20}
                onClick={() => setObjectives((prev) => [...prev, ""])}
              >
                <PlusIcon className="h-3.5 w-3.5" />
                <span>Thêm mục tiêu</span>
              </AdminButton>
            </div>

            {objectives.length === 0 ? (
              <p className="mt-4 rounded-lg border border-dashed border-admin-border bg-admin-canvas px-4 py-5 text-center text-sm text-admin-ink-muted">
                Chưa có mục tiêu nào. Bấm &quot;Thêm mục tiêu&quot; để bổ sung.
              </p>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {objectives.map((item, index) => (
                  <li key={`obj-${index}`} className="flex items-center gap-2">
                    <span className="w-7 shrink-0 text-xs font-semibold text-admin-ink-muted tabular-nums">
                      {formatIndex(index + 1)}
                    </span>
                    <input
                      id={`studio-objective-${index}`}
                      name={`objectives[${index}]`}
                      type="text"
                      maxLength={500}
                      aria-label={`Mục tiêu học tập thứ ${index + 1}`}
                      value={item}
                      onChange={(e) =>
                        setObjectives((prev) =>
                          prev.map((v, i) => (i === index ? e.target.value : v)),
                        )
                      }
                      placeholder="Nhập nội dung mục tiêu..."
                      className={ADMIN_INPUT_CLASS}
                    />
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() =>
                        setObjectives((prev) => swapItems(prev, index, -1))
                      }
                      aria-label={`Đưa mục tiêu ${index + 1} lên`}
                      className="flex h-10 w-9 shrink-0 items-center justify-center rounded-lg border border-admin-border text-admin-ink-secondary hover:bg-admin-surface-muted disabled:opacity-40"
                    >
                      <ArrowUpIcon className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={index === objectives.length - 1}
                      onClick={() =>
                        setObjectives((prev) => swapItems(prev, index, 1))
                      }
                      aria-label={`Đưa mục tiêu ${index + 1} xuống`}
                      className="flex h-10 w-9 shrink-0 items-center justify-center rounded-lg border border-admin-border text-admin-ink-secondary hover:bg-admin-surface-muted disabled:opacity-40"
                    >
                      <ArrowDownIcon className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setObjectives((prev) =>
                          prev.filter((_, i) => i !== index),
                        )
                      }
                      aria-label={`Xóa mục tiêu ${index + 1}`}
                      className="flex h-10 w-9 shrink-0 items-center justify-center rounded-lg border border-red-200 text-admin-danger-text hover:bg-admin-danger-bg"
                    >
                      <TrashIcon className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section
            id="sec-theory"
            className="scroll-mt-20 rounded-xl border border-admin-border bg-admin-surface p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[17px] font-bold text-admin-ink">
                3. Nội dung lý thuyết ({theorySections.length}/50)
              </h2>
              <AdminButton
                variant="secondary"
                size="sm"
                disabled={theorySections.length >= 50}
                onClick={() =>
                  setTheorySections((prev) => [
                    ...prev,
                    { heading: "", body: "" },
                  ])
                }
              >
                <PlusIcon className="h-3.5 w-3.5" />
                <span>Thêm mục lý thuyết</span>
              </AdminButton>
            </div>

            {fieldErrors.theory_content?.[0] && (
              <p role="alert" className="mt-3 text-sm font-medium text-admin-danger-text">
                {fieldErrors.theory_content[0]}
              </p>
            )}

            {theorySections.length === 0 ? (
              <p className="mt-4 rounded-lg border border-dashed border-admin-border bg-admin-canvas px-4 py-5 text-center text-sm text-admin-ink-muted">
                Chưa có mục lý thuyết nào. Bấm &quot;Thêm mục lý thuyết&quot; để bắt đầu soạn.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                {theorySections.map((sec, index) => (
                  <div
                    key={`theory-${index}`}
                    className="rounded-lg border border-admin-border bg-admin-canvas p-4"
                  >
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-admin-primary-hover tabular-nums">
                        Mục lý thuyết {formatIndex(index + 1)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() =>
                            setTheorySections((prev) =>
                              swapItems(prev, index, -1),
                            )
                          }
                          aria-label={`Đưa mục lý thuyết ${index + 1} lên`}
                          className="flex h-8 w-8 items-center justify-center rounded-md border border-admin-border bg-admin-surface text-admin-ink-secondary hover:bg-admin-surface-muted disabled:opacity-40"
                        >
                          <ArrowUpIcon className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={index === theorySections.length - 1}
                          onClick={() =>
                            setTheorySections((prev) =>
                              swapItems(prev, index, 1),
                            )
                          }
                          aria-label={`Đưa mục lý thuyết ${index + 1} xuống`}
                          className="flex h-8 w-8 items-center justify-center rounded-md border border-admin-border bg-admin-surface text-admin-ink-secondary hover:bg-admin-surface-muted disabled:opacity-40"
                        >
                          <ArrowDownIcon className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setTheorySections((prev) =>
                              prev.filter((_, i) => i !== index),
                            )
                          }
                          aria-label={`Xóa mục lý thuyết ${index + 1}`}
                          className="flex h-8 w-8 items-center justify-center rounded-md border border-red-200 bg-admin-surface text-admin-danger-text hover:bg-admin-danger-bg"
                        >
                          <TrashIcon className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label
                          htmlFor={`theory-heading-${index}`}
                          className={ADMIN_LABEL_CLASS}
                        >
                          Tiêu đề mục <span className="text-admin-danger-text">*</span>
                        </label>
                        <input
                          id={`theory-heading-${index}`}
                          type="text"
                          maxLength={255}
                          value={sec.heading}
                          onChange={(e) =>
                            setTheorySections((prev) =>
                              prev.map((item, i) =>
                                i === index
                                  ? { ...item, heading: e.target.value }
                                  : item,
                              ),
                            )
                          }
                          placeholder="Ví dụ: Khái niệm và đơn vị đo"
                          className={ADMIN_INPUT_CLASS}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`theory-body-${index}`}
                          className={ADMIN_LABEL_CLASS}
                        >
                          Nội dung chi tiết <span className="text-admin-danger-text">*</span>
                        </label>
                        <textarea
                          id={`theory-body-${index}`}
                          rows={4}
                          maxLength={20000}
                          value={sec.body}
                          onChange={(e) =>
                            setTheorySections((prev) =>
                              prev.map((item, i) =>
                                i === index
                                  ? { ...item, body: e.target.value }
                                  : item,
                              ),
                            )
                          }
                          placeholder="Nhập nội dung kiến thức của mục này..."
                          className={`${ADMIN_INPUT_CLASS} min-h-[104px] resize-y`}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section
            id="sec-materials"
            className="scroll-mt-20 rounded-xl border border-admin-border bg-admin-surface p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[17px] font-bold text-admin-ink">
                4. Dụng cụ, vật liệu ({toolsMaterials.length}/30)
              </h2>
              <AdminButton
                variant="secondary"
                size="sm"
                disabled={toolsMaterials.length >= 30}
                onClick={() => setToolsMaterials((prev) => [...prev, ""])}
              >
                <PlusIcon className="h-3.5 w-3.5" />
                <span>Thêm dụng cụ</span>
              </AdminButton>
            </div>

            {toolsMaterials.length === 0 ? (
              <p className="mt-4 rounded-lg border border-dashed border-admin-border bg-admin-canvas px-4 py-5 text-center text-sm text-admin-ink-muted">
                Chưa khai báo dụng cụ. Bấm &quot;Thêm dụng cụ&quot; nếu bài học có phần thí nghiệm.
              </p>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {toolsMaterials.map((item, index) => (
                  <li key={`mat-${index}`} className="flex items-center gap-2">
                    <span className="w-7 shrink-0 text-xs font-semibold text-admin-ink-muted tabular-nums">
                      {formatIndex(index + 1)}
                    </span>
                    <input
                      id={`studio-material-${index}`}
                      name={`tools_materials[${index}]`}
                      type="text"
                      maxLength={255}
                      aria-label={`Dụng cụ thứ ${index + 1}`}
                      value={item}
                      onChange={(e) =>
                        setToolsMaterials((prev) =>
                          prev.map((v, i) => (i === index ? e.target.value : v)),
                        )
                      }
                      placeholder="Ví dụ: Thước kẻ chia vạch mm"
                      className={ADMIN_INPUT_CLASS}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setToolsMaterials((prev) =>
                          prev.filter((_, i) => i !== index),
                        )
                      }
                      aria-label={`Xóa dụng cụ ${index + 1}`}
                      className="flex h-10 w-9 shrink-0 items-center justify-center rounded-lg border border-red-200 text-admin-danger-text hover:bg-admin-danger-bg"
                    >
                      <TrashIcon className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section
            id="sec-activities"
            className="scroll-mt-20 rounded-xl border border-admin-border bg-admin-surface p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[17px] font-bold text-admin-ink">
                5. Hoạt động thực hành &amp; Mô phỏng ({activities.length}/20)
              </h2>
              <AdminButton
                variant="secondary"
                size="sm"
                disabled={activities.length >= 20}
                onClick={() =>
                  setActivities((prev) => [
                    ...prev,
                    { title: "", description: "", simulation_key: "" },
                  ])
                }
              >
                <PlusIcon className="h-3.5 w-3.5" />
                <span>Thêm hoạt động</span>
              </AdminButton>
            </div>

            {fieldErrors.activities?.[0] && (
              <p role="alert" className="mt-3 text-sm font-medium text-admin-danger-text">
                {fieldErrors.activities[0]}
              </p>
            )}

            <datalist id="stem-registered-simulations">
              {registeredSimKeys.map((key) => (
                <option key={key} value={key} />
              ))}
            </datalist>

            {activities.length === 0 ? (
              <p className="mt-4 rounded-lg border border-dashed border-admin-border bg-admin-canvas px-4 py-5 text-center text-sm text-admin-ink-muted">
                Chưa có hoạt động thực hành nào. Bấm &quot;Thêm hoạt động&quot; để tạo.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                {activities.map((act, index) => {
                  const keyTrimmed = act.simulation_key.trim();
                  const isRegistered =
                    keyTrimmed !== "" && registeredSimKeys.includes(keyTrimmed);
                  return (
                    <div
                      key={`act-${index}`}
                      className="rounded-lg border border-admin-border bg-admin-canvas p-4"
                    >
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-admin-primary-hover tabular-nums">
                          Hoạt động {formatIndex(index + 1)}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={() =>
                              setActivities((prev) => swapItems(prev, index, -1))
                            }
                            aria-label={`Đưa hoạt động ${index + 1} lên`}
                            className="flex h-8 w-8 items-center justify-center rounded-md border border-admin-border bg-admin-surface text-admin-ink-secondary hover:bg-admin-surface-muted disabled:opacity-40"
                          >
                            <ArrowUpIcon className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={index === activities.length - 1}
                            onClick={() =>
                              setActivities((prev) => swapItems(prev, index, 1))
                            }
                            aria-label={`Đưa hoạt động ${index + 1} xuống`}
                            className="flex h-8 w-8 items-center justify-center rounded-md border border-admin-border bg-admin-surface text-admin-ink-secondary hover:bg-admin-surface-muted disabled:opacity-40"
                          >
                            <ArrowDownIcon className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setActivities((prev) =>
                                prev.filter((_, i) => i !== index),
                              )
                            }
                            aria-label={`Xóa hoạt động ${index + 1}`}
                            className="flex h-8 w-8 items-center justify-center rounded-md border border-red-200 bg-admin-surface text-admin-danger-text hover:bg-admin-danger-bg"
                          >
                            <TrashIcon className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor={`act-title-${index}`}
                            className={ADMIN_LABEL_CLASS}
                          >
                            Tên hoạt động <span className="text-admin-danger-text">*</span>
                          </label>
                          <input
                            id={`act-title-${index}`}
                            type="text"
                            maxLength={255}
                            value={act.title}
                            onChange={(e) =>
                              setActivities((prev) =>
                                prev.map((item, i) =>
                                  i === index
                                    ? { ...item, title: e.target.value }
                                    : item,
                                ),
                              )
                            }
                            placeholder="Ví dụ: Thực hành đo chiều dài vật thể"
                            className={ADMIN_INPUT_CLASS}
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`act-sim-${index}`}
                            className={ADMIN_LABEL_CLASS}
                          >
                            Mã mô phỏng (simulation_key)
                          </label>
                          <input
                            id={`act-sim-${index}`}
                            type="text"
                            list="stem-registered-simulations"
                            maxLength={100}
                            value={act.simulation_key}
                            onChange={(e) =>
                              setActivities((prev) =>
                                prev.map((item, i) =>
                                  i === index
                                    ? { ...item, simulation_key: e.target.value }
                                    : item,
                                ),
                              )
                            }
                            placeholder="Ví dụ: khtn6-phep-do"
                            className={ADMIN_INPUT_CLASS}
                          />
                          {keyTrimmed && (
                            <p
                              className={`mt-1 text-xs ${
                                isRegistered
                                  ? "font-medium text-admin-primary-hover"
                                  : "text-admin-accent-text"
                              }`}
                            >
                              {isRegistered
                                ? "Mã mô phỏng đã sẵn sàng trong SIMULATION_REGISTRY."
                                : "Mã này chưa có component mô phỏng đăng ký trên frontend."}
                            </p>
                          )}
                        </div>

                        <div className="sm:col-span-2">
                          <label
                            htmlFor={`act-desc-${index}`}
                            className={ADMIN_LABEL_CLASS}
                          >
                            Hướng dẫn hoạt động
                          </label>
                          <textarea
                            id={`act-desc-${index}`}
                            rows={2}
                            maxLength={2000}
                            value={act.description}
                            onChange={(e) =>
                              setActivities((prev) =>
                                prev.map((item, i) =>
                                  i === index
                                    ? { ...item, description: e.target.value }
                                    : item,
                                ),
                              )
                            }
                            placeholder="Mô tả thao tác học sinh cần làm trong thí nghiệm..."
                            className={`${ADMIN_INPUT_CLASS} min-h-[72px] resize-y`}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <div className="flex flex-wrap items-center justify-end gap-2.5 rounded-xl border border-admin-border bg-admin-surface px-5 py-4">
            <Link
              href="/admin/lessons"
              className="inline-flex min-h-[44px] items-center rounded-lg border border-admin-border-control-surface px-4 text-sm font-medium text-admin-ink hover:bg-admin-surface-muted sm:min-h-[38px]"
            >
              Hủy
            </Link>
            <AdminButton
              variant="secondary"
              disabled={isSaving}
              onClick={() => saveLesson(false)}
            >
              {isSaving ? "Đang lưu..." : "Lưu bản nháp"}
            </AdminButton>
            <AdminButton
              variant="primary"
              disabled={isSaving}
              onClick={() => saveLesson(true)}
            >
              {isSaving ? "Đang lưu..." : "Lưu và Xuất bản"}
            </AdminButton>
          </div>
        </div>
      </div>
    </div>
  );
}
