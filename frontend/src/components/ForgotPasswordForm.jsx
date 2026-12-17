"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { getApiErrorMessage } from "@/lib/axios";
import {
  requestForgotPasswordOtp,
  resetForgotPassword,
  verifyForgotPasswordOtp,
} from "@/services/authService";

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
const OTP_LENGTH = 8;
const OTP_REGEX = /^\d{8}$/;
const RESEND_SECONDS = 60;

const STEP_COPY = {
  request: {
    title: "Quên mật khẩu",
    subtitle: "Nhập tài khoản và email đã đăng ký để nhận mã xác thực OTP",
  },
  otp: {
    title: "Xác thực mã OTP",
    subtitle: "Nhập mã 8 chữ số đã được gửi tới email của bạn",
  },
  reset: {
    title: "Đặt lại mật khẩu mới",
    subtitle: "Tạo mật khẩu mới để bảo vệ tài khoản STEM Lab của bạn",
  },
};

export default function ForgotPasswordForm() {
  const router = useRouter();
  const redirectTimerRef = useRef(null);

  const [step, setStep] = useState("request"); // "request" | "otp" | "reset"
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (resendCountdown <= 0) return undefined;
    const timer = setTimeout(() => {
      setResendCountdown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [resendCountdown]);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  async function handleRequestOtp(e) {
    e.preventDefault();
    if (isSubmitting) return;

    setErrorMessage("");
    setStatusMessage("");

    const trimmedUsername = username.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (!trimmedUsername) {
      setErrorMessage("Vui lòng nhập tên tài khoản.");
      return;
    }

    if (!USERNAME_REGEX.test(trimmedUsername)) {
      setErrorMessage(
        "Tên tài khoản dài 3–50 ký tự, chỉ gồm chữ cái không dấu, số và dấu gạch dưới (_).",
      );
      return;
    }

    if (!normalizedEmail) {
      setErrorMessage("Vui lòng nhập email.");
      return;
    }

    if (!EMAIL_REGEX.test(normalizedEmail) || normalizedEmail.length > 255) {
      setErrorMessage("Địa chỉ email không hợp lệ.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await requestForgotPasswordOtp({
        username: trimmedUsername,
        email: normalizedEmail,
      });

      setUsername(trimmedUsername);
      setEmail(normalizedEmail);
      setOtp("");
      setResendCountdown(RESEND_SECONDS);
      setStep("otp");
      setStatusMessage(
        result?.message || `Đã gửi mã OTP 8 chữ số đến ${normalizedEmail}.`,
      );
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, "Không thể gửi mã OTP. Vui lòng thử lại."),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleVerifyOtp(e) {
    e.preventDefault();
    if (isSubmitting) return;

    setErrorMessage("");
    setStatusMessage("");

    const trimmedOtp = otp.trim();

    if (!trimmedOtp) {
      setErrorMessage("Vui lòng nhập mã OTP.");
      return;
    }

    if (!OTP_REGEX.test(trimmedOtp)) {
      setErrorMessage(`Mã OTP phải gồm đúng ${OTP_LENGTH} chữ số.`);
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await verifyForgotPasswordOtp({
        username,
        otp: trimmedOtp,
      });

      setStep("reset");
      setStatusMessage(
        result?.message || "Xác thực OTP thành công. Hãy nhập mật khẩu mới.",
      );
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          "Mã OTP không chính xác hoặc đã hết hạn. Vui lòng kiểm tra lại.",
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResendOtp() {
    if (resendCountdown > 0 || isSubmitting) return;

    setErrorMessage("");
    setStatusMessage("");
    setIsSubmitting(true);
    try {
      const result = await requestForgotPasswordOtp({
        username,
        email,
      });
      setOtp("");
      setResendCountdown(RESEND_SECONDS);
      setStatusMessage(
        result?.message || `Đã gửi lại mã OTP 8 chữ số đến ${email}.`,
      );
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          "Không thể gửi lại mã OTP. Vui lòng thử lại sau.",
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleBackToRequest() {
    setErrorMessage("");
    setStatusMessage("");
    setOtp("");
    setStep("request");
  }

  async function handleResetPassword(e) {
    e.preventDefault();
    if (isSubmitting || isCompleted) return;

    setErrorMessage("");
    setStatusMessage("");

    if (!newPassword) {
      setErrorMessage("Vui lòng nhập mật khẩu mới.");
      return;
    }

    if (newPassword.length < 6 || newPassword.length > 100) {
      setErrorMessage("Mật khẩu mới phải có từ 6 đến 100 ký tự.");
      return;
    }

    if (!confirmPassword) {
      setErrorMessage("Vui lòng nhập lại mật khẩu để xác nhận.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage("Mật khẩu xác nhận không khớp.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await resetForgotPassword({
        username,
        newPassword,
        confirmPassword,
      });

      setIsCompleted(true);
      const baseMessage = result?.message || "Đặt lại mật khẩu thành công";
      setStatusMessage(
        `${baseMessage}. Đang chuyển hướng về trang đăng nhập...`,
      );
      redirectTimerRef.current = setTimeout(() => {
        router.push("/dang-nhap");
      }, 2000);
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          "Không thể đặt lại mật khẩu. Vui lòng thử lại.",
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const { title, subtitle } = STEP_COPY[step];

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
          {title}
        </h1>
        <p className="mt-1.5 text-sm text-text-muted">{subtitle}</p>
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

      {/* Bước 1: Nhập tài khoản và email */}
      {step === "request" && (
        <form
          onSubmit={handleRequestOtp}
          noValidate
          className="mt-6 space-y-4"
        >
          <div>
            <label
              htmlFor="forgot-username"
              className="block text-sm font-semibold text-text-primary"
            >
              Tài khoản{" "}
              <span className="text-text-primary" aria-hidden="true">
                *
              </span>
            </label>
            <input
              id="forgot-username"
              name="username"
              type="text"
              autoComplete="username"
              required
              disabled={isSubmitting}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Nhập tên tài khoản"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-surface px-3.5 py-2.5 text-sm text-text-primary placeholder:text-slate-400 outline-none transition-all focus:border-primary focus:ring-4 focus:ring-primary/15 disabled:cursor-not-allowed disabled:bg-slate-50"
            />
          </div>

          <div>
            <label
              htmlFor="forgot-email"
              className="block text-sm font-semibold text-text-primary"
            >
              Email{" "}
              <span className="text-text-primary" aria-hidden="true">
                *
              </span>
            </label>
            <input
              id="forgot-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              disabled={isSubmitting}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Nhập email đã đăng ký"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-surface px-3.5 py-2.5 text-sm text-text-primary placeholder:text-slate-400 outline-none transition-all focus:border-primary focus:ring-4 focus:ring-primary/15 disabled:cursor-not-allowed disabled:bg-slate-50"
            />
          </div>

          <div className="pt-1">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full cursor-pointer rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-primary-hover focus:ring-4 focus:ring-primary/25 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Đang gửi mã..." : "Gửi mã OTP"}
            </button>
          </div>
        </form>
      )}

      {/* Bước 2: Nhập mã OTP */}
      {step === "otp" && (
        <form onSubmit={handleVerifyOtp} noValidate className="mt-6 space-y-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-xs text-text-secondary">
            Tài khoản:{" "}
            <span className="font-semibold text-text-primary">{username}</span>
            <br />
            Email:{" "}
            <span className="font-semibold text-text-primary">{email}</span>
          </div>

          <div>
            <label
              htmlFor="forgot-otp"
              className="block text-sm font-semibold text-text-primary"
            >
              Mã OTP{" "}
              <span className="text-text-primary" aria-hidden="true">
                *
              </span>
            </label>
            <input
              id="forgot-otp"
              name="otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={OTP_LENGTH}
              required
              disabled={isSubmitting}
              value={otp}
              onChange={(e) =>
                setOtp(e.target.value.replace(/\D/g, "").slice(0, OTP_LENGTH))
              }
              placeholder="Nhập 8 chữ số OTP"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-surface px-3.5 py-2.5 text-center text-base font-semibold tracking-[0.25em] text-text-primary placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 outline-none transition-all focus:border-primary focus:ring-4 focus:ring-primary/15 disabled:cursor-not-allowed disabled:bg-slate-50"
            />

            <div className="mt-2.5 flex items-center justify-between text-xs">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleBackToRequest}
                className="cursor-pointer font-medium text-text-secondary transition-colors hover:text-text-primary hover:underline disabled:cursor-not-allowed disabled:opacity-50"
              >
                ← Sửa thông tin
              </button>

              <button
                type="button"
                onClick={handleResendOtp}
                disabled={resendCountdown > 0 || isSubmitting}
                className="cursor-pointer font-medium text-primary transition-colors hover:text-primary-hover hover:underline disabled:cursor-not-allowed disabled:text-text-muted disabled:no-underline"
              >
                {resendCountdown > 0
                  ? `Gửi lại mã sau ${resendCountdown}s`
                  : "Gửi lại mã OTP"}
              </button>
            </div>
          </div>

          <div className="pt-1">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full cursor-pointer rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-primary-hover focus:ring-4 focus:ring-primary/25 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Đang xác thực..." : "Xác nhận OTP"}
            </button>
          </div>
        </form>
      )}

      {/* Bước 3: Nhập mật khẩu mới và xác nhận */}
      {step === "reset" && (
        <form
          onSubmit={handleResetPassword}
          noValidate
          className="mt-6 space-y-4"
        >
          <div>
            <label
              htmlFor="forgot-new-password"
              className="block text-sm font-semibold text-text-primary"
            >
              Mật khẩu mới{" "}
              <span className="text-text-primary" aria-hidden="true">
                *
              </span>
            </label>
            <div className="relative mt-1.5">
              <input
                id="forgot-new-password"
                name="newPassword"
                type={showNewPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                disabled={isSubmitting || isCompleted}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Nhập mật khẩu mới (tối thiểu 6 ký tự)"
                className="w-full rounded-lg border border-slate-300 bg-surface py-2.5 pr-11 pl-3.5 text-sm text-text-primary placeholder:text-slate-400 outline-none transition-all focus:border-primary focus:ring-4 focus:ring-primary/15 disabled:cursor-not-allowed disabled:bg-slate-50"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((prev) => !prev)}
                aria-label={
                  showNewPassword ? "Ẩn mật khẩu mới" : "Hiện mật khẩu mới"
                }
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-slate-400 transition-colors hover:text-text-secondary"
              >
                <EyeIcon open={showNewPassword} />
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="forgot-confirm-password"
              className="block text-sm font-semibold text-text-primary"
            >
              Xác nhận mật khẩu{" "}
              <span className="text-text-primary" aria-hidden="true">
                *
              </span>
            </label>
            <div className="relative mt-1.5">
              <input
                id="forgot-confirm-password"
                name="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                disabled={isSubmitting || isCompleted}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu mới"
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

          <div className="pt-1">
            <button
              type="submit"
              disabled={isSubmitting || isCompleted}
              className="w-full cursor-pointer rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-primary-hover focus:ring-4 focus:ring-primary/25 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting
                ? "Đang cập nhật..."
                : isCompleted
                  ? "Đang chuyển hướng..."
                  : "Đặt lại mật khẩu"}
            </button>
          </div>
        </form>
      )}

      {/* Quay lại đăng nhập */}
      <p className="mt-5 text-center text-sm text-text-secondary">
        Nhớ mật khẩu?{" "}
        <Link
          href="/dang-nhap"
          className="font-semibold text-primary transition-colors hover:text-primary-hover hover:underline"
        >
          Đăng nhập ngay
        </Link>
      </p>
    </section>
  );
}
