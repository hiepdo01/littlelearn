import { LogoutButton } from "@/components/auth/LogoutButton";
import { TeacherDashboardClient } from "@/components/teacher/TeacherDashboardClient";
import { requirePageRole } from "@/lib/services/auth";
import { listTeacherClasses } from "@/lib/services/teacher";

export default async function TeacherHomePage() {
  const teacher = await requirePageRole("teacher");
  const classes = await listTeacherClasses(teacher);

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl px-4 py-5 sm:py-8">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <p className="text-sm font-semibold text-sky-700">Khu vực giáo viên</p>
          <h1 className="mt-0.5 text-2xl font-extrabold text-slate-900">
            {teacher.fullName}
          </h1>
          <p className="text-sm text-slate-600">{teacher.email}</p>
        </div>
        <LogoutButton />
      </header>

      <TeacherDashboardClient initialClasses={classes} />
    </main>
  );
}
