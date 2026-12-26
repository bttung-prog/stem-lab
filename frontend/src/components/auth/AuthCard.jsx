import Image from "next/image";
import Link from "next/link";

export function AuthDivider({ label }) {
  return (
    <div className="my-5 flex items-center gap-3">
      <div className="h-px flex-1 bg-slate-200" />
      <span className="text-xs text-text-muted">{label}</span>
      <div className="h-px flex-1 bg-slate-200" />
    </div>
  );
}

export default function AuthCard({
  title,
  subtitle,
  errorMessage,
  statusMessage,
  errorAlertRef,
  children,
}) {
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

      {children}
    </section>
  );
}
