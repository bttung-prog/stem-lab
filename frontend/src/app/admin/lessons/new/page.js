import LessonEditorView from "@/components/admin/LessonEditorView";

export const metadata = {
  title: "Tạo bài học mới | Quản trị STEM Lab",
};

export default function AdminNewLessonPage() {
  return <LessonEditorView lessonId={null} />;
}
