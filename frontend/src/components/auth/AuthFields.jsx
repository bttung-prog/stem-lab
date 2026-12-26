"use client";

import { useState } from "react";
import { EyeIcon, EyeOffIcon } from "@/components/icons/UiIcons";

const BASE_INPUT_CLASS =
  "w-full rounded-lg border border-slate-300 bg-surface text-text-primary placeholder:text-slate-400 outline-none transition-all focus:border-primary focus:ring-4 focus:ring-primary/15 disabled:cursor-not-allowed disabled:bg-slate-50";

function FieldLabel({ htmlFor, label, required }) {
  return (
    <label
      htmlFor={htmlFor}
      className="block text-sm font-semibold text-text-primary"
    >
      {label}
      {required && (
        <>
          {" "}
          <span className="text-text-primary" aria-hidden="true">
            *
          </span>
        </>
      )}
    </label>
  );
}

export function AuthInput({
  id,
  label,
  required = true,
  inputClassName = "px-3.5 py-2.5 text-sm",
  children,
  ...inputProps
}) {
  return (
    <div>
      <FieldLabel htmlFor={id} label={label} required={required} />
      <input
        id={id}
        required={required}
        {...inputProps}
        className={`mt-1.5 ${BASE_INPUT_CLASS} ${inputClassName}`}
      />
      {children}
    </div>
  );
}

export function PasswordInput({
  id,
  label,
  required = true,
  toggleLabel = "mật khẩu",
  children,
  ...inputProps
}) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div>
      <FieldLabel htmlFor={id} label={label} required={required} />
      <div className="relative mt-1.5">
        <input
          id={id}
          required={required}
          {...inputProps}
          type={showPassword ? "text" : "password"}
          className={`${BASE_INPUT_CLASS} py-2.5 pr-11 pl-3.5 text-sm`}
        />
        <button
          type="button"
          onClick={() => setShowPassword((prev) => !prev)}
          aria-label={
            showPassword ? `Ẩn ${toggleLabel}` : `Hiện ${toggleLabel}`
          }
          className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-slate-400 transition-colors hover:text-text-secondary"
        >
          {showPassword ? (
            <EyeIcon className="h-5 w-5" strokeWidth={1.8} />
          ) : (
            <EyeOffIcon className="h-5 w-5" strokeWidth={1.8} />
          )}
        </button>
      </div>
      {children}
    </div>
  );
}

export function AuthSubmitButton({ disabled, children }) {
  return (
    <div className="pt-1">
      <button
        type="submit"
        disabled={disabled}
        className="w-full cursor-pointer rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-primary-hover focus:ring-4 focus:ring-primary/25 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
      >
        {children}
      </button>
    </div>
  );
}
