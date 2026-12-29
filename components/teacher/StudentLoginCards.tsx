"use client";

import type { CreatedStudentCard } from "@/lib/contracts";

type StudentLoginCardsProps = {
  cards: CreatedStudentCard[];
  onClose?: () => void;
};

/**
 * Printable student login cards (FR-08). PIN is displayed ONLY at creation / reset time.
 */
export function StudentLoginCards({ cards, onClose }: StudentLoginCardsProps) {
  if (cards.length === 0) return null;

  return (
    <section className="mt-6 rounded-3xl border-2 border-amber-300 bg-amber-50 p-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-amber-950">
            Thẻ đăng nhập ({cards.length} học sinh)
          </h2>
          <p className="mt-1 text-sm text-amber-900">
            Mã PIN chỉ hiển thị lúc này. Quên PIN cần cấp lại trên trang lớp.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[48px] rounded-xl bg-sky-600 px-5 text-base font-bold text-white hover:bg-sky-700"
          >
            🖨️ In thẻ
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] rounded-xl border border-amber-400 bg-white px-4 text-base font-semibold text-amber-950 hover:bg-amber-100"
            >
              Đóng
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <article
            key={card.enrollmentId}
            className="break-inside-avoid rounded-2xl border-2 border-dashed border-slate-400 bg-white p-4"
          >
            <p className="text-xs font-bold tracking-wider text-sky-700 uppercase">
              LittleLearn · Lớp {card.className}
            </p>
            <h3 className="mt-1 text-lg font-extrabold text-slate-900">
              {card.fullName}
            </h3>
            <dl className="mt-3 space-y-1 text-sm text-slate-700">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Mã lớp:</dt>
                <dd className="font-mono font-bold text-slate-900">
                  {card.classCode}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Tên đăng nhập:</dt>
                <dd className="font-mono font-bold text-slate-900">
                  {card.username}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Mã PIN:</dt>
                <dd className="font-mono text-base font-extrabold text-sky-800">
                  {card.pin}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-t border-slate-100 pt-1.5">
                <dt className="text-slate-500">Mã mời PH:</dt>
                <dd className="font-mono font-semibold text-slate-800">
                  {card.inviteCode}
                </dd>
              </div>
            </dl>
          </article>
        ))}
      </div>
    </section>
  );
}
