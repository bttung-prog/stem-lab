import GradeOverviewView from "@/components/grade/GradeOverviewView";

export async function generateMetadata({ params }) {
  const { grade } = await params;
  return {
    title: `Lớp ${grade} | STEM Lab`,
    description: `Danh mục môn học và thí nghiệm mô phỏng STEM trực quan dành cho học sinh Lớp ${grade}.`,
  };
}

export default async function GradePage({ params }) {
  const { grade } = await params;

  return <GradeOverviewView key={grade} grade={grade} />;
}
