"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

type LoginTab = "student" | "adult";
type Role = "teacher" | "parent" | "student";

type LoginClientProps = {
  demoMode: boolean;
};

type ApiErrorBody = {
  error?: {
    code?: string;
    message?: string;
  };
};

function homeForRole(role: Role): string {
  if (role === "teacher") return "/teacher";
  if (role === "parent") return "/parent";
  return "/student";
}

export function LoginClient({ demoMode }: LoginClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState<LoginTab>("student");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState<Role | null>(null);

  // Student form state
  const [classCode, setClassCode] = useState("");
  const [username, setUsername] = useState("");
  const [pin, setPin] = useState("");

  // Adult form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const busy = submitting || demoLoading !== null;

  async function submitJson(url: string, payload: unknown): Promise<Role | null> {
    setError(null);
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as { role?: Role } & ApiErrorBody;
      if (!response.ok || !data.role) {
        setError(
          data.error?.message ?? "Đăng nhập chưa thành công, vui lòng thử lại.",
        );
        return null;
      }
      return data.role;
    } catch {
      setError("Không thể kết nối máy chủ. Vui lòng kiểm tra mạng và thử lại.");
      return null;
    }
  }

  async function handleStudentSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    const role = await submitJson("/api/auth/student-login", {
      classCode,
      username,
      pin,
    });
    if (role) {
      router.push(homeForRole(role));
      router.refresh();
      return;
    }
    setSubmitting(false);
  }

  async function handleAdultSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    const role = await submitJson("/api/auth/login", { email, password });
    if (role) {
      router.push(homeForRole(role));
      router.refresh();
      return;
    }
    setSubmitting(false);
  }

  async function handleDemoLogin(targetRole: Role) {
    setDemoLoading(targetRole);
    const role = await submitJson("/api/auth/demo", { as: targetRole });
    if (role) {
      router.push(homeForRole(role));
      router.refresh();
      return;
    }
    setDemoLoading(null);
  }

  function switchTab(nextTab: LoginTab) {
    setTab(nextTab);
    setError(null);
  }

  return (
    <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
      <div className="flex flex-col items-center text-center">
        <div className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-900">
          <span aria-hidden="true">🐝</span>
          <span>Bản demo, dữ liệu giả</span>
        </div>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900">
          LittleLearn
        </h1>
        <p className="mt-1 text-base text-slate-600">
          Chào mừng bạn quay lại luyện Toán!
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Chọn vai trò đăng nhập"
        className="mt-6 grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === "student"}
          onClick={() => switchTab("student")}
          className={`min-h-[48px] rounded-xl px-3 text-sm font-bold transition sm:text-base ${
            tab === "student"
              ? "bg-white text-sky-700 shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Học sinh
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "adult"}
          onClick={() => switchTab("adult")}
          className={`min-h-[48px] rounded-xl px-3 text-sm font-bold transition sm:text-base ${
            tab === "adult"
              ? "bg-white text-sky-700 shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Giáo viên – Phụ huynh
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-2xl border border-orange-300 bg-orange-50 px-4 py-3 text-base font-medium text-orange-900"
        >
          <span aria-hidden="true" className="mt-0.5 shrink-0">
            ⚠️
          </span>
          <span>{error}</span>
        </div>
      )}

      {tab === "student" ? (
        <form onSubmit={handleStudentSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="classCode"
              className="mb-1.5 block text-base font-semibold text-slate-800"
            >
              Mã lớp (6 ký tự)
            </label>
            <input
              id="classCode"
              name="classCode"
              type="text"
              inputMode="text"
              autoComplete="off"
              maxLength={6}
              required
              value={classCode}
              onChange={(e) => setClassCode(e.target.value.toUpperCase())}
              placeholder="Ví dụ: LL3A26"
              className="min-h-[52px] w-full rounded-2xl border border-slate-300 px-4 text-lg font-semibold tracking-wider text-slate-900 uppercase outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-200"
            />
          </div>

          <div>
            <label
              htmlFor="username"
              className="mb-1.5 block text-base font-semibold text-slate-800"
            >
              Tên đăng nhập
            </label>
            <input
              id="username"
              name="username"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Ví dụ: annv"
              className="min-h-[52px] w-full rounded-2xl border border-slate-300 px-4 text-lg text-slate-900 outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-200"
            />
          </div>

          <div>
            <label
              htmlFor="pin"
              className="mb-1.5 block text-base font-semibold text-slate-800"
            >
              Mã PIN (4 số)
            </label>
            <input
              id="pin"
              name="pin"
              type="password"
              inputMode="numeric"
              pattern="\d{4}"
              maxLength={4}
              autoComplete="current-password"
              required
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
              placeholder="••••"
              className="min-h-[52px] w-full rounded-2xl border border-slate-300 px-4 text-lg tracking-[0.4em] text-slate-900 outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-200"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="min-h-[52px] w-full rounded-2xl bg-sky-600 px-4 text-lg font-bold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Đang kiểm tra..." : "Vào học ngay"}
          </button>
        </form>
      ) : (
        <form onSubmit={handleAdultSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-base font-semibold text-slate-800"
            >
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="giaovien@example.com"
              className="min-h-[52px] w-full rounded-2xl border border-slate-300 px-4 text-base text-slate-900 outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-200"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-base font-semibold text-slate-800"
            >
              Mật khẩu
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              minLength={8}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Tối thiểu 8 ký tự"
              className="min-h-[52px] w-full rounded-2xl border border-slate-300 px-4 text-base text-slate-900 outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-200"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="min-h-[52px] w-full rounded-2xl bg-sky-600 px-4 text-base font-bold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Đang đăng nhập..." : "Đăng nhập"}
          </button>
        </form>
      )}

      {demoMode && (
        <div className="mt-6 border-t border-slate-200 pt-5">
          <p className="text-center text-sm font-semibold text-slate-600">
            Đăng nhập nhanh dùng thử (dữ liệu giả)
          </p>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => handleDemoLogin("teacher")}
              className="min-h-[48px] rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm font-bold text-slate-800 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {demoLoading === "teacher" ? "Đang vào..." : "Giáo viên"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleDemoLogin("student")}
              className="min-h-[48px] rounded-xl border border-amber-300 bg-amber-50 px-3 text-sm font-bold text-amber-900 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {demoLoading === "student" ? "Đang vào..." : "Học sinh"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleDemoLogin("parent")}
              className="min-h-[48px] rounded-xl border border-sky-300 bg-sky-50 px-3 text-sm font-bold text-sky-900 transition hover:bg-sky-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {demoLoading === "parent" ? "Đang vào..." : "Phụ huynh"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
