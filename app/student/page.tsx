import { LogoutButton } from "@/components/auth/LogoutButton";
import { requirePageRole } from "@/lib/services/auth";

export default async function StudentHomePage() {
  const student = await requirePageRole("student");

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-6 sm:py-10">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <p className="text-base font-semibold text-amber-800">
            Lớp {student.className} · Mã {student.classCode}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Xin chào, {student.fullName}!
          </h1>
        </div>
        <LogoutButton />
      </header>

      <section className="mt-6 rounded-3xl border border-dashed border-sky-300 bg-sky-50 p-6 text-center">
        <p className="text-lg font-semibold text-sky-900">
          Đăng nhập học sinh thành công!
        </p>
        <p className="mt-2 text-base text-slate-700">
          Danh sách kỹ năng luyện tập và cửa hàng quà sẽ được hoàn thiện ở các
          bước tiếp theo (T08, T09, T13).
        </p>
      </section>
    </main>
  );
}
