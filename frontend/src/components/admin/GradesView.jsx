"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ADMIN_INPUT_CLASS,
  ADMIN_LABEL_CLASS,
  AdminButton,
  AdminConfirmDialog,
  AdminEmptyState,
  AdminErrorState,
  AdminModal,
  AdminNotice,
  AdminPageHeader,
  AdminTableSkeleton,
  formatIndex,
} from "@/components/admin/AdminPrimitives";
import { EditIcon, PlusIcon, TrashIcon } from "@/components/icons/AdminIcons";
import { getApiErrorMessage, getApiFieldErrors } from "@/lib/axios";
import {
  createAdminGrade,
  deleteAdminGrade,
  getAdminGrades,
  updateAdminGrade,
} from "@/services/adminService";

export default function GradesView() {
  const [grades, setGrades] = useState([]);
  const [reloadTick, setReloadTick] = useState(0);
  const [loadedKey, setLoadedKey] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingGrade, setEditingGrade] = useState(null);
  const [name, setName] = useState("");
  const [orderIndex, setOrderIndex] = useState("");
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const requestKey = String(reloadTick);
  const isLoading = loadedKey !== requestKey;

  useEffect(() => {
    let active = true;
    getAdminGrades()
      .then((response) => {
        if (!active) return;
        setGrades(Array.isArray(response?.data) ? response.data : []);
        setErrorMessage("");
      })
      .catch((error) => {
        if (!active) return;
        setErrorMessage(
          getApiErrorMessage(error, "Không thể tải danh sách khối lớp."),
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
  }, [requestKey]);

  const loadGrades = () => setReloadTick((n) => n + 1);

  function openCreateModal() {
    setEditingGrade(null);
    setName("");
    setOrderIndex("");
    setFormError("");
    setFieldErrors({});
    setFormOpen(true);
  }

  function openEditModal(grade) {
    setEditingGrade(grade);
    setName(grade.name || "");
    setOrderIndex(String(grade.order_index ?? 0));
    setFormError("");
    setFieldErrors({});
    setFormOpen(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSaving) return;

    setFormError("");
    setFieldErrors({});

    const cleanName = name.trim();
    if (cleanName.length < 2) {
      setFieldErrors({ name: ["Tên khối lớp phải có ít nhất 2 ký tự."] });
      return;
    }

    const payload = { name: cleanName };
    if (orderIndex.trim() !== "") {
      const parsedOrder = Number(orderIndex);
      if (!Number.isInteger(parsedOrder) || parsedOrder < 0) {
        setFieldErrors({
          order_index: ["Thứ tự hiển thị phải là số nguyên lớn hơn hoặc bằng 0."],
        });
        return;
      }
      payload.order_index = parsedOrder;
    } else if (editingGrade) {
      setFieldErrors({
        order_index: ["Thứ tự hiển thị không được để trống khi cập nhật."],
      });
      return;
    }

    setIsSaving(true);
    try {
      if (editingGrade) {
        const res = await updateAdminGrade(editingGrade.id, payload);
        setNotice({
          tone: "success",
          message: res?.message || "Đã cập nhật khối lớp.",
        });
      } else {
        const res = await createAdminGrade(payload);
        setNotice({
          tone: "success",
          message: res?.message || "Đã thêm khối lớp mới.",
        });
      }
      setFormOpen(false);
      loadGrades();
    } catch (error) {
      setFieldErrors(getApiFieldErrors(error));
      setFormError(getApiErrorMessage(error, "Không thể lưu khối lớp."));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    setDeleteError("");
    try {
      const res = await deleteAdminGrade(deleteTarget.id);
      setDeleteTarget(null);
      setNotice({
        tone: "success",
        message: res?.message || "Đã xóa khối lớp.",
      });
      loadGrades();
    } catch (error) {
      setDeleteError(getApiErrorMessage(error, "Không thể xóa khối lớp."));
    } finally {
      setIsDeleting(false);
    }
  }

  const totalTopics = grades.reduce((sum, g) => sum + (g.topics_count || 0), 0);
  const totalLessons = grades.reduce(
    (sum, g) => sum + (g.lessons_count || 0),
    0,
  );
  const totalPublished = grades.reduce(
    (sum, g) => sum + (g.published_lessons_count || 0),
    0,
  );

  return (
    <div>
      <AdminPageHeader
        title="Quản lý Khối lớp"
        actions={
          <AdminButton variant="primary" onClick={openCreateModal}>
            <PlusIcon className="h-4 w-4" />
            <span>Thêm khối lớp</span>
          </AdminButton>
        }
      />

      <AdminNotice
        tone={notice?.tone}
        message={notice?.message}
        onDismiss={() => setNotice(null)}
      />

      {!isLoading && !errorMessage && grades.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border border-admin-border bg-admin-surface px-4 py-3 text-sm text-admin-ink-secondary tabular-nums">
          <span>
            Tổng khối lớp:{" "}
            <strong className="text-admin-ink">{grades.length}</strong>
          </span>
          <span>
            Tổng chủ đề:{" "}
            <strong className="text-admin-ink">{totalTopics}</strong>
          </span>
          <span>
            Bài học đã xuất bản:{" "}
            <strong className="text-admin-primary-hover">
              {totalPublished} / {totalLessons}
            </strong>
          </span>
        </div>
      )}

      {isLoading && (
        <AdminTableSkeleton
          rows={4}
          columns={5}
          label="Đang tải danh sách khối lớp..."
        />
      )}

      {!isLoading && errorMessage && (
        <AdminErrorState
          title="Không tải được danh sách khối lớp"
          message={errorMessage}
          onRetry={loadGrades}
        />
      )}

      {!isLoading && !errorMessage && grades.length === 0 && (
        <AdminEmptyState
          title="Chưa có khối lớp nào"
          description="Tạo khối lớp đầu tiên (ví dụ: Lớp 6) để bắt đầu thêm chủ đề và bài học STEM."
          action={
            <AdminButton variant="primary" onClick={openCreateModal}>
              <PlusIcon className="h-4 w-4" />
              <span>Thêm khối lớp đầu tiên</span>
            </AdminButton>
          }
        />
      )}

      {!isLoading && !errorMessage && grades.length > 0 && (
        <>
          <div className="admin-scroll-hint hidden overflow-x-auto rounded-xl border border-admin-border bg-admin-surface sm:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-admin-border bg-admin-surface-muted text-xs font-semibold text-admin-ink-muted">
                  <th className="w-20 px-4 py-3">Thứ tự</th>
                  <th className="px-4 py-3">Khối lớp</th>
                  <th className="px-4 py-3">Chủ đề</th>
                  <th className="px-4 py-3">Bài học (Xuất bản / Tổng)</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-admin-border">
                {grades.map((grade) => {
                  const lessonsTotal = grade.lessons_count || 0;
                  const lessonsPub = grade.published_lessons_count || 0;
                  const pct =
                    lessonsTotal > 0
                      ? Math.round((lessonsPub / lessonsTotal) * 100)
                      : 0;
                  return (
                    <tr key={grade.id} className="hover:bg-admin-canvas/70">
                      <td className="px-4 py-3.5 font-semibold text-admin-ink-muted tabular-nums">
                        {formatIndex(grade.order_index)}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-admin-ink">
                          {grade.name}
                        </p>
                        <p className="text-xs text-admin-ink-muted">
                          /{grade.slug}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-admin-ink-secondary tabular-nums">
                        <Link
                          href={`/admin/topics?grade_id=${grade.id}`}
                          className="font-medium text-admin-primary hover:underline"
                        >
                          {grade.topics_count || 0} chủ đề
                        </Link>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex max-w-[200px] items-center gap-2.5 tabular-nums">
                          <span className="text-sm font-medium text-admin-ink">
                            {lessonsPub}/{lessonsTotal}
                          </span>
                          <div
                            aria-hidden="true"
                            className="h-2 flex-1 overflow-hidden rounded-sm border border-admin-border bg-admin-surface-muted"
                          >
                            <div
                              className="h-full bg-admin-primary"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/admin/lessons?grade_id=${grade.id}`}
                            className="inline-flex min-h-[34px] shrink-0 items-center whitespace-nowrap rounded-lg border border-admin-border px-2.5 text-xs font-semibold text-admin-ink-secondary hover:bg-admin-surface-muted hover:text-admin-ink"
                          >
                            Bài học
                          </Link>
                          <AdminButton
                            variant="secondary"
                            size="sm"
                            onClick={() => openEditModal(grade)}
                          >
                            <EditIcon className="h-3.5 w-3.5" />
                            <span>Sửa</span>
                          </AdminButton>
                          <AdminButton
                            variant="danger-outline"
                            size="sm"
                            onClick={() => {
                              setDeleteError("");
                              setDeleteTarget(grade);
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
            {grades.map((grade) => {
              const lessonsTotal = grade.lessons_count || 0;
              const lessonsPub = grade.published_lessons_count || 0;
              return (
                <article
                  key={grade.id}
                  className="rounded-xl border border-admin-border bg-admin-surface p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-xs font-semibold text-admin-ink-muted tabular-nums">
                        Thứ tự {formatIndex(grade.order_index)}
                      </span>
                      <h2 className="text-base font-bold text-admin-ink">
                        {grade.name}
                      </h2>
                      <p className="text-xs text-admin-ink-muted">
                        /{grade.slug}
                      </p>
                    </div>
                  </div>

                  <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-admin-border pt-3 text-sm tabular-nums">
                    <div>
                      <dt className="text-xs text-admin-ink-muted">Chủ đề</dt>
                      <dd className="font-semibold text-admin-ink">
                        {grade.topics_count || 0}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-admin-ink-muted">
                        Xuất bản / Tổng bài
                      </dt>
                      <dd className="font-semibold text-admin-ink">
                        {lessonsPub} / {lessonsTotal}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link
                      href={`/admin/topics?grade_id=${grade.id}`}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-lg border border-admin-border-control-surface px-3 text-sm font-medium text-admin-ink hover:bg-admin-surface-muted"
                    >
                      Xem chủ đề
                    </Link>
                    <AdminButton
                      variant="secondary"
                      onClick={() => openEditModal(grade)}
                    >
                      <EditIcon className="h-4 w-4" />
                      <span>Sửa</span>
                    </AdminButton>
                    <AdminButton
                      variant="danger-outline"
                      onClick={() => {
                        setDeleteError("");
                        setDeleteTarget(grade);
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

      <AdminModal
        open={formOpen}
        onClose={isSaving ? () => {} : () => setFormOpen(false)}
        title={editingGrade ? "Chỉnh sửa khối lớp" : "Thêm khối lớp mới"}
        description="Slug đường dẫn sẽ được máy chủ tự tạo và đồng bộ từ tên khối lớp."
        footer={
          <>
            <AdminButton
              variant="secondary"
              disabled={isSaving}
              onClick={() => setFormOpen(false)}
            >
              Hủy
            </AdminButton>
            <AdminButton
              type="submit"
              form="grade-form"
              variant="primary"
              disabled={isSaving}
            >
              {isSaving
                ? "Đang lưu..."
                : editingGrade
                  ? "Lưu thay đổi"
                  : "Tạo khối lớp"}
            </AdminButton>
          </>
        }
      >
        <form id="grade-form" onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-red-300 bg-admin-danger-bg px-3.5 py-2.5 text-sm text-admin-danger-text"
            >
              {formError}
            </div>
          )}

          <div>
            <label htmlFor="grade-name" className={ADMIN_LABEL_CLASS}>
              Tên khối lớp <span className="text-admin-danger-text">*</span>
            </label>
            <input
              id="grade-name"
              type="text"
              required
              minLength={2}
              maxLength={50}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ví dụ: Lớp 6"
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
            <label htmlFor="grade-order" className={ADMIN_LABEL_CLASS}>
              Thứ tự hiển thị
            </label>
            <input
              id="grade-order"
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              value={orderIndex}
              onChange={(e) => setOrderIndex(e.target.value)}
              placeholder={editingGrade ? "Nhập số >= 0" : "Để trống để xếp cuối"}
              aria-invalid={Boolean(fieldErrors.order_index)}
              className={ADMIN_INPUT_CLASS}
            />
            {fieldErrors.order_index?.[0] && (
              <p role="alert" className="mt-1 text-xs text-admin-danger-text">
                {fieldErrors.order_index[0]}
              </p>
            )}
          </div>
        </form>
      </AdminModal>

      <AdminConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Xác nhận xóa khối lớp"
        message={
          deleteTarget
            ? deleteTarget.topics_count > 0
              ? `Khối "${deleteTarget.name}" hiện vẫn còn ${deleteTarget.topics_count} chủ đề. Hệ thống chỉ cho phép xóa khối lớp khi không còn chủ đề nào bên trong.`
              : `Bạn có chắc muốn xóa khối "${deleteTarget.name}"? Thao tác này không thể hoàn tác.`
            : ""
        }
        confirmLabel="Xóa khối lớp"
        isSubmitting={isDeleting}
        errorMessage={deleteError}
      />
    </div>
  );
}
