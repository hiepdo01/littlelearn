"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { inferGradeFromClassName } from "@/lib/codes";
import type { TeacherClassSummary } from "@/lib/services/teacher";

type TeacherDashboardClientProps = {
  initialClasses: TeacherClassSummary[];
};

export function TeacherDashboardClient({
  initialClasses,
}: TeacherDashboardClientProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [grade, setGrade] = useState(3);
  const [schoolYear, setSchoolYear] = useState("2026-2027");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdNotice, setCreatedNotice] = useState<string | null>(null);

  function handleNameChange(value: string) {
    setName(value);
    const inferred = inferGradeFromClassName(value);
    if (inferred !== null) {
      setGrade(inferred);
    }
  }

  async function handleCreateClass(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true);
    setError(null);
    setCreatedNotice(null);

    try {
      const response = await fetch("/api/classes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, grade, schoolYear }),
      });
      const data = (await response.json()) as {
        id?: string;
        classCode?: string;
        error?: { message?: string };
      };
      if (!response.ok || !data.id) {
        setError(data.error?.message ?? "Chưa thể tạo lớp. Vui lòng thử lại.");
        return;
      }
      setCreatedNotice(`Đã tạo lớp ${name} (Mã lớp: ${data.classCode}).`);
      setName("");
      router.refresh();
    } catch {
      setError("Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-xl font-extrabold text-slate-900">Tạo lớp mới</h2>
        <form
          onSubmit={handleCreateClass}
          className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4 sm:items-end"
        >
          <div>
            <label
              htmlFor="className"
              className="mb-1 block text-sm font-semibold text-slate-700"
            >
              Tên lớp
            </label>
            <input
              id="className"
              type="text"
              required
              maxLength={30}
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="Ví dụ: 3B"
              className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3 text-base text-slate-900 outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-200"
            />
          </div>

          <div>
            <label
              htmlFor="classGrade"
              className="mb-1 block text-sm font-semibold text-slate-700"
            >
              Khối (1–5)
            </label>
            <select
              id="classGrade"
              value={grade}
              onChange={(e) => setGrade(Number(e.target.value))}
              className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-200"
            >
              {[1, 2, 3, 4, 5].map((g) => (
                <option key={g} value={g}>
                  Khối {g}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="schoolYear"
              className="mb-1 block text-sm font-semibold text-slate-700"
            >
              Năm học
            </label>
            <input
              id="schoolYear"
              type="text"
              required
              pattern="\d{4}-\d{4}"
              value={schoolYear}
              onChange={(e) => setSchoolYear(e.target.value)}
              placeholder="2026-2027"
              className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3 text-base text-slate-900 outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-200"
            />
          </div>

          <button
            type="submit"
            disabled={creating}
            className="min-h-[48px] rounded-xl bg-sky-600 px-5 text-base font-bold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {creating ? "Đang tạo..." : "+ Tạo lớp"}
          </button>
        </form>

        {error && (
          <p
            role="alert"
            className="mt-3 rounded-xl border border-orange-300 bg-orange-50 px-4 py-2.5 text-sm font-semibold text-orange-950"
          >
            {error}
          </p>
        )}
        {createdNotice && (
          <p
            role="status"
            className="mt-3 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-950"
          >
            ✓ {createdNotice}
          </p>
        )}
      </section>

      <section>
        <h2 className="text-xl font-extrabold text-slate-900">
          Danh sách lớp của cô/thầy ({initialClasses.length})
        </h2>

        {initialClasses.length === 0 ? (
          <div className="mt-3 rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <p className="text-base font-bold text-slate-800">
              Chưa có lớp học nào
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Hãy tạo lớp đầu tiên ở biểu mẫu phía trên để bắt đầu nhập học sinh.
            </p>
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {initialClasses.map((cls) => (
              <article
                key={cls.id}
                className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-2xl font-extrabold text-slate-900">
                        Lớp {cls.name}
                      </h3>
                      <p className="text-sm text-slate-600">
                        Khối {cls.grade} · Năm học {cls.schoolYear}
                      </p>
                    </div>
                    <span className="rounded-xl bg-sky-50 px-3 py-1 font-mono text-sm font-bold text-sky-800">
                      {cls.classCode}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 text-sm">
                    <span className="rounded-full bg-slate-100 px-3 py-1 font-semibold text-slate-800">
                      {cls.studentCount} học sinh đang học
                    </span>
                    {cls.pendingRedemptions > 0 && (
                      <span className="rounded-full bg-amber-100 px-3 py-1 font-bold text-amber-900">
                        🎁 {cls.pendingRedemptions} yêu cầu chờ duyệt
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <Link
                    href={`/teacher/classes/${cls.id}`}
                    className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-sky-600 px-3 text-sm font-bold text-white hover:bg-sky-700"
                  >
                    Báo cáo & HS
                  </Link>
                  <Link
                    href={`/teacher/classes/${cls.id}/import`}
                    className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-slate-300 px-3 text-sm font-bold text-slate-800 hover:bg-slate-50"
                  >
                    Nhập Excel
                  </Link>
                  <Link
                    href={`/teacher/classes/${cls.id}/rewards`}
                    className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-amber-300 bg-amber-50 px-3 text-sm font-bold text-amber-950 hover:bg-amber-100"
                  >
                    Quà tặng
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
