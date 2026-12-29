"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { REDEMPTION_STATUS_LABELS } from "@/lib/contracts";
import type {
  TeacherRedemptionItem,
  TeacherRewardItem,
} from "@/lib/services/rewards";
import { formatVnDate } from "@/lib/time";

type TeacherRewardsClientProps = {
  classId: string;
  rewards: TeacherRewardItem[];
  redemptions: TeacherRedemptionItem[];
};

const EMOJI_PRESETS = ["⭐", "✏️", "📓", "🧸", "🏅", "🎨", "📚", "🍭", "🎁", "🧩"];

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-100 text-amber-950 border-amber-300",
  approved: "bg-sky-100 text-sky-950 border-sky-300",
  delivered: "bg-emerald-100 text-emerald-950 border-emerald-300",
  rejected: "bg-orange-100 text-orange-950 border-orange-300",
  cancelled: "bg-slate-100 text-slate-700 border-slate-300",
};

export function TeacherRewardsClient({
  classId,
  rewards,
  redemptions,
}: TeacherRewardsClientProps) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState("⭐");
  const [cost, setCost] = useState(15);
  const [stock, setStock] = useState(10);
  const [creating, setCreating] = useState(false);

  const [editingReward, setEditingReward] = useState<TeacherRewardItem | null>(
    null,
  );
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSaveReward(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true);
    setError(null);
    setNotice(null);

    const payload = {
      title,
      description: description.trim() ? description : null,
      icon,
      cost,
      stock,
    };

    try {
      const url = editingReward
        ? `/api/rewards/${editingReward.id}`
        : `/api/classes/${classId}/rewards`;
      const method = editingReward ? "PATCH" : "POST";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as { error?: { message?: string } };
      if (!response.ok) {
        setError(data.error?.message ?? "Chưa lưu được món quà.");
        return;
      }

      setNotice(
        editingReward ? "Đã cập nhật món quà." : "Đã thêm món quà mới.",
      );
      setEditingReward(null);
      setTitle("");
      setDescription("");
      setIcon("⭐");
      setCost(15);
      setStock(10);
      router.refresh();
    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      setCreating(false);
    }
  }

  function startEdit(reward: TeacherRewardItem) {
    setEditingReward(reward);
    setTitle(reward.title);
    setDescription(reward.description ?? "");
    setIcon(reward.icon);
    setCost(reward.cost);
    setStock(reward.stock);
    setError(null);
    setNotice(null);
  }

  async function handleToggleActive(reward: TeacherRewardItem) {
    setBusyId(reward.id);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch(`/api/rewards/${reward.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !reward.active }),
      });
      const data = (await response.json()) as { error?: { message?: string } };
      if (!response.ok) {
        setError(data.error?.message ?? "Chưa cập nhật được trạng thái quà.");
        return;
      }
      setNotice(reward.active ? "Đã ẩn món quà." : "Đã hiện lại món quà.");
      router.refresh();
    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleAction(
    id: string,
    action: "approve" | "reject" | "deliver",
  ) {
    setBusyId(id);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch(`/api/redemptions/${id}/${action}`, {
        method: "POST",
        headers:
          action === "reject" ? { "Content-Type": "application/json" } : undefined,
        body:
          action === "reject"
            ? JSON.stringify({ reason: rejectReason })
            : undefined,
      });
      const data = (await response.json()) as { error?: { message?: string } };
      if (!response.ok) {
        setError(data.error?.message ?? "Thao tác chưa thành công.");
        return;
      }
      setRejectingId(null);
      setRejectReason("");
      setNotice(
        action === "approve"
          ? "Đã duyệt yêu cầu đổi quà."
          : action === "reject"
            ? "Đã từ chối và hoàn lại điểm + số lượng quà."
            : "Đã đánh dấu trao quà xong.",
      );
      router.refresh();
    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      setBusyId(null);
    }
  }

  const pendingCount = redemptions.filter((r) => r.status === "pending").length;

  return (
    <div className="space-y-6">
      {error && (
        <p
          role="alert"
          className="rounded-2xl border border-orange-300 bg-orange-50 px-4 py-3 text-sm font-semibold text-orange-950"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-950"
        >
          ✓ {notice}
        </p>
      )}

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-xl font-extrabold text-slate-900">
          Yêu cầu đổi quà ({pendingCount} chờ duyệt)
        </h2>

        {redemptions.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-600">
            Chưa có yêu cầu đổi quà nào.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {redemptions.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-slate-200 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-2xl" aria-hidden="true">
                        {item.rewardIcon}
                      </span>
                      <h3 className="text-base font-extrabold text-slate-900">
                        {item.studentName} → {item.rewardTitle}
                      </h3>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${STATUS_STYLES[item.status] ?? ""}`}
                      >
                        {REDEMPTION_STATUS_LABELS[item.status]}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-600">
                      {item.cost} điểm · {item.username} ·{" "}
                      {formatVnDate(new Date(item.createdAt))}
                    </p>
                    {item.rejectReason && (
                      <p className="mt-1 text-sm font-medium text-orange-900">
                        Lý do từ chối: {item.rejectReason}
                      </p>
                    )}
                  </div>

                  {item.status === "pending" && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => void handleAction(item.id, "approve")}
                        className="min-h-[48px] rounded-xl bg-sky-600 px-4 text-sm font-bold text-white hover:bg-sky-700 disabled:opacity-60"
                      >
                        Duyệt
                      </button>
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => {
                          setRejectingId(item.id);
                          setRejectReason("");
                        }}
                        className="min-h-[48px] rounded-xl border border-orange-300 bg-orange-50 px-4 text-sm font-bold text-orange-950 hover:bg-orange-100"
                      >
                        Từ chối
                      </button>
                    </div>
                  )}

                  {item.status === "approved" && (
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => void handleAction(item.id, "deliver")}
                      className="min-h-[48px] rounded-xl bg-emerald-700 px-4 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-60"
                    >
                      Đã trao quà
                    </button>
                  )}
                </div>

                {rejectingId === item.id && (
                  <div className="mt-3 flex flex-col gap-2 rounded-xl bg-orange-50 p-3 sm:flex-row">
                    <input
                      type="text"
                      maxLength={200}
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="Nhập lý do từ chối (bắt buộc, tối đa 200 ký tự)"
                      className="min-h-[48px] flex-1 rounded-xl border border-orange-300 bg-white px-3 text-sm"
                    />
                    <button
                      type="button"
                      disabled={
                        busyId === item.id || rejectReason.trim().length === 0
                      }
                      onClick={() => void handleAction(item.id, "reject")}
                      className="min-h-[48px] rounded-xl bg-orange-700 px-4 text-sm font-bold text-white disabled:opacity-50"
                    >
                      Xác nhận từ chối
                    </button>
                    <button
                      type="button"
                      onClick={() => setRejectingId(null)}
                      className="min-h-[48px] rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold"
                    >
                      Hủy
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-xl font-extrabold text-slate-900">
          {editingReward ? `Chỉnh sửa quà: ${editingReward.title}` : "Thêm quà mới"}
        </h2>
        <form onSubmit={handleSaveReward} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="rewardTitle"
                className="mb-1 block text-sm font-semibold text-slate-700"
              >
                Tên món quà (tối đa 60 ký tự)
              </label>
              <input
                id="rewardTitle"
                type="text"
                required
                maxLength={60}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3 text-base"
              />
            </div>

            <div>
              <label
                htmlFor="rewardIcon"
                className="mb-1 block text-sm font-semibold text-slate-700"
              >
                Emoji
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                {EMOJI_PRESETS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setIcon(em)}
                    className={`flex h-11 w-11 items-center justify-center rounded-xl border text-xl ${
                      icon === em
                        ? "border-sky-600 bg-sky-50"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    {em}
                  </button>
                ))}
                <input
                  id="rewardIcon"
                  type="text"
                  maxLength={16}
                  value={icon}
                  onChange={(e) => setIcon(e.target.value)}
                  className="h-11 w-16 rounded-xl border border-slate-300 px-2 text-center text-xl"
                />
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="rewardDesc"
              className="mb-1 block text-sm font-semibold text-slate-700"
            >
              Mô tả (tùy chọn, tối đa 200 ký tự)
            </label>
            <input
              id="rewardDesc"
              type="text"
              maxLength={200}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3 text-base"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:max-w-sm">
            <div>
              <label
                htmlFor="rewardCost"
                className="mb-1 block text-sm font-semibold text-slate-700"
              >
                Giá (1–1000 điểm)
              </label>
              <input
                id="rewardCost"
                type="number"
                min={1}
                max={1000}
                required
                value={cost}
                onChange={(e) => setCost(Number(e.target.value))}
                className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3 text-base"
              />
            </div>

            <div>
              <label
                htmlFor="rewardStock"
                className="mb-1 block text-sm font-semibold text-slate-700"
              >
                Số lượng (0–999)
              </label>
              <input
                id="rewardStock"
                type="number"
                min={0}
                max={999}
                required
                value={stock}
                onChange={(e) => setStock(Number(e.target.value))}
                className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3 text-base"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={creating}
              className="min-h-[48px] rounded-xl bg-sky-600 px-6 text-sm font-bold text-white hover:bg-sky-700 disabled:opacity-60"
            >
              {creating
                ? "Đang lưu..."
                : editingReward
                  ? "Lưu thay đổi"
                  : "+ Thêm quà"}
            </button>
            {editingReward && (
              <button
                type="button"
                onClick={() => {
                  setEditingReward(null);
                  setTitle("");
                  setDescription("");
                  setIcon("⭐");
                  setCost(15);
                  setStock(10);
                }}
                className="min-h-[48px] rounded-xl border border-slate-300 px-4 text-sm font-semibold"
              >
                Hủy sửa
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-xl font-extrabold text-slate-900">
          Danh mục quà ({rewards.length})
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {rewards.map((reward) => (
            <article
              key={reward.id}
              className={`rounded-2xl border p-4 ${
                reward.active
                  ? "border-slate-200 bg-white"
                  : "border-slate-200 bg-slate-50 opacity-70"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-3xl" aria-hidden="true">
                    {reward.icon}
                  </span>
                  <div>
                    <h3 className="font-extrabold text-slate-900">
                      {reward.title}
                    </h3>
                    <p className="text-sm text-slate-600">
                      {reward.cost} điểm · Còn {reward.stock}
                      {!reward.active && " · Đã ẩn"}
                    </p>
                  </div>
                </div>
              </div>
              {reward.description && (
                <p className="mt-2 text-sm text-slate-600">
                  {reward.description}
                </p>
              )}
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => startEdit(reward)}
                  className="min-h-[48px] rounded-xl border border-slate-300 px-4 text-sm font-semibold hover:bg-slate-50"
                >
                  Sửa
                </button>
                <button
                  type="button"
                  disabled={busyId === reward.id}
                  onClick={() => void handleToggleActive(reward)}
                  className="min-h-[48px] rounded-xl border border-slate-300 px-4 text-sm font-semibold hover:bg-slate-50"
                >
                  {reward.active ? "Ẩn quà" : "Hiện lại"}
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
