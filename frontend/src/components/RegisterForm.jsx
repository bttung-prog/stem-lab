"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

function EyeIcon({ open }) {
  if (open) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5"
        aria-hidden="true"
      >
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.5 0 10 7 10 7a18.29 18.29 0 0 1-2.16 3.19" />
      <path d="M6.61 6.61A13.53 13.53 0 0 0 2 12s3.5 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
      <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
      <path d="m2 2 20 20" />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09a7.12 7.12 0 0 1 0-4.18V7.07H2.18a11 11 0 0 0 0 9.86l3.66-2.84Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53Z"
      />
    </svg>
  );
}

const USERNAME_REGEX = /^[a-zA-Z0-9._]{3,30}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterForm() {
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreePolicy, setAgreePolicy] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    if (isSubmitting) return;

    setErrorMessage("");
    setStatusMessage("");

    const trimmedUsername = username.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (!fullName.trim()) {
      setErrorMessage("Vui lòng nhập họ và tên.");
      return;
    }

    if (!trimmedUsername) {
      setErrorMessage("Vui lòng nhập tên tài khoản.");
      return;
    }

    if (!USERNAME_REGEX.test(trimmedUsername)) {
      setErrorMessage(
        "Tên tài khoản dài 3–30 ký tự, chỉ gồm chữ không dấu, số, dấu chấm (.) hoặc gạch dưới (_).",
      );
      return;
    }

    if (!normalizedEmail) {
      setErrorMessage("Vui lòng nhập email.");
      return;
    }

    if (!EMAIL_REGEX.test(normalizedEmail)) {
      setErrorMessage("Địa chỉ email không hợp lệ.");
      return;
    }

    if (!password) {
      setErrorMessage("Vui lòng nhập mật khẩu.");
      return;
    }

    if (password.length < 6) {
      setErrorMessage("Mật khẩu phải có ít nhất 6 ký tự.");
      return;
    }

    if (!confirmPassword) {
      setErrorMessage("Vui lòng nhập lại mật khẩu để xác nhận.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Mật khẩu xác nhận không khớp.");
      return;
    }

    if (!agreePolicy) {
      setErrorMessage(
        "Vui lòng đồng ý với Chính sách bảo vệ dữ liệu cá nhân để tiếp tục.",
      );
      return;
    }

    setIsSubmitting(true);
    try {
      // TODO: Gọi API đăng ký (POST /api/auth/register) khi kết nối backend
      setStatusMessage(
        "Tính năng đăng ký đang được kết nối với máy chủ. Vui lòng thử lại sau.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleThirdPartyNotice(provider) {
    setErrorMessage("");
    setStatusMessage(`Đăng ký bằng ${provider} sẽ sớm được kích hoạt.`);
  }

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-surface px-6 py-8 shadow-[0_12px_40px_-12px_rgba(15,23,42,0.12)] sm:px-9 sm:py-10">
      {/* Logo + Tiêu đề */}
      <div className="flex flex-col items-center text-center">
        <Link
          href="/"
          aria-label="Về trang chủ STEM Lab"
          className="inline-flex items-center justify-center rounded-xl transition-transform hover:scale-105"
        >
          <Image
            src="/images/header/logo-icon.png"
            alt="STEM Lab"
            width={742}
            height={782}
            preload={true}
            className="h-14 w-auto"
          />
        </Link>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-text-primary">
          Đăng ký tài khoản STEM Lab
        </h1>
        <p className="mt-1.5 text-sm text-text-muted">
          Tạo tài khoản mới để bắt đầu khám phá khoa học
        </p>
      </div>

      {/* Thông báo lỗi / trạng thái */}
      {errorMessage && (
        <div
          role="alert"
          className="mt-5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
        >
          {errorMessage}
        </div>
      )}
      {statusMessage && (
        <div
          role="status"
          className="mt-5 rounded-lg border border-emerald-200 bg-secondary-light px-3.5 py-2.5 text-sm text-primary-dark"
        >
          {statusMessage}
        </div>
      )}

      {/* Form đăng ký */}
      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        {/* Họ và tên */}
        <div>
          <label
            htmlFor="register-fullname"
            className="block text-sm font-semibold text-text-primary"
          >
            Họ và tên{" "}
            <span className="text-text-primary" aria-hidden="true">
              *
            </span>
          </label>
          <input
            id="register-fullname"
            name="fullName"
            type="text"
            autoComplete="name"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Nhập họ và tên của bạn"
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-surface px-3.5 py-2.5 text-sm text-text-primary placeholder:text-slate-400 outline-none transition-all focus:border-primary focus:ring-4 focus:ring-primary/15"
          />
        </div>

        {/* Tài khoản */}
        <div>
          <label
            htmlFor="register-username"
            className="block text-sm font-semibold text-text-primary"
          >
            Tài khoản{" "}
            <span className="text-text-primary" aria-hidden="true">
              *
            </span>
          </label>
          <input
            id="register-username"
            name="username"
            type="text"
            autoComplete="username"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Nhập tên tài khoản"
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-surface px-3.5 py-2.5 text-sm text-text-primary placeholder:text-slate-400 outline-none transition-all focus:border-primary focus:ring-4 focus:ring-primary/15"
          />
        </div>

        {/* Email */}
        <div>
          <label
            htmlFor="register-email"
            className="block text-sm font-semibold text-text-primary"
          >
            Email{" "}
            <span className="text-text-primary" aria-hidden="true">
              *
            </span>
          </label>
          <input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Nhập email của bạn"
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-surface px-3.5 py-2.5 text-sm text-text-primary placeholder:text-slate-400 outline-none transition-all focus:border-primary focus:ring-4 focus:ring-primary/15"
          />
        </div>

        {/* Mật khẩu */}
        <div>
          <label
            htmlFor="register-password"
            className="block text-sm font-semibold text-text-primary"
          >
            Mật khẩu{" "}
            <span className="text-text-primary" aria-hidden="true">
              *
            </span>
          </label>
          <div className="relative mt-1.5">
            <input
              id="register-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Nhập mật khẩu (tối thiểu 6 ký tự)"
              className="w-full rounded-lg border border-slate-300 bg-surface py-2.5 pr-11 pl-3.5 text-sm text-text-primary placeholder:text-slate-400 outline-none transition-all focus:border-primary focus:ring-4 focus:ring-primary/15"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-slate-400 transition-colors hover:text-text-secondary"
            >
              <EyeIcon open={showPassword} />
            </button>
          </div>
        </div>

        {/* Xác nhận mật khẩu */}
        <div>
          <label
            htmlFor="register-confirm-password"
            className="block text-sm font-semibold text-text-primary"
          >
            Xác nhận mật khẩu{" "}
            <span className="text-text-primary" aria-hidden="true">
              *
            </span>
          </label>
          <div className="relative mt-1.5">
            <input
              id="register-confirm-password"
              name="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Nhập lại mật khẩu của bạn"
              className="w-full rounded-lg border border-slate-300 bg-surface py-2.5 pr-11 pl-3.5 text-sm text-text-primary placeholder:text-slate-400 outline-none transition-all focus:border-primary focus:ring-4 focus:ring-primary/15"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={
                showConfirmPassword
                  ? "Ẩn mật khẩu xác nhận"
                  : "Hiện mật khẩu xác nhận"
              }
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-slate-400 transition-colors hover:text-text-secondary"
            >
              <EyeIcon open={showConfirmPassword} />
            </button>
          </div>
        </div>

        {/* Đồng ý chính sách bảo vệ dữ liệu cá nhân */}
        <label className="flex cursor-pointer items-start gap-2.5 pt-0.5 select-none">
          <span className="relative mt-[3px] flex h-4 w-4 shrink-0 items-center justify-center">
            <input
              type="checkbox"
              checked={agreePolicy}
              onChange={(e) => setAgreePolicy(e.target.checked)}
              className="peer h-4 w-4 cursor-pointer appearance-none rounded border border-slate-300 bg-surface transition-colors checked:border-primary checked:bg-primary focus:ring-2 focus:ring-primary/25 focus:outline-none"
            />
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="pointer-events-none absolute h-3 w-3 text-white opacity-0 transition-opacity peer-checked:opacity-100"
              aria-hidden="true"
            >
              <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
            </svg>
          </span>
          <span className="text-[13px] leading-5 text-text-secondary">
            Tôi đã đọc và đồng ý với{" "}
            <Link
              href="/chinh-sach-bao-ve-du-lieu-ca-nhan"
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="font-medium text-primary hover:underline"
            >
              Chính sách bảo vệ dữ liệu cá nhân
            </Link>
          </span>
        </label>

        {/* Nút Đăng ký */}
        <div className="pt-1">
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full cursor-pointer rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-primary-hover focus:ring-4 focus:ring-primary/25 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "Đang xử lý..." : "Đăng ký"}
          </button>
        </div>
      </form>

      {/* Đã có tài khoản */}
      <p className="mt-5 text-center text-sm text-text-secondary">
        Bạn đã có tài khoản?{" "}
        <Link
          href="/dang-nhap"
          className="font-semibold text-primary transition-colors hover:text-primary-hover hover:underline"
        >
          Đăng nhập ngay
        </Link>
      </p>

      {/* Dải phân cách */}
      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-slate-200" />
        <span className="text-xs text-text-muted">hoặc đăng ký bằng</span>
        <div className="h-px flex-1 bg-slate-200" />
      </div>

      {/* Đăng ký Google */}
      <button
        type="button"
        onClick={() => handleThirdPartyNotice("Google")}
        className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-lg border border-slate-300 bg-surface px-4 py-2.5 text-sm font-medium text-text-primary transition-colors hover:bg-slate-50 focus:ring-4 focus:ring-slate-200/70 focus:outline-none"
      >
        <GoogleIcon />
        <span>Đăng ký bằng Google</span>
      </button>
    </section>
  );
}
