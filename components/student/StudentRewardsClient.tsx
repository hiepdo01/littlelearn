"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { REDEMPTION_STATUS_LABELS } from "@/lib/contracts";
import type {
  StudentRedemptionView,
  StudentRewardView,
} from "@/lib/services/rewards";
import { formatVnDate } from "@/lib/time";

type StudentRewardsClientProps = {
  balance: number;
  rewards: StudentRewardView[];
  redemptions: StudentRedemptionView[];
};

const STATUS_BADGE_CLASSES: Record<string, string> = {
  pending: "bg-amber-100 text-amber-950 border-amber-300",
  approved: "bg-sky-100 text-sky-950 border-sky-300",
  delivered: "bg-emerald-100 text-emerald-950 border-emerald-300",
  rejected: "bg-orange-100 text-orange-950 border-orange-300",
  cancelled: "bg-slate-100 text-slate-700 border-slate-300",
};

export function StudentRewardsClient({
  balance,
  rewards,
  redemptions,
}: StudentRewardsClientProps) {
  const router = useRouter();
  const [busyRewardId, setBusyRewardId] = useState<string | null>(null);
  const [busyCancelId, setBusyCancelId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleRedeem(reward: StudentRewardView) {
    if (busyRewardId) return;
    setBusyRewardId(reward.id);
    setError(null);
    setNotice(null);

    try {
      const response = await fetch("/api/redemptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rewardId: reward.id }),
      });
      const data = (await response.json()) as {
        error?: { message?: string };
      };
      if (!response.ok) {
        setError(data.error?.message ?? "Chưa gửi được yêu cầu đổi quà.");
        return;
      }
      setNotice(`Đã gửi yêu cầu đổi "${reward.title}"! Chờ cô giáo duyệt nhé.`);
      router.refresh();
    } catch {
      setError("Mất kết nối mạng. Con thử lại nhé.");
    } finally {
      setBusyRewardId(null);
    }
  }

  async function handleCancel(item: StudentRedemptionView) {
    if (busyCancelId) return;
    setBusyCancelId(item.id);
    setError(null);
    setNotice(null);

    try {
      const response = await fetch(`/api/redemptions/${item.id}/cancel`, {
        method: "POST",
      });
      const data = (await response.json()) as { error?: { message?: string } };
      if (!response.ok) {
        setError(data.error?.message ?? "Chưa hủy được yêu cầu.");
        return;
      }
      setNotice(`Đã hủy đổi "${item.rewardTitle}" và hoàn lại ${item.cost} điểm.`);
      router.refresh();
    } catch {
      setError("Mất kết nối mạng. Con thử lại nhé.");
    } finally {
      setBusyCancelId(null);
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-orange-300 bg-orange-50 px-4 py-3 text-lg font-semibold text-orange-950"
        >
          ⚠️ {error}
        </div>
      )}
      {notice && (
        <div
          role="status"
          className="rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-lg font-semibold text-emerald-950"
        >
          ✓ {notice}
        </div>
      )}

      <section aria-labelledby="catalog-heading">
        <h2
          id="catalog-heading"
          className="text-xl font-extrabold text-slate-900 sm:text-2xl"
        >
          Quà của lớp
        </h2>

        {rewards.length === 0 ? (
          <div className="mt-3 rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <p className="text-lg font-bold text-slate-800">
              Lớp chưa có món quà nào
            </p>
            <p className="mt-1 text-base text-slate-600">
              Con luyện tập tích điểm trước, cô giáo sẽ thêm quà sau nhé!
            </p>
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {rewards.map((reward) => {
              const outOfStock = reward.stock <= 0;
              const missing = Math.max(0, reward.cost - balance);
              const notEnough = missing > 0;
              const isBusy = busyRewardId === reward.id;
              const disabled =
                isBusy || reward.hasPending || outOfStock || notEnough;

              let buttonLabel = "Đổi quà";
              if (reward.hasPending) buttonLabel = "Đang chờ duyệt";
              else if (outOfStock) buttonLabel = "Đã hết";
              else if (notEnough) buttonLabel = `Còn thiếu ${missing} điểm`;
              else if (isBusy) buttonLabel = "Đang gửi...";

              return (
                <article
                  key={reward.id}
                  className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-4xl" aria-hidden="true">
                        {reward.icon}
                      </span>
                      <span className="rounded-full bg-amber-100 px-3 py-1 text-base font-extrabold text-amber-950">
                        ⭐ {reward.cost} điểm
                      </span>
                    </div>
                    <h3 className="mt-3 text-xl font-extrabold text-slate-900">
                      {reward.title}
                    </h3>
                    {reward.description && (
                      <p className="mt-1 text-base text-slate-600">
                        {reward.description}
                      </p>
                    )}
                    <p className="mt-2 text-base font-semibold text-slate-700">
                      {outOfStock ? "Đã hết quà" : `Còn lại: ${reward.stock}`}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => void handleRedeem(reward)}
                    className={`mt-4 min-h-[52px] w-full rounded-2xl px-4 text-lg font-bold transition ${
                      disabled
                        ? "cursor-not-allowed border border-slate-300 bg-slate-100 text-slate-600"
                        : "bg-sky-600 text-white hover:bg-sky-700"
                    }`}
                  >
                    {buttonLabel}
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section aria-labelledby="history-heading">
        <h2
          id="history-heading"
          className="text-xl font-extrabold text-slate-900 sm:text-2xl"
        >
          Yêu cầu đổi quà của con ({redemptions.length})
        </h2>

        {redemptions.length === 0 ? (
          <div className="mt-3 rounded-3xl border border-dashed border-slate-300 bg-white p-6 text-center text-base text-slate-600">
            Con chưa gửi yêu cầu đổi quà nào.
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            {redemptions.map((item) => (
              <article
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-2xl" aria-hidden="true">
                      {item.rewardIcon}
                    </span>
                    <h3 className="text-lg font-extrabold text-slate-900">
                      {item.rewardTitle}
                    </h3>
                    <span
                      className={`rounded-full border px-3 py-0.5 text-sm font-bold ${STATUS_BADGE_CLASSES[item.status] ?? ""}`}
                    >
                      {REDEMPTION_STATUS_LABELS[item.status]}
                    </span>
                  </div>
                  <p className="mt-1 text-base text-slate-600">
                    {item.cost} điểm · {formatVnDate(new Date(item.createdAt))}
                  </p>
                  {item.rejectReason && (
                    <p className="mt-1.5 rounded-xl bg-orange-50 px-3 py-2 text-base font-medium text-orange-950">
                      Lời nhắn của cô: {item.rejectReason}
                    </p>
                  )}
                </div>

                {item.status === "pending" && (
                  <button
                    type="button"
                    disabled={busyCancelId === item.id}
                    onClick={() => void handleCancel(item)}
                    className="min-h-[48px] rounded-xl border border-slate-300 px-4 text-base font-bold text-slate-800 hover:bg-slate-100 disabled:opacity-60"
                  >
                    {busyCancelId === item.id ? "Đang hủy..." : "Hủy yêu cầu"}
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
