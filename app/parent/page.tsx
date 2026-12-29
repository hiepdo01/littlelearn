import { LogoutButton } from "@/components/auth/LogoutButton";
import { ParentDashboardClient } from "@/components/parent/ParentDashboardClient";
import { requirePageRole } from "@/lib/services/auth";
import { getParentChildrenProgress } from "@/lib/services/parent";

export default async function ParentHomePage() {
  const parent = await requirePageRole("parent");
  const childrenList = await getParentChildrenProgress(parent);

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl px-4 py-5 sm:py-8">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <p className="text-sm font-semibold text-sky-700">Phụ huynh</p>
          <h1 className="mt-0.5 text-2xl font-extrabold text-slate-900">
            Tiến độ học tập · {parent.fullName}
          </h1>
          <p className="text-sm text-slate-600">{parent.email}</p>
        </div>
        <LogoutButton />
      </header>

      <ParentDashboardClient childrenList={childrenList} />
    </main>
  );
}
