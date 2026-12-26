"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import AuthCard from "@/components/auth/AuthCard";
import {
  AuthInput,
  AuthSubmitButton,
  PasswordInput,
} from "@/components/auth/AuthFields";
import {
  OTP_LENGTH,
  validateConfirmPassword,
  validateEmail,
  validateOtp,
  validatePassword,
  validateUsername,
} from "@/components/auth/authValidation";
import { getApiErrorMessage } from "@/lib/axios";
import {
  requestForgotPasswordOtp,
  resetForgotPassword,
  verifyForgotPasswordOtp,
} from "@/services/authService";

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

    const validationError =
      validateUsername(username) || validateEmail(email);

    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    const trimmedUsername = username.trim();
    const normalizedEmail = email.trim().toLowerCase();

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

    const validationError = validateOtp(otp);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    const trimmedOtp = otp.trim();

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

    const validationError =
      validatePassword(newPassword, "mật khẩu mới") ||
      validateConfirmPassword(newPassword, confirmPassword);

    if (validationError) {
      setErrorMessage(validationError);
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
  const resetDisabled = isSubmitting || isCompleted;

  return (
    <AuthCard
      title={title}
      subtitle={subtitle}
      errorMessage={errorMessage}
      statusMessage={statusMessage}
    >
      {/* Bước 1: Nhập tài khoản và email */}
      {step === "request" && (
        <form
          onSubmit={handleRequestOtp}
          noValidate
          className="mt-6 space-y-4"
        >
          <AuthInput
            id="forgot-username"
            name="username"
            type="text"
            label="Tài khoản"
            autoComplete="username"
            disabled={isSubmitting}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Nhập tên tài khoản"
          />

          <AuthInput
            id="forgot-email"
            name="email"
            type="email"
            label="Email"
            autoComplete="email"
            disabled={isSubmitting}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Nhập email đã đăng ký"
          />

          <AuthSubmitButton disabled={isSubmitting}>
            {isSubmitting ? "Đang gửi mã..." : "Gửi mã OTP"}
          </AuthSubmitButton>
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

          <AuthInput
            id="forgot-otp"
            name="otp"
            type="text"
            label="Mã OTP"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={OTP_LENGTH}
            disabled={isSubmitting}
            value={otp}
            onChange={(e) =>
              setOtp(e.target.value.replace(/\D/g, "").slice(0, OTP_LENGTH))
            }
            placeholder="Nhập 8 chữ số OTP"
            inputClassName="px-3.5 py-2.5 text-center text-base font-semibold tracking-[0.25em] placeholder:font-normal placeholder:tracking-normal"
          >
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
          </AuthInput>

          <AuthSubmitButton disabled={isSubmitting}>
            {isSubmitting ? "Đang xác thực..." : "Xác nhận OTP"}
          </AuthSubmitButton>
        </form>
      )}

      {/* Bước 3: Nhập mật khẩu mới và xác nhận */}
      {step === "reset" && (
        <form
          onSubmit={handleResetPassword}
          noValidate
          className="mt-6 space-y-4"
        >
          <PasswordInput
            id="forgot-new-password"
            name="newPassword"
            label="Mật khẩu mới"
            toggleLabel="mật khẩu mới"
            autoComplete="new-password"
            disabled={resetDisabled}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Nhập mật khẩu mới (tối thiểu 6 ký tự)"
          />

          <PasswordInput
            id="forgot-confirm-password"
            name="confirmPassword"
            label="Xác nhận mật khẩu"
            toggleLabel="mật khẩu xác nhận"
            autoComplete="new-password"
            disabled={resetDisabled}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Nhập lại mật khẩu mới"
          />

          <AuthSubmitButton disabled={resetDisabled}>
            {isSubmitting
              ? "Đang cập nhật..."
              : isCompleted
                ? "Đang chuyển hướng..."
                : "Đặt lại mật khẩu"}
          </AuthSubmitButton>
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
    </AuthCard>
  );
}
