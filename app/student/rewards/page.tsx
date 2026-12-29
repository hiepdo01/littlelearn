import Link from "next/link";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { StudentRewardsClient } from "@/components/student/StudentRewardsClient";
import { requirePageRole } from "@/lib/services/auth";
import { getStudentRewardsData } from "@/lib/services/rewards";

export default async function StudentRewardsPage() {
  const student = await requirePageRole("student");
  const { balance, rewards, redemptions } = await getStudentRewardsData(student);

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-5 sm:py-8">
      <header className="mb-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/student"
              className="inline-flex min-h-[48px] items-center text-base font-bold text-sky-700 hover:underline"
            >
              ← Quay lại góc học tập
            </Link>
            <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Cửa hàng quà lớp {student.className}
            </h1>
          </div>
          <LogoutButton />
        </div>
        <div className="mt-4 inline-flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2 text-xl font-extrabold text-amber-950">
          <span>⭐ Điểm hiện có: {balance}</span>
        </div>
      </header>

      <StudentRewardsClient
        balance={balance}
        rewards={rewards}
        redemptions={redemptions}
      />
    </main>
  );
}
