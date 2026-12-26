import GuestOnlyGuard from "@/components/auth/GuestOnlyGuard";

export default function AuthLayout({ children }) {
  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#f8fafc] px-4 py-10 sm:px-6">
      {/* Nền ánh xanh lá nhẹ đồng bộ STEM Lab */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-0 overflow-hidden"
      >
        <div className="absolute -top-28 -right-24 h-96 w-96 rounded-full bg-emerald-200/45 blur-3xl sm:h-[30rem] sm:w-[30rem]" />
        <div className="absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-green-200/45 blur-3xl sm:h-[28rem] sm:w-[28rem]" />
      </div>

      <main className="relative z-10 w-full max-w-[440px]">
        <GuestOnlyGuard>{children}</GuestOnlyGuard>
      </main>
    </div>
  );
}
