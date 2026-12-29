import Link from "next/link";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { ImportStudentsClient } from "@/components/teacher/ImportStudentsClient";
import { requirePageRole } from "@/lib/services/auth";
import { getClassReport } from "@/lib/services/teacher";

export default async function ImportStudentsPage(props: {
  params: Promise<{ classId: string }>;
}) {
  const teacher = await requirePageRole("teacher");
  const { classId } = await props.params;
  const { classInfo, existingNames } = await getClassReport(teacher, classId);

  return (
    <main className="mx-auto min-h-screen w-full max-w-4xl px-4 py-5 sm:py-8">
      <header className="no-print mb-6 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <Link
            href={`/teacher/classes/${classInfo.id}`}
            className="text-sm font-bold text-sky-700 hover:underline"
          >
            ← Quay lại lớp {classInfo.name}
          </Link>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
            Nhập danh sách học sinh từ Excel
          </h1>
          <p className="text-sm text-slate-600">
            Lớp {classInfo.name} · Mã lớp{" "}
            <span className="font-mono font-bold text-slate-900">
              {classInfo.classCode}
            </span>
          </p>
        </div>
        <LogoutButton />
      </header>

      <ImportStudentsClient
        classId={classInfo.id}
        existingNames={existingNames}
      />
    </main>
  );
}
