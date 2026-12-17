"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import GoogleAuthButton from "@/components/GoogleAuthButton";
import { getApiErrorMessage } from "@/lib/axios";
import { registerAccount } from "@/services/authService";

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

const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,50}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterForm() {
  const router = useRouter();
  const redirectTimerRef = useRef(null);
  const errorAlertRef = useRef(null);

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreePolicy, setAgreePolicy] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [errorTrigger, setErrorTrigger] = useState(0);

  function showError(message) {
    setErrorMessage(message);
    setErrorTrigger((count) => count + 1);
  }

  useEffect(() => {
    if (errorMessage && errorAlertRef.current) {
      errorAlertRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [errorMessage, errorTrigger]);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    if (isSubmitting || isCompleted) return;

    setErrorMessage("");
    setStatusMessage("");

    const trimmedFullName = fullName.trim();
    const trimmedUsername = username.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (!trimmedFullName) {
      showError("Vui lòng nhập họ và tên.");
      return;
    }

    if (trimmedFullName.length < 3 || trimmedFullName.length > 100) {
      showError("Họ và tên phải có từ 3 đến 100 ký tự.");
      return;
    }

    if (!trimmedUsername) {
      showError("Vui lòng nhập tên tài khoản.");
      return;
    }

    if (!USERNAME_REGEX.test(trimmedUsername)) {
      showError(
        "Tên tài khoản dài 3–50 ký tự, chỉ gồm chữ cái không dấu, số và dấu gạch dưới (_).",
      );
      return;
    }

    if (!normalizedEmail) {
      showError("Vui lòng nhập email.");
      return;
    }

    if (!EMAIL_REGEX.test(normalizedEmail) || normalizedEmail.length > 255) {
      showError("Địa chỉ email không hợp lệ.");
      return;
    }

    if (!password) {
      showError("Vui lòng nhập mật khẩu.");
      return;
    }

    if (password.length < 6 || password.length > 100) {
      showError("Mật khẩu phải có từ 6 đến 100 ký tự.");
      return;
    }

    if (!confirmPassword) {
      showError("Vui lòng nhập lại mật khẩu để xác nhận.");
      return;
    }

    if (password !== confirmPassword) {
      showError("Mật khẩu xác nhận không khớp.");
      return;
    }

    if (!agreePolicy) {
      showError(
        "Vui lòng đồng ý với Chính sách bảo vệ dữ liệu cá nhân để tiếp tục.",
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await registerAccount({
        fullname: trimmedFullName,
        username: trimmedUsername,
        email: normalizedEmail,
        password,
        confirmPassword,
      });

      setIsCompleted(true);
      const baseMessage = result?.message || "Đăng ký tài khoản thành công";
      setStatusMessage(
        `${baseMessage}. Đang chuyển hướng sang trang đăng nhập...`,
      );
      redirectTimerRef.current = setTimeout(() => {
        router.push("/dang-nhap");
      }, 1500);
    } catch (error) {
      showError(
        getApiErrorMessage(
          error,
          "Đăng ký tài khoản thất bại. Vui lòng kiểm tra lại thông tin.",
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const formDisabled = isSubmitting || isCompleted;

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
          ref={errorAlertRef}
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
            disabled={formDisabled}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Nhập họ và tên của bạn"
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-surface px-3.5 py-2.5 text-sm text-text-primary placeholder:text-slate-400 outline-none transition-all focus:border-primary focus:ring-4 focus:ring-primary/15 disabled:cursor-not-allowed disabled:bg-slate-50"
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
            disabled={formDisabled}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Nhập tên tài khoản (chữ, số, dấu _)"
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-surface px-3.5 py-2.5 text-sm text-text-primary placeholder:text-slate-400 outline-none transition-all focus:border-primary focus:ring-4 focus:ring-primary/15 disabled:cursor-not-allowed disabled:bg-slate-50"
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
            disabled={formDisabled}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Nhập email của bạn"
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-surface px-3.5 py-2.5 text-sm text-text-primary placeholder:text-slate-400 outline-none transition-all focus:border-primary focus:ring-4 focus:ring-primary/15 disabled:cursor-not-allowed disabled:bg-slate-50"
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
              disabled={formDisabled}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Nhập mật khẩu (tối thiểu 6 ký tự)"
              className="w-full rounded-lg border border-slate-300 bg-surface py-2.5 pr-11 pl-3.5 text-sm text-text-primary placeholder:text-slate-400 outline-none transition-all focus:border-primary focus:ring-4 focus:ring-primary/15 disabled:cursor-not-allowed disabled:bg-slate-50"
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
              disabled={formDisabled}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Nhập lại mật khẩu của bạn"
              className="w-full rounded-lg border border-slate-300 bg-surface py-2.5 pr-11 pl-3.5 text-sm text-text-primary placeholder:text-slate-400 outline-none transition-all focus:border-primary focus:ring-4 focus:ring-primary/15 disabled:cursor-not-allowed disabled:bg-slate-50"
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
          <span className="relative mt-0.75 flex h-4 w-4 shrink-0 items-center justify-center">
            <input
              type="checkbox"
              disabled={formDisabled}
              checked={agreePolicy}
              onChange={(e) => setAgreePolicy(e.target.checked)}
              className="peer h-4 w-4 cursor-pointer appearance-none rounded border border-slate-300 bg-surface transition-colors checked:border-primary checked:bg-primary focus:ring-2 focus:ring-primary/25 focus:outline-none disabled:cursor-not-allowed"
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
            disabled={formDisabled}
            className="w-full cursor-pointer rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-primary-hover focus:ring-4 focus:ring-primary/25 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting
              ? "Đang xử lý..."
              : isCompleted
                ? "Đang chuyển hướng..."
                : "Đăng ký"}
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
      <GoogleAuthButton
        mode="signup"
        disabled={formDisabled}
        onStart={() => {
          setErrorMessage("");
          setStatusMessage("");
        }}
        onSuccess={(result) => {
          setStatusMessage(
            result?.message || "Đăng nhập thành công! Đang chuyển hướng...",
          );
        }}
        onError={(message) => {
          setStatusMessage("");
          showError(message);
        }}
      />
    </section>
  );
}
