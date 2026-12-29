"use client";

import { useState } from "react";
import { REDEMPTION_STATUS_LABELS } from "@/lib/contracts";
import type { ParentChildProgress } from "@/lib/services/parent";
import { formatVnDate } from "@/lib/time";

type ParentDashboardClientProps = {
  childrenList: ParentChildProgress[];
};

const TXN_LABELS: Record<string, string> = {
  practice: "Hoàn thành luyện tập",
  redeem_hold: "Giữ điểm đổi quà",
  redeem_refund: "Hoàn điểm đổi quà",
};

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-100 text-amber-950 border-amber-300",
  approved: "bg-sky-100 text-sky-950 border-sky-300",
  delivered: "bg-emerald-100 text-emerald-950 border-emerald-300",
  rejected: "bg-orange-100 text-orange-950 border-orange-300",
  cancelled: "bg-slate-100 text-slate-700 border-slate-300",
};

export function ParentDashboardClient({
  childrenList,
}: ParentDashboardClientProps) {
  const [selectedId, setSelectedId] = useState(
    childrenList[0]?.enrollmentId ?? "",
  );

  if (childrenList.length === 0) {
    return (
      <section className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center">
        <h2 className="text-lg font-extrabold text-slate-900">
          Chưa liên kết học sinh nào
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Phụ huynh vui lòng liên hệ giáo viên chủ nhiệm để nhận mã liên kết.
        </p>
      </section>
    );
  }

  const child =
    childrenList.find((c) => c.enrollmentId === selectedId) ?? childrenList[0];

  return (
    <div className="space-y-6">
      {childrenList.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {childrenList.map((item) => (
            <button
              key={item.enrollmentId}
              type="button"
              onClick={() => setSelectedId(item.enrollmentId)}
              className={`min-h-[48px] rounded-xl border px-4 text-sm font-bold transition ${
                item.enrollmentId === child.enrollmentId
                  ? "border-sky-600 bg-sky-600 text-white"
                  : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
              }`}
            >
              {item.fullName} ({item.className})
            </button>
          ))}
        </div>
      )}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Học sinh</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">
            {child.fullName}
          </p>
          <p className="text-sm text-slate-600">
            Lớp {child.className} · Khối {child.grade}
          </p>
        </div>

        <div className="rounded-3xl border border-amber-200 bg-amber-50 p-5 shadow-sm">
          <p className="text-sm font-semibold text-amber-900">Điểm hiện có</p>
          <p className="mt-1 text-3xl font-extrabold text-amber-950">
            ⭐ {child.balance}
          </p>
        </div>

        <div className="rounded-3xl border border-sky-200 bg-sky-50 p-5 shadow-sm">
          <p className="text-sm font-semibold text-sky-900">
            Số phiên luyện 7 ngày
          </p>
          <p className="mt-1 text-3xl font-extrabold text-sky-950">
            {child.sessions7d}
          </p>
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-xl font-extrabold text-slate-900">
          Tỉ lệ đúng theo kỹ năng
        </h2>
        {child.skillStats.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">
            Con chưa hoàn thành bài luyện tập nào.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {child.skillStats.map((stat) => (
              <div
                key={stat.skillCode}
                className="rounded-2xl border border-slate-100 bg-slate-50 p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-slate-900">{stat.skillName}</p>
                  <p className="text-sm font-extrabold text-sky-800">
                    {stat.accuracy === null ? "—" : `${stat.accuracy}%`} (
                    {stat.correctFirstTry}/{stat.totalQuestions} câu)
                  </p>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-sky-600"
                    style={{ width: `${stat.accuracy ?? 0}%` }}
                  />
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {stat.sessionsCount} phiên đã hoàn thành
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-xl font-extrabold text-slate-900">
            10 thay đổi điểm gần nhất
          </h2>
          {child.recentTransactions.length === 0 ? (
            <p className="mt-3 text-sm text-slate-600">
              Chưa có giao dịch điểm nào.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {child.recentTransactions.map((txn) => (
                <li
                  key={txn.id}
                  className="flex items-center justify-between gap-3 py-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {txn.skillName ??
                        txn.rewardTitle ??
                        TXN_LABELS[txn.type]}
                    </p>
                    <p className="text-xs text-slate-500">
                      {TXN_LABELS[txn.type]} · {formatVnDate(txn.localDate)}
                    </p>
                  </div>
                  <span
                    className={`font-extrabold ${
                      txn.amount >= 0 ? "text-emerald-700" : "text-orange-800"
                    }`}
                  >
                    {txn.amount >= 0 ? `+${txn.amount}` : txn.amount}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-xl font-extrabold text-slate-900">
            Yêu cầu đổi quà
          </h2>
          {child.redemptions.length === 0 ? (
            <p className="mt-3 text-sm text-slate-600">
              Con chưa gửi yêu cầu đổi quà nào.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {child.redemptions.map((item) => (
                <li
                  key={item.id}
                  className="rounded-2xl border border-slate-100 bg-slate-50 p-3.5 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">
                      {item.rewardIcon} {item.rewardTitle} ({item.cost} điểm)
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${STATUS_STYLES[item.status] ?? ""}`}
                    >
                      {REDEMPTION_STATUS_LABELS[item.status]}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {formatVnDate(new Date(item.createdAt))}
                  </p>
                  {item.rejectReason && (
                    <p className="mt-1 text-xs font-medium text-orange-900">
                      Lý do: {item.rejectReason}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
