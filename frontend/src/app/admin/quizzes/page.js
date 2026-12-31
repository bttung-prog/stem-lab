import { Suspense } from "react";
import { AdminTableSkeleton } from "@/components/admin/AdminPrimitives";
import QuizzesView from "@/components/admin/QuizzesView";

export const metadata = {
  title: "Ngân hàng câu hỏi Quiz | Quản trị STEM Lab",
};

export default function AdminQuizzesPage() {
  return (
    <Suspense
      fallback={
        <AdminTableSkeleton rows={4} columns={3} label="Đang tải câu hỏi..." />
      }
    >
      <QuizzesView />
    </Suspense>
  );
}
