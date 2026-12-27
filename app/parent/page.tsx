import { LogoutButton } from "@/components/auth/LogoutButton";
import { requirePageRole } from "@/lib/services/auth";

export default async function ParentHomePage() {
  const parent = await requirePageRole("parent");

  return (
    <main className="mx-auto min-h-screen w-full max-w-4xl px-4 py-6 sm:py-10">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <p className="text-sm font-semibold text-sky-700">Phụ huynh</p>
          <h1 className="mt-0.5 text-2xl font-extrabold text-slate-900">
            Xin chào, {parent.fullName}
          </h1>
          <p className="mt-0.5 text-sm text-slate-600">{parent.email}</p>
        </div>
        <LogoutButton />
      </header>

      <section className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white p-6 text-center">
        <p className="text-base font-semibold text-slate-900">
          Đăng nhập phụ huynh thành công!
        </p>
        <p className="mt-2 text-sm text-slate-600">
          Báo cáo tiến độ và lịch sử điểm của con sẽ được hoàn thiện ở T15.
        </p>
      </section>
    </main>
  );
}
