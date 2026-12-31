import { Suspense } from "react";
import { AdminTableSkeleton } from "@/components/admin/AdminPrimitives";
import AttemptsView from "@/components/admin/AttemptsView";

export const metadata = {
  title: "Lịch sử làm bài Quiz | Quản trị STEM Lab",
};

export default function AdminAttemptsPage() {
  return (
    <Suspense
      fallback={
        <AdminTableSkeleton
          rows={6}
          columns={5}
          label="Đang tải lịch sử làm bài..."
        />
      }
    >
      <AttemptsView />
    </Suspense>
  );
}
