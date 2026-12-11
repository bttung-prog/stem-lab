import { notFound } from "next/navigation";
import { GRADES } from "@/constants/grades";

export const dynamicParams = false;

export function generateStaticParams() {
  return GRADES.map((grade) => ({ grade }));
}

export async function generateMetadata({ params }) {
  const { grade } = await params;
  return { title: `Lớp ${grade} | STEM Lab` };
}

export default async function GradePage({ params }) {
  const { grade } = await params;
  if (!GRADES.includes(grade)) notFound();

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-text-primary">Lớp {grade}</h1>
      <p className="mt-2 text-sm text-text-muted">
        Nội dung STEM dành cho lớp {grade} đang được xây dựng.
      </p>
    </main>
  );
}
