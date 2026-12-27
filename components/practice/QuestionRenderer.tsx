"use client";

import type { QuestionAnswer, SessionQuestionView } from "@/lib/contracts";
import { formatMathNumber } from "@/lib/practice/format";

export function formatCorrectAnswer(
  type: string,
  answer: QuestionAnswer | undefined,
): string {
  if (!answer) return "";
  if (type === "numeric") {
    const value = (answer as { value?: unknown }).value;
    return typeof value === "number" ? formatMathNumber(value) : "";
  }
  if (type === "quotient_remainder") {
    const q = (answer as { quotient?: unknown }).quotient;
    const r = (answer as { remainder?: unknown }).remainder;
    if (typeof q === "number" && typeof r === "number") {
      return `${formatMathNumber(q)} dư ${formatMathNumber(r)}`;
    }
  }
  return "";
}

type QuestionPromptProps = {
  question: SessionQuestionView;
};

/**
 * Display registry keyed by `question.type` so new types (SRS 11 / NFR-07)
 * can plug in without modifying the session runner or scoring flow.
 */
export function QuestionPrompt({ question }: QuestionPromptProps) {
  switch (question.type) {
    case "numeric":
    case "quotient_remainder": {
      const text = String((question.payload as { text?: unknown }).text ?? "");
      return (
        <div className="text-center">
          <p className="text-lg font-medium text-slate-600">
            {question.type === "quotient_remainder"
              ? "Tính thương và số dư:"
              : "Con tính phép tính này nhé:"}
          </p>
          <p
            className="mt-3 text-4xl font-extrabold tracking-wide text-slate-900 sm:text-5xl"
            aria-label={`Phép tính ${text}`}
          >
            {text} = ?
          </p>
        </div>
      );
    }
    default:
      return (
        <p className="text-center text-lg font-medium text-slate-700">
          Loại câu hỏi này chưa được hỗ trợ hiển thị.
        </p>
      );
  }
}
