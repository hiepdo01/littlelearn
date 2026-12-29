"use client";

import Link from "next/link";
import { BeeMascot } from "@/components/mascot/BeeMascot";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col items-center justify-center px-4 text-center">
      <div className="w-full rounded-3xl border border-orange-200 bg-white p-8 shadow-sm">
        <BeeMascot size={72} mood="thinking" className="mx-auto" />
        <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
          Đã có lỗi xảy ra
        </h1>
        <p className="mt-2 text-base text-slate-600">
          Xin lỗi, hệ thống gặp trục trặc nhỏ. Bạn thử tải lại nhé.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={reset}
            className="min-h-[48px] flex-1 rounded-2xl bg-sky-600 px-5 text-base font-bold text-white hover:bg-sky-700"
          >
            Thử lại
          </button>
          <Link
            href="/login"
            className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-2xl border border-slate-300 px-5 text-base font-bold text-slate-800 hover:bg-slate-50"
          >
            Về đăng nhập
          </Link>
        </div>
      </div>
    </main>
  );
}
