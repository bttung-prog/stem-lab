import LessonEditorView from "@/components/admin/LessonEditorView";

export async function generateMetadata({ params }) {
  const { id } = await params;
  return {
    title: `Biên tập bài học #${id} | Quản trị STEM Lab`,
  };
}

export default async function AdminEditLessonPage({ params }) {
  const { id } = await params;
  return <LessonEditorView lessonId={id} />;
}
