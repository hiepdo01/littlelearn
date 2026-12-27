import Link from "next/link";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { BeeMascot } from "@/components/mascot/BeeMascot";
import { DAILY_PRACTICE_CAP } from "@/lib/contracts";
import { requirePageRole } from "@/lib/services/auth";
import { getStudentHomeData } from "@/lib/services/practice";

const SKILL_ICONS: Record<string, string> = {
  "g3-add": "➕",
  "g3-sub": "➖",
  "g3-mul-table": "✖️",
  "g3-div-table": "➗",
  "g3-mul-1digit": "🧮",
};

export default async function StudentHomePage() {
  const student = await requirePageRole("student");
  const { balance, todayPoints, skills } = await getStudentHomeData(student);
  const progressPct = Math.min(
    100,
    Math.round((todayPoints / DAILY_PRACTICE_CAP) * 100),
  );

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-5 sm:py-8">
      <header className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <BeeMascot size={56} mood="happy" />
            <div>
              <p className="text-base font-semibold text-amber-800">
                Lớp {student.className} · Khối {student.grade}
              </p>
              <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                Chào {student.fullName}!
              </h1>
            </div>
          </div>

          <LogoutButton />
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <p className="text-base font-semibold text-amber-900">
              Điểm hiện có
            </p>
            <p className="mt-1 text-3xl font-extrabold text-amber-950">
              ⭐ {balance} điểm
            </p>
          </div>

          <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-base font-semibold text-sky-900">
                Hôm nay {todayPoints}/{DAILY_PRACTICE_CAP}
              </p>
              {todayPoints >= DAILY_PRACTICE_CAP && (
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-sm font-bold text-emerald-900">
                  ✓ Đủ trần
                </span>
              )}
            </div>
            <div
              className="mt-2 h-3.5 w-full overflow-hidden rounded-full bg-sky-200"
              role="progressbar"
              aria-valuenow={todayPoints}
              aria-valuemin={0}
              aria-valuemax={DAILY_PRACTICE_CAP}
              aria-label="Điểm luyện tập hôm nay"
            >
              <div
                className="h-full rounded-full bg-sky-600 transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <p className="mt-1.5 text-sm text-sky-900">
              {todayPoints >= DAILY_PRACTICE_CAP
                ? "Con vẫn có thể luyện tiếp để giỏi hơn nhé!"
                : `Còn ${DAILY_PRACTICE_CAP - todayPoints} điểm nữa là đạt trần ngày.`}
            </p>
          </div>
        </div>

        <div className="mt-4">
          <Link
            href="/student/rewards"
            className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-amber-500 px-5 text-lg font-bold text-slate-950 transition hover:bg-amber-400 sm:w-auto"
          >
            <span aria-hidden="true">🎁</span>
            <span>Cửa hàng quà</span>
          </Link>
        </div>
      </header>

      <section className="mt-6" aria-labelledby="skills-heading">
        <h2
          id="skills-heading"
          className="text-xl font-extrabold text-slate-900 sm:text-2xl"
        >
          Chọn bài luyện tập (10 câu)
        </h2>

        {skills.length === 0 ? (
          <div className="mt-4 rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <p className="text-lg font-bold text-slate-800">
              Bài cho khối này đang được soạn
            </p>
            <p className="mt-2 text-base text-slate-600">
              Con quay lại sau nhé!
            </p>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {skills.map((skill) => {
              const icon = SKILL_ICONS[skill.code] ?? "📘";
              if (!skill.available) {
                return (
                  <div
                    key={skill.code}
                    className="rounded-3xl border border-slate-200 bg-slate-50 p-5 opacity-75"
                  >
                    <p className="text-2xl" aria-hidden="true">
                      {icon}
                    </p>
                    <p className="mt-2 text-xl font-bold text-slate-700">
                      {skill.name}
                    </p>
                    <p className="mt-1 text-base text-slate-500">Đang được soạn</p>
                  </div>
                );
              }
              return (
                <Link
                  key={skill.code}
                  href={`/student/practice/${skill.code}`}
                  className="group flex min-h-[112px] flex-col justify-between rounded-3xl border-2 border-slate-200 bg-white p-5 shadow-sm transition hover:border-sky-400 hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-3xl" aria-hidden="true">
                      {icon}
                    </span>
                    {skill.hasOpenSession && (
                      <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-bold text-amber-900">
                        Đang làm dở
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="text-xl font-extrabold text-slate-900">
                      {skill.name}
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-xl font-bold text-sky-700 transition group-hover:translate-x-1"
                    >
                      →
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
