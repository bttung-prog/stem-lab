"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ADMIN_INPUT_CLASS,
  ADMIN_LABEL_CLASS,
  AdminButton,
  AdminConfirmDialog,
  AdminDrawer,
  AdminEmptyState,
  AdminErrorState,
  AdminNotice,
  AdminPageHeader,
  AdminTableSkeleton,
  formatIndex,
} from "@/components/admin/AdminPrimitives";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CloseIcon,
  EditIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
} from "@/components/icons/AdminIcons";
import { getApiErrorMessage, getApiFieldErrors } from "@/lib/axios";
import {
  createAdminTopic,
  deleteAdminTopic,
  getAdminGrades,
  getAdminTopics,
  updateAdminTopic,
} from "@/services/adminService";

export default function TopicsView() {
  const searchParams = useSearchParams();
  const initialGradeId = searchParams.get("grade_id") || "";
  return <TopicsViewContent key={initialGradeId} initialGradeId={initialGradeId} />;
}

function TopicsViewContent({ initialGradeId }) {
  const [grades, setGrades] = useState([]);
  const [topics, setTopics] = useState([]);
  const [selectedGradeId, setSelectedGradeId] = useState(initialGradeId);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [reloadTick, setReloadTick] = useState(0);
  const [loadedKey, setLoadedKey] = useState("");

  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState(null);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState(null);
  const [formGradeId, setFormGradeId] = useState("");
  const [formName, setFormName] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formOrderIndex, setFormOrderIndex] = useState("");
  const [formHighlights, setFormHighlights] = useState([]);
  const [newHighlightText, setNewHighlightText] = useState("");
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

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
    getAdminGrades()
      .then((res) => {
        if (active) setGrades(Array.isArray(res?.data) ? res.data : []);
      })
      .catch(() => {
        if (active) setGrades([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const requestKey = `${selectedGradeId}|${debouncedSearch}|${reloadTick}`;
  const isLoading = loadedKey !== requestKey;

  useEffect(() => {
    let active = true;
    getAdminTopics({
      gradeId: selectedGradeId || null,
      search: debouncedSearch,
    })
      .then((response) => {
        if (!active) return;
        setTopics(Array.isArray(response?.data) ? response.data : []);
        setErrorMessage("");
      })
      .catch((error) => {
        if (!active) return;
        setErrorMessage(
          getApiErrorMessage(error, "Không thể tải danh sách chủ đề."),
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
  }, [selectedGradeId, debouncedSearch, requestKey]);

  const loadTopics = () => setReloadTick((n) => n + 1);

  function openCreateDrawer() {
    setEditingTopic(null);
    setFormGradeId(selectedGradeId || (grades[0] ? String(grades[0].id) : ""));
    setFormName("");
    setFormDescription("");
    setFormOrderIndex("");
    setFormHighlights([]);
    setNewHighlightText("");
    setFormError("");
    setFieldErrors({});
    setDrawerOpen(true);
  }

  function openEditDrawer(topic) {
    setEditingTopic(topic);
    setFormGradeId(String(topic.grade_id || ""));
    setFormName(topic.name || "");
    setFormDescription(topic.description || "");
    setFormOrderIndex(String(topic.order_index ?? 0));
    setFormHighlights(
      Array.isArray(topic.highlights) ? [...topic.highlights] : [],
    );
    setNewHighlightText("");
    setFormError("");
    setFieldErrors({});
    setDrawerOpen(true);
  }

  function addHighlight() {
    const trimmed = newHighlightText.trim();
    if (!trimmed || formHighlights.length >= 20) return;
    setFormHighlights((prev) => [...prev, trimmed]);
    setNewHighlightText("");
  }

  function updateHighlight(index, value) {
    setFormHighlights((prev) =>
      prev.map((item, i) => (i === index ? value : item)),
    );
  }

  function moveHighlight(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= formHighlights.length) return;
    setFormHighlights((prev) => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      return next;
    });
  }

  function removeHighlight(index) {
    setFormHighlights((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSaving) return;

    setFormError("");
    setFieldErrors({});

    if (!formGradeId) {
      setFieldErrors({ grade_id: ["Vui lòng chọn khối lớp."] });
      return;
    }

    const cleanName = formName.trim();
    if (cleanName.length < 2) {
      setFieldErrors({ name: ["Tên chủ đề phải có ít nhất 2 ký tự."] });
      return;
    }

    const cleanedHighlights = formHighlights
      .map((item) => item.trim())
      .filter(Boolean);

    const payload = {
      grade_id: Number(formGradeId),
      name: cleanName,
      description: formDescription.trim() || null,
      highlights: cleanedHighlights.length > 0 ? cleanedHighlights : null,
    };

    if (formOrderIndex.trim() !== "") {
      const parsedOrder = Number(formOrderIndex);
      if (!Number.isInteger(parsedOrder) || parsedOrder < 0) {
        setFieldErrors({
          order_index: ["Thứ tự hiển thị phải là số nguyên lớn hơn hoặc bằng 0."],
        });
        return;
      }
      payload.order_index = parsedOrder;
    } else if (editingTopic) {
      setFieldErrors({
        order_index: ["Thứ tự hiển thị không được để trống khi cập nhật."],
      });
      return;
    }

    setIsSaving(true);
    try {
      if (editingTopic) {
        const res = await updateAdminTopic(editingTopic.id, payload);
        setNotice({
          tone: "success",
          message: res?.message || "Đã cập nhật chủ đề.",
        });
      } else {
        const res = await createAdminTopic(payload);
        setNotice({
          tone: "success",
          message: res?.message || "Đã thêm chủ đề mới.",
        });
      }
      setDrawerOpen(false);
      loadTopics();
    } catch (error) {
      setFieldErrors(getApiFieldErrors(error));
      setFormError(getApiErrorMessage(error, "Không thể lưu chủ đề."));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    setDeleteError("");
    try {
      const res = await deleteAdminTopic(deleteTarget.id);
      setDeleteTarget(null);
      setNotice({
        tone: "success",
        message: res?.message || "Đã xóa chủ đề.",
      });
      loadTopics();
    } catch (error) {
      setDeleteError(getApiErrorMessage(error, "Không thể xóa chủ đề."));
    } finally {
      setIsDeleting(false);
    }
  }

  const hasFilters = Boolean(selectedGradeId || debouncedSearch);

  return (
    <div>
      <AdminPageHeader
        title="Quản lý Chủ đề"
        actions={
          <AdminButton
            variant="primary"
            disabled={grades.length === 0}
            onClick={openCreateDrawer}
          >
            <PlusIcon className="h-4 w-4" />
            <span>Thêm chủ đề</span>
          </AdminButton>
        }
      />

      <AdminNotice
        tone={notice?.tone}
        message={notice?.message}
        onDismiss={() => setNotice(null)}
      />

      <section
        aria-label="Bộ lọc chủ đề"
        className="mb-5 flex flex-col gap-3 rounded-xl border border-admin-border bg-admin-surface p-4 lg:flex-row lg:items-center lg:justify-between"
      >
        <div
          role="group"
          aria-label="Lọc theo khối lớp"
          className="flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            aria-pressed={selectedGradeId === ""}
            onClick={() => setSelectedGradeId("")}
            className={`min-h-[40px] rounded-lg border px-3 text-sm font-medium transition-colors sm:min-h-[34px] sm:text-xs ${
              selectedGradeId === ""
                ? "border-admin-primary bg-admin-primary-tint font-semibold text-admin-primary-deep"
                : "border-admin-border bg-admin-surface text-admin-ink-secondary hover:bg-admin-surface-muted"
            }`}
          >
            Tất cả khối
          </button>
          {grades.map((grade) => {
            const active = String(grade.id) === String(selectedGradeId);
            return (
              <button
                key={grade.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedGradeId(String(grade.id))}
                className={`min-h-[40px] rounded-lg border px-3 text-sm font-medium transition-colors sm:min-h-[34px] sm:text-xs ${
                  active
                    ? "border-admin-primary bg-admin-primary-tint font-semibold text-admin-primary-deep"
                    : "border-admin-border bg-admin-surface text-admin-ink-secondary hover:bg-admin-surface-muted"
                }`}
              >
                {grade.name}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <label htmlFor="topic-search" className="sr-only">
            Tìm kiếm chủ đề
          </label>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-admin-ink-muted" />
          <input
            id="topic-search"
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Tìm theo tên chủ đề..."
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
      </section>

      {isLoading && (
        <AdminTableSkeleton
          rows={5}
          columns={5}
          label="Đang tải danh sách chủ đề..."
        />
      )}

      {!isLoading && errorMessage && (
        <AdminErrorState
          title="Không tải được danh sách chủ đề"
          message={errorMessage}
          onRetry={loadTopics}
        />
      )}

      {!isLoading && !errorMessage && topics.length === 0 && (
        <AdminEmptyState
          title={
            hasFilters
              ? "Không có chủ đề khớp với bộ lọc"
              : "Chưa có chủ đề nào"
          }
          description={
            hasFilters
              ? "Thử xóa từ khóa tìm kiếm hoặc chuyển sang khối lớp khác."
              : "Tạo chủ đề đầu tiên để phân nhóm bài học trong từng khối lớp."
          }
          action={
            hasFilters ? (
              <AdminButton
                variant="secondary"
                onClick={() => {
                  setSelectedGradeId("");
                  setSearchInput("");
                }}
              >
                Đặt lại bộ lọc
              </AdminButton>
            ) : (
              <AdminButton
                variant="primary"
                disabled={grades.length === 0}
                onClick={openCreateDrawer}
              >
                <PlusIcon className="h-4 w-4" />
                <span>Thêm chủ đề đầu tiên</span>
              </AdminButton>
            )
          }
        />
      )}

      {!isLoading && !errorMessage && topics.length > 0 && (
        <>
          <div className="admin-scroll-hint hidden overflow-x-auto rounded-xl border border-admin-border bg-admin-surface sm:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-admin-border bg-admin-surface-muted text-xs font-semibold text-admin-ink-muted">
                  <th className="w-16 px-4 py-3">TT</th>
                  <th className="px-4 py-3">Chủ đề & Mô tả</th>
                  <th className="w-28 px-4 py-3">Khối lớp</th>
                  <th className="w-40 px-4 py-3">Bài học (XB / Tổng)</th>
                  <th className="w-56 px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-admin-border">
                {topics.map((topic) => {
                  const highlightsCount = Array.isArray(topic.highlights)
                    ? topic.highlights.length
                    : 0;
                  return (
                    <tr key={topic.id} className="hover:bg-admin-canvas/70">
                      <td className="px-4 py-3.5 align-top font-semibold text-admin-ink-muted tabular-nums">
                        {formatIndex(topic.order_index)}
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <p className="font-semibold text-admin-ink">
                          {topic.name}
                        </p>
                        {topic.description && (
                          <p className="mt-0.5 line-clamp-2 max-w-xl text-xs text-admin-ink-muted">
                            {topic.description}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-admin-ink-muted tabular-nums">
                          /{topic.slug}
                          {highlightsCount > 0
                            ? ` • ${highlightsCount} điểm trọng tâm`
                            : ""}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 align-top font-medium text-admin-ink-secondary">
                        {topic.grade?.name || `Khối #${topic.grade_id}`}
                      </td>
                      <td className="px-4 py-3.5 align-top text-admin-ink-secondary tabular-nums">
                        <span className="font-semibold text-admin-ink">
                          {topic.published_lessons_count || 0}
                        </span>{" "}
                        / {topic.lessons_count || 0} bài
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/admin/lessons?grade_id=${topic.grade_id}&topic_id=${topic.id}`}
                            className="inline-flex min-h-[34px] shrink-0 items-center whitespace-nowrap rounded-lg border border-admin-border px-2.5 text-xs font-semibold text-admin-ink-secondary hover:bg-admin-surface-muted hover:text-admin-ink"
                          >
                            Bài học
                          </Link>
                          <AdminButton
                            variant="secondary"
                            size="sm"
                            onClick={() => openEditDrawer(topic)}
                          >
                            <EditIcon className="h-3.5 w-3.5" />
                            <span>Sửa</span>
                          </AdminButton>
                          <AdminButton
                            variant="danger-outline"
                            size="sm"
                            onClick={() => {
                              setDeleteError("");
                              setDeleteTarget(topic);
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

          <div className="space-y-3 sm:hidden">
            {topics.map((topic) => (
              <article
                key={topic.id}
                className="rounded-xl border border-admin-border bg-admin-surface p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-admin-ink-muted tabular-nums">
                      {topic.grade?.name || `Khối #${topic.grade_id}`} • Thứ tự{" "}
                      {formatIndex(topic.order_index)}
                    </p>
                    <h2 className="mt-0.5 text-base font-bold text-admin-ink">
                      {topic.name}
                    </h2>
                  </div>
                </div>
                {topic.description && (
                  <p className="mt-1.5 text-sm text-admin-ink-secondary">
                    {topic.description}
                  </p>
                )}
                <p className="mt-2 text-xs text-admin-ink-muted tabular-nums">
                  Bài học: {topic.published_lessons_count || 0}/
                  {topic.lessons_count || 0} đã xuất bản
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link
                    href={`/admin/lessons?grade_id=${topic.grade_id}&topic_id=${topic.id}`}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-lg border border-admin-border-control-surface px-3 text-sm font-medium text-admin-ink hover:bg-admin-surface-muted"
                  >
                    Bài học
                  </Link>
                  <AdminButton
                    variant="secondary"
                    onClick={() => openEditDrawer(topic)}
                  >
                    <EditIcon className="h-4 w-4" />
                    <span>Sửa</span>
                  </AdminButton>
                  <AdminButton
                    variant="danger-outline"
                    onClick={() => {
                      setDeleteError("");
                      setDeleteTarget(topic);
                    }}
                  >
                    <TrashIcon className="h-4 w-4" />
                    <span>Xóa</span>
                  </AdminButton>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      <AdminDrawer
        open={drawerOpen}
        onClose={isSaving ? () => {} : () => setDrawerOpen(false)}
        title={editingTopic ? "Chỉnh sửa chủ đề" : "Thêm chủ đề mới"}
        widthClass="max-w-lg"
        footer={
          <>
            <AdminButton
              variant="secondary"
              disabled={isSaving}
              onClick={() => setDrawerOpen(false)}
            >
              Hủy
            </AdminButton>
            <AdminButton
              type="submit"
              form="topic-form"
              variant="primary"
              disabled={isSaving}
            >
              {isSaving
                ? "Đang lưu..."
                : editingTopic
                  ? "Lưu thay đổi"
                  : "Tạo chủ đề"}
            </AdminButton>
          </>
        }
      >
        <form id="topic-form" onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-red-300 bg-admin-danger-bg px-3.5 py-2.5 text-sm text-admin-danger-text"
            >
              {formError}
            </div>
          )}

          <div>
            <label htmlFor="topic-grade" className={ADMIN_LABEL_CLASS}>
              Khối lớp <span className="text-admin-danger-text">*</span>
            </label>
            <select
              id="topic-grade"
              required
              value={formGradeId}
              onChange={(e) => setFormGradeId(e.target.value)}
              aria-invalid={Boolean(fieldErrors.grade_id)}
              className={ADMIN_INPUT_CLASS}
            >
              <option value="">Chọn khối lớp</option>
              {grades.map((grade) => (
                <option key={grade.id} value={grade.id}>
                  {grade.name}
                </option>
              ))}
            </select>
            {fieldErrors.grade_id?.[0] && (
              <p role="alert" className="mt-1 text-xs text-admin-danger-text">
                {fieldErrors.grade_id[0]}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="topic-name" className={ADMIN_LABEL_CLASS}>
              Tên chủ đề <span className="text-admin-danger-text">*</span>
            </label>
            <input
              id="topic-name"
              type="text"
              required
              minLength={2}
              maxLength={255}
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder="Ví dụ: Khoa học tự nhiên"
              aria-invalid={Boolean(fieldErrors.name)}
              className={ADMIN_INPUT_CLASS}
            />
            {fieldErrors.name?.[0] && (
              <p role="alert" className="mt-1 text-xs text-admin-danger-text">
                {fieldErrors.name[0]}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="topic-order" className={ADMIN_LABEL_CLASS}>
              Thứ tự hiển thị
            </label>
            <input
              id="topic-order"
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              value={formOrderIndex}
              onChange={(e) => setFormOrderIndex(e.target.value)}
              placeholder={editingTopic ? "Nhập số >= 0" : "Để trống để xếp cuối"}
              aria-invalid={Boolean(fieldErrors.order_index)}
              className={ADMIN_INPUT_CLASS}
            />
            {fieldErrors.order_index?.[0] && (
              <p role="alert" className="mt-1 text-xs text-admin-danger-text">
                {fieldErrors.order_index[0]}
              </p>
            )}
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="topic-description" className="text-sm font-medium text-admin-ink">
                Mô tả chủ đề
              </label>
              <span className="text-xs text-admin-ink-muted tabular-nums">
                {formDescription.length}/2000
              </span>
            </div>
            <textarea
              id="topic-description"
              rows={3}
              maxLength={2000}
              value={formDescription}
              onChange={(e) => setFormDescription(e.target.value)}
              placeholder="Giới thiệu ngắn gọn về nội dung và mục tiêu của chủ đề..."
              className={`${ADMIN_INPUT_CLASS} min-h-[88px] resize-y`}
            />
          </div>

          <fieldset className="rounded-lg border border-admin-border bg-admin-canvas p-3.5">
            <legend className="px-1 text-sm font-semibold text-admin-ink">
              Nội dung trọng tâm ({formHighlights.length}/20)
            </legend>

            <div className="mt-2 flex gap-2">
              <label htmlFor="topic-new-highlight" className="sr-only">
                Thêm mục nội dung trọng tâm
              </label>
              <input
                id="topic-new-highlight"
                type="text"
                maxLength={255}
                value={newHighlightText}
                onChange={(e) => setNewHighlightText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addHighlight();
                  }
                }}
                placeholder="Nhập ý trọng tâm rồi bấm Thêm..."
                className={ADMIN_INPUT_CLASS}
              />
              <AdminButton
                variant="secondary"
                disabled={!newHighlightText.trim() || formHighlights.length >= 20}
                onClick={addHighlight}
              >
                Thêm
              </AdminButton>
            </div>

            {formHighlights.length > 0 && (
              <ul className="mt-3 space-y-2">
                {formHighlights.map((item, index) => (
                  <li key={`hl-${index}`} className="flex items-center gap-1.5">
                    <span className="w-6 shrink-0 text-xs font-semibold text-admin-ink-muted tabular-nums">
                      {formatIndex(index + 1)}
                    </span>
                    <input
                      id={`topic-highlight-${index}`}
                      name={`highlights[${index}]`}
                      type="text"
                      maxLength={255}
                      aria-label={`Nội dung trọng tâm thứ ${index + 1}`}
                      value={item}
                      onChange={(e) => updateHighlight(index, e.target.value)}
                      className={ADMIN_INPUT_CLASS}
                    />
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => moveHighlight(index, -1)}
                      aria-label={`Di chuyển mục ${index + 1} lên`}
                      className="flex h-10 w-9 shrink-0 items-center justify-center rounded-lg border border-admin-border bg-admin-surface text-admin-ink-secondary hover:bg-admin-surface-muted disabled:opacity-40"
                    >
                      <ArrowUpIcon className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={index === formHighlights.length - 1}
                      onClick={() => moveHighlight(index, 1)}
                      aria-label={`Di chuyển mục ${index + 1} xuống`}
                      className="flex h-10 w-9 shrink-0 items-center justify-center rounded-lg border border-admin-border bg-admin-surface text-admin-ink-secondary hover:bg-admin-surface-muted disabled:opacity-40"
                    >
                      <ArrowDownIcon className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeHighlight(index)}
                      aria-label={`Xóa mục ${index + 1}`}
                      className="flex h-10 w-9 shrink-0 items-center justify-center rounded-lg border border-red-200 bg-admin-surface text-admin-danger-text hover:bg-admin-danger-bg"
                    >
                      <TrashIcon className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </fieldset>
        </form>
      </AdminDrawer>

      <AdminConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Xác nhận xóa chủ đề"
        message={
          deleteTarget
            ? deleteTarget.lessons_count > 0
              ? `Chủ đề "${deleteTarget.name}" hiện còn ${deleteTarget.lessons_count} bài học. Hệ thống chỉ cho phép xóa chủ đề sau khi đã xóa hết bài học bên trong.`
              : `Bạn có chắc muốn xóa chủ đề "${deleteTarget.name}"? Thao tác này không thể hoàn tác.`
            : ""
        }
        confirmLabel="Xóa chủ đề"
        isSubmitting={isDeleting}
        errorMessage={deleteError}
      />
    </div>
  );
}
