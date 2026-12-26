"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import AuthCard, { AuthDivider } from "@/components/auth/AuthCard";
import {
  AuthInput,
  AuthSubmitButton,
  PasswordInput,
} from "@/components/auth/AuthFields";
import {
  validateConfirmPassword,
  validateEmail,
  validateFullName,
  validatePassword,
  validateUsername,
} from "@/components/auth/authValidation";
import GoogleAuthButton from "@/components/auth/GoogleAuthButton";
import { CheckIcon } from "@/components/icons/UiIcons";
import { getApiErrorMessage } from "@/lib/axios";
import { registerAccount } from "@/services/authService";

export default function RegisterForm() {
  const router = useRouter();
  const redirectTimerRef = useRef(null);
  const errorAlertRef = useRef(null);

  const [form, setForm] = useState({
    fullName: "",
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
    agreePolicy: false,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [errorTrigger, setErrorTrigger] = useState(0);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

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

    const validationError =
      validateFullName(form.fullName) ||
      validateUsername(form.username) ||
      validateEmail(form.email) ||
      validatePassword(form.password) ||
      validateConfirmPassword(form.password, form.confirmPassword) ||
      (!form.agreePolicy
        ? "Vui lòng đồng ý với Chính sách bảo vệ dữ liệu cá nhân để tiếp tục."
        : null);

    if (validationError) {
      showError(validationError);
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await registerAccount({
        fullname: form.fullName.trim(),
        username: form.username.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        confirmPassword: form.confirmPassword,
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
    <AuthCard
      title="Đăng ký tài khoản STEM Lab"
      subtitle="Tạo tài khoản mới để bắt đầu khám phá khoa học"
      errorMessage={errorMessage}
      statusMessage={statusMessage}
      errorAlertRef={errorAlertRef}
    >
      {/* Form đăng ký */}
      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <AuthInput
          id="register-fullname"
          name="fullName"
          type="text"
          label="Họ và tên"
          autoComplete="name"
          disabled={formDisabled}
          value={form.fullName}
          onChange={(e) => updateField("fullName", e.target.value)}
          placeholder="Nhập họ và tên của bạn"
        />

        <AuthInput
          id="register-username"
          name="username"
          type="text"
          label="Tài khoản"
          autoComplete="username"
          disabled={formDisabled}
          value={form.username}
          onChange={(e) => updateField("username", e.target.value)}
          placeholder="Nhập tên tài khoản (chữ, số, dấu _)"
        />

        <AuthInput
          id="register-email"
          name="email"
          type="email"
          label="Email"
          autoComplete="email"
          disabled={formDisabled}
          value={form.email}
          onChange={(e) => updateField("email", e.target.value)}
          placeholder="Nhập email của bạn"
        />

        <PasswordInput
          id="register-password"
          name="password"
          label="Mật khẩu"
          autoComplete="new-password"
          disabled={formDisabled}
          value={form.password}
          onChange={(e) => updateField("password", e.target.value)}
          placeholder="Nhập mật khẩu (tối thiểu 6 ký tự)"
        />

        <PasswordInput
          id="register-confirm-password"
          name="confirmPassword"
          label="Xác nhận mật khẩu"
          toggleLabel="mật khẩu xác nhận"
          autoComplete="new-password"
          disabled={formDisabled}
          value={form.confirmPassword}
          onChange={(e) => updateField("confirmPassword", e.target.value)}
          placeholder="Nhập lại mật khẩu của bạn"
        />

        {/* Đồng ý chính sách bảo vệ dữ liệu cá nhân */}
        <label className="flex cursor-pointer items-start gap-2.5 pt-0.5 select-none">
          <span className="relative mt-0.75 flex h-4 w-4 shrink-0 items-center justify-center">
            <input
              type="checkbox"
              disabled={formDisabled}
              checked={form.agreePolicy}
              onChange={(e) => updateField("agreePolicy", e.target.checked)}
              className="peer h-4 w-4 cursor-pointer appearance-none rounded border border-slate-300 bg-surface transition-colors checked:border-primary checked:bg-primary focus:ring-2 focus:ring-primary/25 focus:outline-none disabled:cursor-not-allowed"
            />
            <CheckIcon
              className="pointer-events-none absolute h-3 w-3 text-white opacity-0 transition-opacity peer-checked:opacity-100"
              strokeWidth={3}
            />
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

        <AuthSubmitButton disabled={formDisabled}>
          {isSubmitting
            ? "Đang xử lý..."
            : isCompleted
              ? "Đang chuyển hướng..."
              : "Đăng ký"}
        </AuthSubmitButton>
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

      <AuthDivider label="hoặc đăng ký bằng" />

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
    </AuthCard>
  );
}
