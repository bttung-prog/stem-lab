import SubjectDetailView from "@/components/grade/SubjectDetailView";

export async function generateMetadata({ params }) {
  const { grade } = await params;
  return {
    title: `Môn học Lớp ${grade} | STEM Lab`,
    description: `Danh sách bài học và thí nghiệm mô phỏng STEM dành cho học sinh Lớp ${grade}.`,
  };
}

export default async function GradeSubjectPage({ params }) {
  const { grade, subject: subjectSlug } = await params;

  return (
    <SubjectDetailView
      key={`${grade}/${subjectSlug}`}
      grade={grade}
      subjectSlug={subjectSlug}
    />
  );
}
