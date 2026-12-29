import Link from "next/link";
import { notFound } from "next/navigation";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { ClassDetailClient } from "@/components/teacher/ClassDetailClient";
import { AppError } from "@/lib/errors";
import { requirePageRole } from "@/lib/services/auth";
import { getClassReport } from "@/lib/services/teacher";

export default async function TeacherClassPage(props: {
  params: Promise<{ classId: string }>;
}) {
  const teacher = await requirePageRole("teacher");
  const { classId } = await props.params;
  let data: Awaited<ReturnType<typeof getClassReport>>;
  try {
    data = await getClassReport(teacher, classId);
  } catch (error) {
    if (error instanceof AppError && error.status === 404) {
      notFound();
    }
    throw error;
  }
  const { classInfo, students } = data;

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl px-4 py-5 sm:py-8">
      <header className="no-print mb-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/teacher"
              className="text-sm font-bold text-sky-700 hover:underline"
            >
              ← Danh sách lớp
            </Link>
            <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
              Lớp {classInfo.name}
            </h1>
            <p className="text-sm text-slate-600">
              Khối {classInfo.grade} · Năm học {classInfo.schoolYear} · Mã lớp{" "}
              <span className="font-mono font-bold text-slate-900">
                {classInfo.classCode}
              </span>
            </p>
          </div>
          <LogoutButton />
        </div>

        <nav className="mt-4 flex flex-wrap gap-2">
          <Link
            href={`/teacher/classes/${classInfo.id}/import`}
            className="inline-flex min-h-[48px] items-center rounded-xl border border-slate-300 px-4 text-sm font-bold text-slate-800 hover:bg-slate-50"
          >
            📥 Nhập từ Excel
          </Link>
          <Link
            href={`/teacher/classes/${classInfo.id}/rewards`}
            className="inline-flex min-h-[48px] items-center rounded-xl border border-amber-300 bg-amber-50 px-4 text-sm font-bold text-amber-950 hover:bg-amber-100"
          >
            🎁 Quà & Duyệt đổi quà
          </Link>
        </nav>
      </header>

      <ClassDetailClient
        classId={classInfo.id}
        classCode={classInfo.classCode}
        className={classInfo.name}
        students={students}
      />
    </main>
  );
}
