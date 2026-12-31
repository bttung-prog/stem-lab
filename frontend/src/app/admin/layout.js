import AdminGuard from "@/components/admin/AdminGuard";
import AdminShell from "@/components/admin/AdminShell";

export const metadata = {
  title: "Quản trị hệ thống | STEM Lab",
  description: "Không gian quản lý khối lớp, chủ đề, bài học, quiz và người dùng của STEM Lab.",
};

export default function AdminLayout({ children }) {
  return (
    <AdminGuard>
      <AdminShell>{children}</AdminShell>
    </AdminGuard>
  );
}
