"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { CreatedStudentCard } from "@/lib/contracts";
import type { ClassReportRow } from "@/lib/services/teacher";
import { formatVnDate } from "@/lib/time";
import { StudentLoginCards } from "./StudentLoginCards";

type ClassDetailClientProps = {
  classId: string;
  classCode: string;
  className: string;
  students: ClassReportRow[];
};

export function ClassDetailClient({
  classId,
  classCode,
  className,
  students,
}: ClassDetailClientProps) {
  const router = useRouter();
  const [newName, setNewName] = useState("");
  const [adding, setAdding] = useState(false);
  const [onlyInactive7d, setOnlyInactive7d] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [issuedCards, setIssuedCards] = useState<CreatedStudentCard[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const visibleStudents = onlyInactive7d
    ? students.filter((s) => s.active && s.inactive7d)
    : students;

  async function handleAddStudent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAdding(true);
    setError(null);
    setNotice(null);

    try {
      const response = await fetch(`/api/classes/${classId}/students`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ names: [newName] }),
      });
      const data = (await response.json()) as {
        students?: CreatedStudentCard[];
        error?: { message?: string };
      };
      if (!response.ok || !data.students) {
        setError(data.error?.message ?? "Chưa thêm được học sinh.");
        return;
      }
      setIssuedCards(data.students);
      setNewName("");
      setNotice("Đã thêm học sinh. Vui lòng lưu hoặc in thẻ đăng nhập bên dưới.");
      router.refresh();
    } catch {
      setError("Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setAdding(false);
    }
  }

  async function handleSaveEdit(enrollmentId: string) {
    setBusyId(enrollmentId);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch(`/api/enrollments/${enrollmentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName: editingName }),
      });
      const data = (await response.json()) as { error?: { message?: string } };
      if (!response.ok) {
        setError(data.error?.message ?? "Chưa cập nhật được tên học sinh.");
        return;
      }
      setEditingId(null);
      setNotice("Đã cập nhật tên học sinh.");
      router.refresh();
    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleActive(row: ClassReportRow) {
    setBusyId(row.enrollmentId);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch(`/api/enrollments/${row.enrollmentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !row.active }),
      });
      const data = (await response.json()) as { error?: { message?: string } };
      if (!response.ok) {
        setError(data.error?.message ?? "Chưa cập nhật được trạng thái.");
        return;
      }
      setNotice(
        row.active
          ? `Đã tạm ngưng ${row.fullName} (phiên đăng nhập cũ đã được thu hồi).`
          : `Đã kích hoạt lại ${row.fullName}.`,
      );
      router.refresh();
    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleResetPin(row: ClassReportRow) {
    setBusyId(row.enrollmentId);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch(
        `/api/enrollments/${row.enrollmentId}/reset-pin`,
        { method: "POST" },
      );
      const data = (await response.json()) as {
        pin?: string;
        error?: { message?: string };
      };
      if (!response.ok || !data.pin) {
        setError(data.error?.message ?? "Chưa cấp lại được mã PIN.");
        return;
      }
      setIssuedCards([
        {
          enrollmentId: row.enrollmentId,
          fullName: row.fullName,
          username: row.username,
          pin: data.pin,
          inviteCode: row.inviteCode,
          classCode,
          className,
        },
      ]);
      setNotice(`Đã cấp lại PIN mới cho ${row.fullName}.`);
    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      setBusyId(null);
    }
  }

  const inactiveCount = students.filter((s) => s.active && s.inactive7d).length;

  return (
    <div className="space-y-6">
      <section className="no-print rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-extrabold text-slate-900">
          Thêm học sinh bằng tay
        </h2>
        <form
          onSubmit={handleAddStudent}
          className="mt-3 flex flex-col gap-3 sm:flex-row"
        >
          <input
            type="text"
            required
            minLength={2}
            maxLength={60}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nhập họ và tên (ví dụ: Nguyễn Minh Tâm)"
            className="min-h-[48px] flex-1 rounded-xl border border-slate-300 px-4 text-base text-slate-900 outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-200"
          />
          <button
            type="submit"
            disabled={adding}
            className="min-h-[48px] rounded-xl bg-sky-600 px-6 text-base font-bold text-white hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {adding ? "Đang thêm..." : "+ Thêm học sinh"}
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
        {notice && (
          <p
            role="status"
            className="mt-3 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-950"
          >
            ✓ {notice}
          </p>
        )}
      </section>

      <StudentLoginCards
        cards={issuedCards}
        onClose={() => setIssuedCards([])}
      />

      <section className="no-print rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">
              Báo cáo lớp 7 ngày ({visibleStudents.length}/{students.length})
            </h2>
            <p className="text-sm text-slate-600">
              Tỉ lệ đúng = câu đúng ngay lần đầu / tổng câu của phiên đã hoàn
              thành. Tính cả hôm nay.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOnlyInactive7d((prev) => !prev)}
            className={`min-h-[48px] rounded-xl border px-4 text-sm font-bold transition ${
              onlyInactive7d
                ? "border-amber-500 bg-amber-100 text-amber-950"
                : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
            }`}
          >
            {onlyInactive7d
              ? `✓ Đang lọc: Chưa luyện 7 ngày (${inactiveCount})`
              : `Lọc: Chưa luyện 7 ngày (${inactiveCount})`}
          </button>
        </div>

        {visibleStudents.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-slate-300 p-8 text-center">
            <p className="text-base font-bold text-slate-800">
              {onlyInactive7d
                ? "Tuyệt vời! Tất cả học sinh đều đã luyện trong 7 ngày qua."
                : "Lớp chưa có học sinh nào."}
            </p>
            {!onlyInactive7d && (
              <p className="mt-1 text-sm text-slate-600">
                Thêm bằng tay phía trên hoặc dùng chức năng Nhập Excel.
              </p>
            )}
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {visibleStudents.map((row) => (
              <article
                key={row.enrollmentId}
                className={`rounded-2xl border p-4 ${
                  row.active
                    ? "border-slate-200 bg-white"
                    : "border-slate-200 bg-slate-50 opacity-75"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    {editingId === row.enrollmentId ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          className="min-h-[48px] flex-1 rounded-xl border border-sky-400 px-3 text-base"
                        />
                        <button
                          type="button"
                          disabled={busyId === row.enrollmentId}
                          onClick={() => void handleSaveEdit(row.enrollmentId)}
                          className="min-h-[48px] rounded-xl bg-sky-600 px-4 text-sm font-bold text-white"
                        >
                          Lưu
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="min-h-[48px] rounded-xl border border-slate-300 px-4 text-sm font-semibold"
                        >
                          Hủy
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-extrabold text-slate-900">
                          {row.fullName}
                        </h3>
                        <span className="rounded-lg bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                          {row.username}
                        </span>
                        {!row.active && (
                          <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                            Đã ngưng học
                          </span>
                        )}
                        {row.active && row.inactive7d && (
                          <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-bold text-orange-900">
                            Chưa luyện 7 ngày
                          </span>
                        )}
                      </div>
                    )}

                    <dl className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                      <div className="rounded-xl bg-slate-50 px-3 py-2">
                        <dt className="text-slate-500">Điểm hiện có</dt>
                        <dd className="text-base font-extrabold text-slate-900">
                          {row.balance}
                        </dd>
                      </div>
                      <div className="rounded-xl bg-slate-50 px-3 py-2">
                        <dt className="text-slate-500">Số phiên 7 ngày</dt>
                        <dd className="text-base font-extrabold text-slate-900">
                          {row.sessions7d}
                        </dd>
                      </div>
                      <div className="rounded-xl bg-slate-50 px-3 py-2">
                        <dt className="text-slate-500">Tỉ lệ đúng 7 ngày</dt>
                        <dd className="text-base font-extrabold text-slate-900">
                          {row.accuracy7d === null ? "—" : `${row.accuracy7d}%`}
                        </dd>
                      </div>
                      <div className="rounded-xl bg-slate-50 px-3 py-2">
                        <dt className="text-slate-500">Luyện gần nhất</dt>
                        <dd className="text-base font-bold text-slate-900">
                          {row.lastPracticeDate
                            ? formatVnDate(row.lastPracticeDate)
                            : "—"}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busyId === row.enrollmentId}
                      onClick={() => {
                        setEditingId(row.enrollmentId);
                        setEditingName(row.fullName);
                      }}
                      className="min-h-[48px] rounded-xl border border-slate-300 px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      Sửa tên
                    </button>
                    <button
                      type="button"
                      disabled={busyId === row.enrollmentId}
                      onClick={() => void handleResetPin(row)}
                      className="min-h-[48px] rounded-xl border border-amber-300 bg-amber-50 px-3 text-sm font-bold text-amber-950 hover:bg-amber-100"
                    >
                      Cấp lại PIN
                    </button>
                    <button
                      type="button"
                      disabled={busyId === row.enrollmentId}
                      onClick={() => void handleToggleActive(row)}
                      className="min-h-[48px] rounded-xl border border-slate-300 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      {row.active ? "Ngưng học" : "Kích hoạt lại"}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
