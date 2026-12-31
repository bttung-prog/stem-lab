import { Suspense } from "react";
import { AdminTableSkeleton } from "@/components/admin/AdminPrimitives";
import TopicsView from "@/components/admin/TopicsView";

export const metadata = {
  title: "Quản lý Chủ đề | Quản trị STEM Lab",
};

export default function AdminTopicsPage() {
  return (
    <Suspense
      fallback={
        <AdminTableSkeleton rows={5} columns={5} label="Đang tải chủ đề..." />
      }
    >
      <TopicsView />
    </Suspense>
  );
}
