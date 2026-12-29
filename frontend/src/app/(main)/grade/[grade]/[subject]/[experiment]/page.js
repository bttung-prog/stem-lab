import LessonDetailView from "@/components/grade/LessonDetailView";

export async function generateMetadata({ params }) {
  const { grade } = await params;
  return {
    title: `Bài học Lớp ${grade} | STEM Lab`,
    description: `Lý thuyết trọng tâm, thí nghiệm mô phỏng tương tác và câu hỏi củng cố Lớp ${grade} trên STEM Lab.`,
  };
}

export default async function ExperimentLessonPage({ params }) {
  const { grade, subject: subjectSlug, experiment: experimentSlug } = await params;

  return (
    <LessonDetailView
      key={`${grade}/${subjectSlug}/${experimentSlug}`}
      grade={grade}
      subjectSlug={subjectSlug}
      experimentSlug={experimentSlug}
    />
  );
}
