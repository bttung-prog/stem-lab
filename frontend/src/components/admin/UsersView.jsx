"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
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
  AdminPagination,
  AdminTableSkeleton,
  StatusBadge,
  ThreeStageProgress,
  formatDateTimeVi,
  formatIndex,
  formatScore,
  getInitials,
} from "@/components/admin/AdminPrimitives";
import {
  CloseIcon,
  LockIcon,
  PlusIcon,
  SearchIcon,
  UnlockIcon,
} from "@/components/icons/AdminIcons";
import { EyeIcon, EyeOffIcon } from "@/components/icons/UiIcons";
import { getApiErrorMessage, getApiFieldErrors } from "@/lib/axios";
import {
  createAdminAccount,
  getAdminGrades,
  getAdminUserAttemptDetail,
  getAdminUserAttempts,
  getAdminUserDetail,
  getAdminUserProgress,
  getAdminUsers,
  updateAdminUserStatus,
} from "@/services/adminService";

export default function UsersView() {
  const searchParams = useSearchParams();
  const initRole = searchParams.get("role") || "";
  const initStatus = searchParams.get("status") || "";

  return (
    <UsersViewContent
      key={`${initRole}|${initStatus}`}
      initRole={initRole}
      initStatus={initStatus}
    />
  );
}

function UsersViewContent({ initRole, initStatus }) {
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [grades, setGrades] = useState([]);

  const [roleFilter, setRoleFilter] = useState(initRole);
  const [statusFilter, setStatusFilter] = useState(initStatus);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);
  const [loadedKey, setLoadedKey] = useState("");

  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [adminFullname, setAdminFullname] = useState("");
  const [adminUsername, setAdminUsername] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [createError, setCreateError] = useState("");
  const [createFieldErrors, setCreateFieldErrors] = useState({});
  const [isCreating, setIsCreating] = useState(false);

  const [statusTarget, setStatusTarget] = useState(null);
  const [statusError, setStatusError] = useState("");
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const [dossierUserId, setDossierUserId] = useState(null);
  const [dossierTab, setDossierTab] = useState("progress");
  const [userDetail, setUserDetail] = useState(null);
  const [userProgress, setUserProgress] = useState([]);
  const [userAttempts, setUserAttempts] = useState([]);
  const [userAttemptsMeta, setUserAttemptsMeta] = useState(null);
  const [userAttemptsPage, setUserAttemptsPage] = useState(1);
  const [progressGradeFilter, setProgressGradeFilter] = useState("");
  const [progressCompletedFilter, setProgressCompletedFilter] = useState("");
  const [dossierLoading, setDossierLoading] = useState(false);
  const [dossierError, setDossierError] = useState("");
  const dossierReqIdRef = useRef(0);

  const [expandedAttemptId, setExpandedAttemptId] = useState(null);
  const [expandedAttemptDetail, setExpandedAttemptDetail] = useState(null);
  const [expandedAttemptLoading, setExpandedAttemptLoading] = useState(false);
  const attemptReqIdRef = useRef(0);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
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

  const requestKey = `${debouncedSearch}|${roleFilter}|${statusFilter}|${page}|${reloadTick}`;
  const isLoading = loadedKey !== requestKey;

  useEffect(() => {
    let active = true;
    getAdminUsers({
      search: debouncedSearch,
      role: roleFilter,
      status: statusFilter,
      page,
      perPage: 20,
    })
      .then((res) => {
        if (!active) return;
        setUsers(Array.isArray(res?.data) ? res.data : []);
        setPagination(res?.meta?.pagination || null);
        setErrorMessage("");
      })
      .catch((error) => {
        if (!active) return;
        setErrorMessage(
          getApiErrorMessage(error, "Không thể tải danh sách người dùng."),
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
  }, [debouncedSearch, roleFilter, statusFilter, page, requestKey]);

  const loadUsers = () => setReloadTick((n) => n + 1);

  const loadDossier = useCallback(
    async (userId, { gradeId = "", completed = "", attemptsPage = 1 } = {}) => {
      const reqId = dossierReqIdRef.current + 1;
      dossierReqIdRef.current = reqId;
      setDossierLoading(true);
      setDossierError("");
      try {
        const [detailRes, progressRes, attemptsRes] = await Promise.all([
          getAdminUserDetail(userId),
          getAdminUserProgress(userId, {
            gradeId: gradeId || null,
            completed,
          }),
          getAdminUserAttempts(userId, { page: attemptsPage, perPage: 10 }),
        ]);
        if (dossierReqIdRef.current !== reqId) return;
        setUserDetail(detailRes?.data || null);
        setUserProgress(
          Array.isArray(progressRes?.data) ? progressRes.data : [],
        );
        setUserAttempts(
          Array.isArray(attemptsRes?.data) ? attemptsRes.data : [],
        );
        setUserAttemptsMeta(attemptsRes?.meta || null);
      } catch (error) {
        if (dossierReqIdRef.current !== reqId) return;
        setDossierError(
          getApiErrorMessage(error, "Không thể tải hồ sơ học tập người dùng."),
        );
      } finally {
        if (dossierReqIdRef.current === reqId) {
          setDossierLoading(false);
        }
      }
    },
    [],
  );

  function openDossier(userId) {
    setDossierUserId(userId);
    setDossierTab("progress");
    setProgressGradeFilter("");
    setProgressCompletedFilter("");
    setUserAttemptsPage(1);
    setExpandedAttemptId(null);
    setExpandedAttemptDetail(null);
    loadDossier(userId, { gradeId: "", completed: "", attemptsPage: 1 });
  }

  async function refreshProgressOnly(nextGrade, nextCompleted) {
    if (!dossierUserId) return;
    setProgressGradeFilter(nextGrade);
    setProgressCompletedFilter(nextCompleted);
    try {
      const res = await getAdminUserProgress(dossierUserId, {
        gradeId: nextGrade || null,
        completed: nextCompleted,
      });
      setUserProgress(Array.isArray(res?.data) ? res.data : []);
    } catch (error) {
      setDossierError(
        getApiErrorMessage(error, "Không thể lọc tiến độ bài học."),
      );
    }
  }

  async function handleUserAttemptsPage(nextPage) {
    if (!dossierUserId) return;
    setUserAttemptsPage(nextPage);
    setExpandedAttemptId(null);
    setExpandedAttemptDetail(null);
    try {
      const res = await getAdminUserAttempts(dossierUserId, {
        page: nextPage,
        perPage: 10,
      });
      setUserAttempts(Array.isArray(res?.data) ? res.data : []);
      setUserAttemptsMeta(res?.meta || null);
    } catch (error) {
      setDossierError(
        getApiErrorMessage(error, "Không thể tải trang lịch sử quiz."),
      );
    }
  }

  async function toggleAttemptDetail(attemptId) {
    if (expandedAttemptId === attemptId) {
      attemptReqIdRef.current += 1;
      setExpandedAttemptId(null);
      setExpandedAttemptDetail(null);
      setExpandedAttemptLoading(false);
      return;
    }
    if (!dossierUserId) return;
    const reqId = attemptReqIdRef.current + 1;
    attemptReqIdRef.current = reqId;
    setExpandedAttemptId(attemptId);
    setExpandedAttemptDetail(null);
    setExpandedAttemptLoading(true);
    try {
      const res = await getAdminUserAttemptDetail(dossierUserId, attemptId);
      if (attemptReqIdRef.current !== reqId) return;
      setExpandedAttemptDetail(res?.data || null);
    } catch {
      if (attemptReqIdRef.current !== reqId) return;
      setExpandedAttemptDetail(null);
    } finally {
      if (attemptReqIdRef.current === reqId) {
        setExpandedAttemptLoading(false);
      }
    }
  }

  function openCreateAdminModal() {
    setAdminFullname("");
    setAdminUsername("");
    setAdminEmail("");
    setAdminPassword("");
    setShowPassword(false);
    setCreateError("");
    setCreateFieldErrors({});
    setCreateOpen(true);
  }

  async function handleCreateAdmin(event) {
    event.preventDefault();
    if (isCreating) return;
    setCreateError("");
    setCreateFieldErrors({});

    const localErrors = {};
    if (adminFullname.trim().length < 3) {
      localErrors.fullname = ["Họ và tên phải có ít nhất 3 ký tự."];
    }
    if (!/^[a-zA-Z0-9_]{3,50}$/.test(adminUsername.trim())) {
      localErrors.username = [
        "Tên đăng nhập dài 3 đến 50 ký tự, chỉ gồm chữ không dấu, số và dấu gạch dưới.",
      ];
    }
    if (!adminEmail.trim().includes("@")) {
      localErrors.email = ["Email chưa đúng định dạng."];
    }
    if (adminPassword.length < 6) {
      localErrors.password = ["Mật khẩu phải có ít nhất 6 ký tự."];
    }

    if (Object.keys(localErrors).length > 0) {
      setCreateFieldErrors(localErrors);
      return;
    }

    setIsCreating(true);
    try {
      const res = await createAdminAccount({
        fullname: adminFullname.trim(),
        username: adminUsername.trim(),
        email: adminEmail.trim(),
        password: adminPassword,
      });
      setCreateOpen(false);
      setNotice({
        tone: "success",
        message: res?.message || "Đã tạo tài khoản quản trị viên mới.",
      });
      loadUsers();
    } catch (error) {
      setCreateFieldErrors(getApiFieldErrors(error));
      setCreateError(
        getApiErrorMessage(error, "Không thể tạo tài khoản quản trị viên."),
      );
    } finally {
      setIsCreating(false);
    }
  }

  async function handleConfirmStatusToggle() {
    if (!statusTarget || isUpdatingStatus) return;
    const nextStatus =
      statusTarget.status === "active" ? "inactive" : "active";
    setIsUpdatingStatus(true);
    setStatusError("");
    try {
      const res = await updateAdminUserStatus(statusTarget.id, nextStatus);
      setStatusTarget(null);
      setNotice({
        tone: "success",
        message:
          res?.message ||
          (nextStatus === "inactive"
            ? "Đã khóa tài khoản học sinh."
            : "Đã mở khóa tài khoản học sinh."),
      });
      loadUsers();
      if (dossierUserId === statusTarget.id) {
        loadDossier(dossierUserId, {
          gradeId: progressGradeFilter,
          completed: progressCompletedFilter,
          attemptsPage: userAttemptsPage,
        });
      }
    } catch (error) {
      setStatusError(
        getApiErrorMessage(error, "Không thể cập nhật trạng thái tài khoản."),
      );
    } finally {
      setIsUpdatingStatus(false);
    }
  }

  const hasFilters = Boolean(debouncedSearch || roleFilter || statusFilter);

  return (
    <div>
      <AdminPageHeader
        title="Quản lý Người dùng"
        actions={
          <AdminButton variant="primary" onClick={openCreateAdminModal}>
            <PlusIcon className="h-4 w-4" />
            <span>Tạo tài khoản Admin</span>
          </AdminButton>
        }
      />

      <AdminNotice
        tone={notice?.tone}
        message={notice?.message}
        onDismiss={() => setNotice(null)}
      />

      <section
        aria-label="Bộ lọc người dùng"
        className="mb-5 grid grid-cols-1 gap-3 rounded-xl border border-admin-border bg-admin-surface p-4 sm:grid-cols-3"
      >
        <div>
          <label
            htmlFor="user-filter-search"
            className="mb-1 block text-xs font-semibold text-admin-ink-muted"
          >
            Tìm kiếm
          </label>
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-admin-ink-muted" />
            <input
              id="user-filter-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tên, username hoặc email..."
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

        <div>
          <label
            htmlFor="user-filter-role"
            className="mb-1 block text-xs font-semibold text-admin-ink-muted"
          >
            Vai trò
          </label>
          <select
            id="user-filter-role"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className={ADMIN_INPUT_CLASS}
          >
            <option value="">Tất cả vai trò</option>
            <option value="student">Học sinh</option>
            <option value="admin">Quản trị viên</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="user-filter-status"
            className="mb-1 block text-xs font-semibold text-admin-ink-muted"
          >
            Trạng thái tài khoản
          </label>
          <select
            id="user-filter-status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className={ADMIN_INPUT_CLASS}
          >
            <option value="">Tất cả trạng thái</option>
            <option value="active">Hoạt động</option>
            <option value="inactive">Bị khóa</option>
          </select>
        </div>
      </section>

      {isLoading && (
        <AdminTableSkeleton
          rows={6}
          columns={5}
          label="Đang tải danh sách người dùng..."
        />
      )}

      {!isLoading && errorMessage && (
        <AdminErrorState
          title="Không tải được danh sách người dùng"
          message={errorMessage}
          onRetry={loadUsers}
        />
      )}

      {!isLoading && !errorMessage && users.length === 0 && (
        <AdminEmptyState
          title={
            hasFilters
              ? "Không tìm thấy người dùng phù hợp"
              : "Chưa có tài khoản người dùng nào"
          }
          description={
            hasFilters
              ? "Thử đặt lại từ khóa tìm kiếm hoặc bộ lọc vai trò/trạng thái."
              : "Tài khoản học sinh đăng ký sẽ hiển thị tại đây."
          }
          action={
            hasFilters ? (
              <AdminButton
                variant="secondary"
                onClick={() => {
                  setSearchInput("");
                  setRoleFilter("");
                  setStatusFilter("");
                  setPage(1);
                }}
              >
                Đặt lại bộ lọc
              </AdminButton>
            ) : null
          }
        />
      )}

      {!isLoading && !errorMessage && users.length > 0 && (
        <>
          <div className="admin-scroll-hint hidden overflow-x-auto rounded-xl border border-admin-border bg-admin-surface lg:block">
            <table className="w-full min-w-[860px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-admin-border bg-admin-surface-muted text-xs font-semibold text-admin-ink-muted">
                  <th className="px-4 py-3">Người dùng</th>
                  <th className="w-36 whitespace-nowrap px-4 py-3">Vai trò</th>
                  <th className="w-32 whitespace-nowrap px-4 py-3">Trạng thái</th>
                  <th className="w-40 whitespace-nowrap px-4 py-3">Tiến độ học tập</th>
                  <th className="w-40 whitespace-nowrap px-4 py-3">Đăng nhập gần nhất</th>
                  <th className="w-48 whitespace-nowrap px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-admin-border">
                {users.map((u) => {
                  const isAdmin = u.role === "admin";
                  const isActive = u.status === "active";
                  return (
                    <tr key={u.id} className="hover:bg-admin-canvas/70">
                      <td className="px-4 py-3.5">
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            aria-hidden="true"
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                              isAdmin
                                ? "bg-admin-primary text-white"
                                : "bg-admin-primary-tint text-admin-primary-deep"
                            }`}
                          >
                            {getInitials(u.fullname, u.username)}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-semibold text-admin-ink">
                              {u.fullname || u.username}
                            </p>
                            <p className="truncate text-xs text-admin-ink-muted">
                              @{u.username} • {u.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={isAdmin ? "admin" : "student"} />
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={isActive ? "active" : "inactive"} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-admin-ink-secondary tabular-nums">
                        <p>
                          <strong className="text-admin-ink">
                            {u.completed_lessons_count || 0}
                          </strong>{" "}
                          bài hoàn thành
                        </p>
                        <p className="mt-0.5 text-admin-ink-muted">
                          {u.quiz_attempts_count || 0} lượt quiz
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-admin-ink-muted tabular-nums">
                        {formatDateTimeVi(u.lastlogin)}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          <AdminButton
                            variant="secondary"
                            size="sm"
                            onClick={() => openDossier(u.id)}
                          >
                            Hồ sơ
                          </AdminButton>
                          {!isAdmin && (
                            <AdminButton
                              variant={
                                isActive ? "danger-outline" : "secondary"
                              }
                              size="sm"
                              onClick={() => {
                                setStatusError("");
                                setStatusTarget(u);
                              }}
                            >
                              {isActive ? (
                                <>
                                  <LockIcon className="h-3.5 w-3.5" />
                                  <span>Khóa</span>
                                </>
                              ) : (
                                <>
                                  <UnlockIcon className="h-3.5 w-3.5" />
                                  <span>Mở khóa</span>
                                </>
                              )}
                            </AdminButton>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
            {users.map((u) => {
              const isAdmin = u.role === "admin";
              const isActive = u.status === "active";
              return (
                <article
                  key={u.id}
                  className="rounded-xl border border-admin-border bg-admin-surface p-4"
                >
                  <div className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                        isAdmin
                          ? "bg-admin-primary text-white"
                          : "bg-admin-primary-tint text-admin-primary-deep"
                      }`}
                    >
                      {getInitials(u.fullname, u.username)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold text-admin-ink">
                        {u.fullname || u.username}
                      </p>
                      <p className="break-all text-xs text-admin-ink-muted">
                        @{u.username} • {u.email}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <StatusBadge status={isAdmin ? "admin" : "student"} />
                    <StatusBadge status={isActive ? "active" : "inactive"} />
                  </div>

                  <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-admin-border pt-3 text-xs tabular-nums">
                    <div>
                      <dt className="text-admin-ink-muted">Học tập</dt>
                      <dd className="font-semibold text-admin-ink">
                        {u.completed_lessons_count || 0} bài •{" "}
                        {u.quiz_attempts_count || 0} quiz
                      </dd>
                    </div>
                    <div>
                      <dt className="text-admin-ink-muted">Đăng nhập gần nhất</dt>
                      <dd className="text-admin-ink-secondary">
                        {formatDateTimeVi(u.lastlogin)}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <AdminButton
                      variant="secondary"
                      className="flex-1"
                      onClick={() => openDossier(u.id)}
                    >
                      Xem hồ sơ học tập
                    </AdminButton>
                    {!isAdmin && (
                      <AdminButton
                        variant={isActive ? "danger-outline" : "primary"}
                        onClick={() => {
                          setStatusError("");
                          setStatusTarget(u);
                        }}
                      >
                        {isActive ? "Khóa" : "Mở khóa"}
                      </AdminButton>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          <AdminPagination
            pagination={pagination}
            isLoading={isLoading}
            onPageChange={setPage}
          />
        </>
      )}

      <AdminModal
        open={createOpen}
        onClose={isCreating ? () => {} : () => setCreateOpen(false)}
        title="Tạo tài khoản Quản trị viên"
        description="Tài khoản mới được cấp quyền quản trị và kích hoạt ngay sau khi tạo."
        footer={
          <>
            <AdminButton
              variant="secondary"
              disabled={isCreating}
              onClick={() => setCreateOpen(false)}
            >
              Hủy
            </AdminButton>
            <AdminButton
              type="submit"
              form="create-admin-form"
              variant="primary"
              disabled={isCreating}
            >
              {isCreating ? "Đang tạo..." : "Tạo tài khoản"}
            </AdminButton>
          </>
        }
      >
        <form
          id="create-admin-form"
          onSubmit={handleCreateAdmin}
          className="space-y-4"
        >
          {createError && (
            <div
              role="alert"
              className="rounded-lg border border-red-300 bg-admin-danger-bg px-3.5 py-2.5 text-sm text-admin-danger-text"
            >
              {createError}
            </div>
          )}

          <div>
            <label htmlFor="new-admin-fullname" className={ADMIN_LABEL_CLASS}>
              Họ và tên <span className="text-admin-danger-text">*</span>
            </label>
            <input
              id="new-admin-fullname"
              type="text"
              required
              autoComplete="name"
              value={adminFullname}
              onChange={(e) => setAdminFullname(e.target.value)}
              placeholder="Nhập họ và tên"
              aria-invalid={Boolean(createFieldErrors.fullname)}
              className={ADMIN_INPUT_CLASS}
            />
            {createFieldErrors.fullname?.[0] && (
              <p role="alert" className="mt-1 text-xs text-admin-danger-text">
                {createFieldErrors.fullname[0]}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="new-admin-username" className={ADMIN_LABEL_CLASS}>
              Tên đăng nhập <span className="text-admin-danger-text">*</span>
            </label>
            <input
              id="new-admin-username"
              type="text"
              required
              autoComplete="username"
              value={adminUsername}
              onChange={(e) => setAdminUsername(e.target.value)}
              placeholder="Chỉ gồm chữ không dấu, số và _"
              aria-invalid={Boolean(createFieldErrors.username)}
              className={ADMIN_INPUT_CLASS}
            />
            {createFieldErrors.username?.[0] && (
              <p role="alert" className="mt-1 text-xs text-admin-danger-text">
                {createFieldErrors.username[0]}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="new-admin-email" className={ADMIN_LABEL_CLASS}>
              Email <span className="text-admin-danger-text">*</span>
            </label>
            <input
              id="new-admin-email"
              type="email"
              required
              autoComplete="email"
              value={adminEmail}
              onChange={(e) => setAdminEmail(e.target.value)}
              placeholder="email@example.com"
              aria-invalid={Boolean(createFieldErrors.email)}
              className={ADMIN_INPUT_CLASS}
            />
            {createFieldErrors.email?.[0] && (
              <p role="alert" className="mt-1 text-xs text-admin-danger-text">
                {createFieldErrors.email[0]}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="new-admin-password" className={ADMIN_LABEL_CLASS}>
              Mật khẩu <span className="text-admin-danger-text">*</span>
            </label>
            <div className="relative">
              <input
                id="new-admin-password"
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                autoComplete="new-password"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="Tối thiểu 6 ký tự"
                aria-invalid={Boolean(createFieldErrors.password)}
                className={`${ADMIN_INPUT_CLASS} pr-11`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                className="absolute top-1/2 right-1.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-admin-ink-muted hover:bg-admin-surface-muted hover:text-admin-ink"
              >
                {showPassword ? (
                  <EyeOffIcon className="h-4 w-4" />
                ) : (
                  <EyeIcon className="h-4 w-4" />
                )}
              </button>
            </div>
            {createFieldErrors.password?.[0] && (
              <p role="alert" className="mt-1 text-xs text-admin-danger-text">
                {createFieldErrors.password[0]}
              </p>
            )}
          </div>
        </form>
      </AdminModal>

      <AdminConfirmDialog
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        onConfirm={handleConfirmStatusToggle}
        title={
          statusTarget?.status === "active"
            ? "Xác nhận khóa tài khoản học sinh"
            : "Xác nhận mở khóa tài khoản"
        }
        message={
          statusTarget
            ? statusTarget.status === "active"
              ? `Khóa tài khoản "${statusTarget.fullname}" (@${statusTarget.username})? Hệ thống sẽ thu hồi ngay các phiên đăng nhập hiện tại của học sinh này.`
              : `Mở khóa tài khoản "${statusTarget.fullname}" (@${statusTarget.username}) để học sinh có thể đăng nhập lại?`
            : ""
        }
        confirmLabel={
          statusTarget?.status === "active"
            ? "Khóa tài khoản"
            : "Mở khóa tài khoản"
        }
        tone={statusTarget?.status === "active" ? "danger" : "primary"}
        isSubmitting={isUpdatingStatus}
        errorMessage={statusError}
      />

      <AdminDrawer
        open={Boolean(dossierUserId)}
        onClose={() => setDossierUserId(null)}
        title={
          userDetail
            ? `Hồ sơ: ${userDetail.fullname || userDetail.username}`
            : "Hồ sơ người dùng"
        }
        widthClass="max-w-2xl"
        footer={
          dossierUserId && (
            <Link
              href={`/admin/attempts?user_id=${dossierUserId}`}
              className="inline-flex min-h-[44px] items-center rounded-lg border border-admin-border-control-surface bg-admin-surface px-4 text-sm font-medium text-admin-ink hover:bg-admin-surface-muted sm:min-h-[38px]"
            >
              Mở toàn bộ bài làm trong trang Lịch sử
            </Link>
          )
        }
      >
        {dossierLoading && (
          <div role="status" aria-live="polite" className="space-y-3">
            <p className="text-sm text-admin-ink-muted">
              Đang tải hồ sơ học tập...
            </p>
            <div className="h-28 animate-pulse rounded-xl bg-admin-surface-muted" />
            <div className="h-44 animate-pulse rounded-xl bg-admin-surface-muted" />
          </div>
        )}

        {!dossierLoading && dossierError && (
          <AdminErrorState
            title="Không tải được hồ sơ người dùng"
            message={dossierError}
            onRetry={() => dossierUserId && openDossier(dossierUserId)}
          />
        )}

        {!dossierLoading && !dossierError && userDetail && (
          <div className="space-y-5">
            <section className="rounded-xl border border-admin-border bg-admin-canvas p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-admin-primary text-sm font-bold text-white"
                  >
                    {getInitials(userDetail.fullname, userDetail.username)}
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-bold text-admin-ink">
                      {userDetail.fullname}
                    </h3>
                    <p className="break-all text-xs text-admin-ink-muted">
                      @{userDetail.username} • {userDetail.email}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <StatusBadge
                    status={userDetail.role === "admin" ? "admin" : "student"}
                  />
                  <StatusBadge
                    status={
                      userDetail.status === "active" ? "active" : "inactive"
                    }
                  />
                </div>
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-admin-border pt-3 text-xs tabular-nums sm:grid-cols-4">
                <div>
                  <dt className="text-admin-ink-muted">Bài hoàn thành</dt>
                  <dd className="mt-0.5 text-lg font-bold text-admin-primary-hover">
                    {userDetail.learning_summary?.completed_lessons_count ?? 0}
                  </dd>
                </div>
                <div>
                  <dt className="text-admin-ink-muted">Bài đang học</dt>
                  <dd className="mt-0.5 text-lg font-bold text-admin-ink">
                    {userDetail.learning_summary?.in_progress_lessons_count ?? 0}
                  </dd>
                </div>
                <div>
                  <dt className="text-admin-ink-muted">Lượt làm quiz</dt>
                  <dd className="mt-0.5 text-lg font-bold text-admin-ink">
                    {userDetail.learning_summary?.quiz_attempts_count ?? 0}
                  </dd>
                </div>
                <div>
                  <dt className="text-admin-ink-muted">Điểm TB Quiz</dt>
                  <dd className="mt-0.5 text-lg font-bold text-admin-ink">
                    {formatScore(
                      userDetail.learning_summary?.average_quiz_score,
                    )}
                  </dd>
                </div>
              </dl>
            </section>

            <div
              role="tablist"
              aria-label="Chi tiết quá trình học tập"
              className="inline-flex rounded-lg border border-admin-border bg-admin-canvas p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={dossierTab === "progress"}
                onClick={() => setDossierTab("progress")}
                className={`min-h-[38px] rounded-md px-3.5 text-sm font-semibold sm:min-h-[34px] ${
                  dossierTab === "progress"
                    ? "bg-admin-primary text-white"
                    : "text-admin-ink-secondary hover:bg-admin-surface"
                }`}
              >
                Tiến độ bài học ({userProgress.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={dossierTab === "attempts"}
                onClick={() => setDossierTab("attempts")}
                className={`min-h-[38px] rounded-md px-3.5 text-sm font-semibold sm:min-h-[34px] ${
                  dossierTab === "attempts"
                    ? "bg-admin-primary text-white"
                    : "text-admin-ink-secondary hover:bg-admin-surface"
                }`}
              >
                Lịch sử Quiz ({userAttemptsMeta?.total_attempts ?? userAttempts.length})
              </button>
            </div>

            {dossierTab === "progress" && (
              <div role="tabpanel" className="space-y-4">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="dossier-progress-grade"
                      className="mb-1 block text-xs font-semibold text-admin-ink-muted"
                    >
                      Lọc theo khối lớp
                    </label>
                    <select
                      id="dossier-progress-grade"
                      value={progressGradeFilter}
                      onChange={(e) =>
                        refreshProgressOnly(
                          e.target.value,
                          progressCompletedFilter,
                        )
                      }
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
                      htmlFor="dossier-progress-status"
                      className="mb-1 block text-xs font-semibold text-admin-ink-muted"
                    >
                      Trạng thái hoàn thành
                    </label>
                    <select
                      id="dossier-progress-status"
                      value={progressCompletedFilter}
                      onChange={(e) =>
                        refreshProgressOnly(progressGradeFilter, e.target.value)
                      }
                      className={ADMIN_INPUT_CLASS}
                    >
                      <option value="">Tất cả</option>
                      <option value="true">Đã hoàn thành 100%</option>
                      <option value="false">Đang học dở</option>
                    </select>
                  </div>
                </div>

                {userProgress.length === 0 ? (
                  <p className="rounded-lg border border-admin-border bg-admin-canvas px-4 py-6 text-center text-sm text-admin-ink-muted">
                    Chưa có ghi nhận tiến độ bài học nào cho bộ lọc hiện tại.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {userProgress.map((item) => (
                      <li
                        key={`${item.lesson_id}-${item.id}`}
                        className="rounded-lg border border-admin-border bg-admin-surface p-3.5"
                      >
                        <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
                          <p className="font-semibold text-admin-ink">
                            {item.lesson?.title || `Bài học #${item.lesson_id}`}
                          </p>
                          {item.completed_at && (
                            <span className="text-xs text-admin-ink-muted tabular-nums">
                              Xong lúc {formatDateTimeVi(item.completed_at)}
                            </span>
                          )}
                        </div>
                        <ThreeStageProgress
                          theoryRead={item.theory_read}
                          simulationCompleted={item.simulation_completed}
                          quizCompleted={item.quiz_completed}
                          progressPercent={item.progress_percent}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {dossierTab === "attempts" && (
              <div role="tabpanel" className="space-y-3">
                {userAttempts.length === 0 ? (
                  <p className="rounded-lg border border-admin-border bg-admin-canvas px-4 py-6 text-center text-sm text-admin-ink-muted">
                    Người dùng này chưa thực hiện lượt làm quiz nào.
                  </p>
                ) : (
                  <>
                    {userAttempts.map((attempt) => {
                      const isExpanded = expandedAttemptId === attempt.id;
                      return (
                        <article
                          key={attempt.id}
                          className="rounded-lg border border-admin-border bg-admin-surface p-3.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-semibold text-admin-ink">
                                {attempt.lesson?.title ||
                                  `Bài học #${attempt.lesson_id}`}
                              </p>
                              <p className="mt-0.5 text-xs text-admin-ink-muted tabular-nums">
                                Điểm: <strong>{formatScore(attempt.score)}</strong>{" "}
                                ({attempt.correct_count}/
                                {attempt.total_questions} câu đúng) •{" "}
                                {formatDateTimeVi(attempt.created_at)}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <StatusBadge
                                status={attempt.passed ? "passed" : "failed"}
                              />
                              <AdminButton
                                variant="secondary"
                                size="sm"
                                aria-expanded={isExpanded}
                                onClick={() => toggleAttemptDetail(attempt.id)}
                              >
                                {isExpanded ? "Thu gọn" : "Chi tiết"}
                              </AdminButton>
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="mt-3 border-t border-admin-border pt-3">
                              {expandedAttemptLoading ? (
                                <p className="text-xs text-admin-ink-muted">
                                  Đang tải chi tiết câu trả lời...
                                </p>
                              ) : expandedAttemptDetail?.answers_detail ? (
                                <ul className="space-y-2 text-xs">
                                  {expandedAttemptDetail.answers_detail.map(
                                    (ans, idx) => (
                                      <li
                                        key={`${ans.question_id}-${idx}`}
                                        className="rounded bg-admin-canvas p-2.5"
                                      >
                                        <p className="font-semibold text-admin-ink">
                                          Câu {formatIndex(idx + 1)}:{" "}
                                          {ans.question_content}
                                        </p>
                                        <p className="mt-1 text-admin-ink-secondary">
                                          Chọn:{" "}
                                          <strong
                                            className={
                                              ans.is_correct
                                                ? "text-admin-primary-deep"
                                                : "text-admin-danger-text"
                                            }
                                          >
                                            {ans.selected_option_text ||
                                              "Chưa chọn"}
                                          </strong>
                                          {!ans.is_correct &&
                                            ` | Đáp án đúng: ${ans.correct_option_text}`}
                                        </p>
                                      </li>
                                    ),
                                  )}
                                </ul>
                              ) : (
                                <p className="text-xs text-admin-danger-text">
                                  Không tải được chi tiết câu trả lời.
                                </p>
                              )}
                            </div>
                          )}
                        </article>
                      );
                    })}

                    <AdminPagination
                      pagination={userAttemptsMeta?.pagination}
                      onPageChange={handleUserAttemptsPage}
                    />
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </AdminDrawer>
    </div>
  );
}
