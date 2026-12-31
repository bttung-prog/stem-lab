"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import AuthCard, { AuthDivider } from "@/components/auth/AuthCard";
import {
  AuthInput,
  AuthSubmitButton,
  PasswordInput,
} from "@/components/auth/AuthFields";
import GoogleAuthButton from "@/components/auth/GoogleAuthButton";
import { useAuth } from "@/contexts/AuthContext";
import { getApiErrorMessage } from "@/lib/axios";

function resolvePostLoginDestination(user) {
  if (typeof window !== "undefined") {
    const nextParam = new URLSearchParams(window.location.search).get("next");
    if (nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")) {
      return nextParam;
    }
  }
  return user?.role === "admin" ? "/admin" : "/";
}

export default function LoginForm() {
  const router = useRouter();
  const { login } = useAuth();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    if (isSubmitting) return;

    setErrorMessage("");
    setStatusMessage("");

    const trimmedUsername = username.trim();

    if (!trimmedUsername) {
      setErrorMessage("Vui lòng nhập tên tài khoản.");
      return;
    }

    if (!password) {
      setErrorMessage("Vui lòng nhập mật khẩu.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await login({
        username: trimmedUsername,
        password,
      });
      setStatusMessage(
        result?.message || "Đăng nhập thành công! Đang chuyển hướng...",
      );
      router.replace(resolvePostLoginDestination(result?.data?.user));
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, "Đăng nhập thất bại. Vui lòng thử lại."),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthCard
      title="Đăng nhập vào STEM Lab"
      subtitle="Chào mừng bạn quay trở lại"
      errorMessage={errorMessage}
      statusMessage={statusMessage}
    >
      {/* Form đăng nhập */}
      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <AuthInput
          id="login-identifier"
          name="identifier"
          type="text"
          label="Tên đăng nhập hoặc email"
          autoComplete="username"
          disabled={isSubmitting}
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="Nhập tên tài khoản"
        />

        <PasswordInput
          id="login-password"
          name="password"
          label="Mật khẩu"
          autoComplete="current-password"
          disabled={isSubmitting}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Nhập mật khẩu của bạn"
        >
          <div className="mt-2 flex justify-end">
            <Link
              href="/quen-mat-khau"
              className="text-xs font-medium text-primary transition-colors hover:text-primary-hover hover:underline"
            >
              Quên mật khẩu?
            </Link>
          </div>
        </PasswordInput>

        <AuthSubmitButton disabled={isSubmitting}>
          {isSubmitting ? "Đang xử lý..." : "Đăng nhập"}
        </AuthSubmitButton>
      </form>

      {/* Chưa có tài khoản */}
      <p className="mt-5 text-center text-sm text-text-secondary">
        Bạn chưa có tài khoản?{" "}
        <Link
          href="/dang-ky"
          className="font-semibold text-primary transition-colors hover:text-primary-hover hover:underline"
        >
          Đăng ký ngay
        </Link>
      </p>

      <AuthDivider label="hoặc đăng nhập bằng" />

      {/* Đăng nhập Google */}
      <GoogleAuthButton
        mode="signin"
        disabled={isSubmitting}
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
          setErrorMessage(message);
        }}
      />
    </AuthCard>
  );
}
