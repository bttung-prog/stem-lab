import { Suspense } from "react";
import { AdminTableSkeleton } from "@/components/admin/AdminPrimitives";
import UsersView from "@/components/admin/UsersView";

export const metadata = {
  title: "Quản lý Người dùng | Quản trị STEM Lab",
};

export default function AdminUsersPage() {
  return (
    <Suspense
      fallback={
        <AdminTableSkeleton
          rows={6}
          columns={5}
          label="Đang tải danh sách người dùng..."
        />
      }
    >
      <UsersView />
    </Suspense>
  );
}
