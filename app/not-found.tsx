import Link from "next/link";

export default function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col items-center justify-center px-4 text-center">
      <div className="w-full rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-4xl font-extrabold text-slate-900">404</p>
        <h1 className="mt-3 text-xl font-bold text-slate-900">
          Không tìm thấy trang
        </h1>
        <p className="mt-2 text-base text-slate-600">
          Trang này không tồn tại hoặc bạn không có quyền truy cập.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-flex min-h-[48px] items-center justify-center rounded-2xl bg-sky-600 px-6 text-base font-bold text-white transition hover:bg-sky-700"
        >
          Về trang đăng nhập
        </Link>
      </div>
    </main>
  );
}
