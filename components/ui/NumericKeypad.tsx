"use client";

type NumericKeypadProps = {
  value: string;
  onDigit: (digit: string) => void;
  onDelete: () => void;
  onSubmit: () => void;
  disabled?: boolean;
  submitLabel?: string;
};

const DIGIT_KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

export function NumericKeypad({
  value,
  onDigit,
  onDelete,
  onSubmit,
  disabled = false,
  submitLabel = "Kiểm tra",
}: NumericKeypadProps) {
  return (
    <div className="mx-auto w-full max-w-xs select-none" aria-label="Bàn phím số">
      <div className="grid grid-cols-3 gap-2.5">
        {DIGIT_KEYS.map((digit) => (
          <button
            key={digit}
            type="button"
            disabled={disabled}
            onClick={() => onDigit(digit)}
            className="min-h-[56px] rounded-2xl border-2 border-slate-200 bg-white text-2xl font-bold text-slate-900 shadow-sm transition active:translate-y-0.5 hover:border-sky-300 hover:bg-sky-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {digit}
          </button>
        ))}

        <button
          type="button"
          disabled={disabled || value.length === 0}
          onClick={onDelete}
          aria-label="Xóa một chữ số"
          className="min-h-[56px] rounded-2xl border-2 border-amber-200 bg-amber-50 text-lg font-bold text-amber-900 shadow-sm transition active:translate-y-0.5 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          ⌫ Xóa
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onDigit("0")}
          className="min-h-[56px] rounded-2xl border-2 border-slate-200 bg-white text-2xl font-bold text-slate-900 shadow-sm transition active:translate-y-0.5 hover:border-sky-300 hover:bg-sky-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          0
        </button>

        <button
          type="button"
          disabled={disabled || value.length === 0}
          onClick={onSubmit}
          className="min-h-[56px] rounded-2xl bg-sky-600 text-lg font-bold text-white shadow-sm transition active:translate-y-0.5 hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitLabel}
        </button>
      </div>
    </div>
  );
}
