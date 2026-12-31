import { Suspense } from "react";
import { AdminTableSkeleton } from "@/components/admin/AdminPrimitives";
import LessonsView from "@/components/admin/LessonsView";

export const metadata = {
  title: "Quản lý Bài học | Quản trị STEM Lab",
};

export default function AdminLessonsPage() {
  return (
    <Suspense
      fallback={
        <AdminTableSkeleton rows={6} columns={5} label="Đang tải bài học..." />
      }
    >
      <LessonsView />
    </Suspense>
  );
}
