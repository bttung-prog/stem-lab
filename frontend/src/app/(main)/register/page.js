import Link from "next/link";

export const metadata = {
  title: "Đăng ký | STEM Lab",
};

export default function RegisterPage() {
  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-xl border border-border bg-surface p-6 shadow-xs">
        <h1 className="text-xl font-bold text-text-primary">Đăng ký tài khoản</h1>
        <p className="mt-2 text-sm text-text-muted">
          Trang đăng ký đang được xây dựng.
        </p>
        <Link
          href="/"
          className="mt-4 inline-block text-sm font-medium text-primary hover:underline"
        >
          ← Quay lại trang chủ
        </Link>
      </div>
    </main>
  );
}
