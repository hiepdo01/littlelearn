import { LogoutButton } from "@/components/auth/LogoutButton";
import { requirePageRole } from "@/lib/services/auth";

export default async function TeacherHomePage() {
  const teacher = await requirePageRole("teacher");

  return (
    <main className="mx-auto min-h-screen w-full max-w-4xl px-4 py-6 sm:py-10">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <p className="text-sm font-semibold text-sky-700">Giáo viên</p>
          <h1 className="mt-0.5 text-2xl font-extrabold text-slate-900">
            Xin chào, {teacher.fullName}
          </h1>
          <p className="mt-0.5 text-sm text-slate-600">{teacher.email}</p>
        </div>
        <LogoutButton />
      </header>

      <section className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white p-6 text-center">
        <p className="text-base font-semibold text-slate-900">
          Đăng nhập giáo viên thành công!
        </p>
        <p className="mt-2 text-sm text-slate-600">
          Quản lý lớp, nhập Excel, báo cáo và duyệt quà sẽ được bổ sung ở T10,
          T11, T12, T14.
        </p>
      </section>
    </main>
  );
}
