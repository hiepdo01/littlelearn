import Link from "next/link";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl flex-col justify-center px-4 py-10">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
        <div className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-900">
          <span aria-hidden="true">🐝</span>
          <span>Bản demo, dữ liệu giả</span>
        </div>

        <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          LittleLearn
        </h1>
        <p className="mt-3 text-lg leading-relaxed text-slate-700">
          Web luyện Toán cho học sinh tiểu học: làm bài ngắn 10 câu, tích điểm
          đổi quà, giáo viên và phụ huynh cùng theo dõi tiến độ.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/login"
            className="inline-flex min-h-[52px] items-center justify-center rounded-2xl bg-sky-600 px-6 text-lg font-bold text-white transition hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
          >
            Đăng nhập ngay
          </Link>
        </div>

        <ul className="mt-8 grid gap-3 border-t border-slate-100 pt-6 text-sm text-slate-600 sm:grid-cols-3">
          <li className="rounded-2xl bg-slate-50 p-3">
            <p className="font-semibold text-slate-900">Học sinh</p>
            <p className="mt-1">Luyện 5 kỹ năng Toán lớp 3 và tích điểm.</p>
          </li>
          <li className="rounded-2xl bg-slate-50 p-3">
            <p className="font-semibold text-slate-900">Giáo viên</p>
            <p className="mt-1">Quản lý lớp, nhập Excel, duyệt đổi quà.</p>
          </li>
          <li className="rounded-2xl bg-slate-50 p-3">
            <p className="font-semibold text-slate-900">Phụ huynh</p>
            <p className="mt-1">Xem tiến độ và lịch sử điểm của con.</p>
          </li>
        </ul>
      </div>
    </main>
  );
}
