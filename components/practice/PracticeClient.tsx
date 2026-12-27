"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type {
  CreateOrResumeSessionResponse,
  FinishSessionResponse,
  SessionQuestionView,
  SubmitAnswerResponse,
} from "@/lib/contracts";
import { QUESTIONS_PER_SESSION } from "@/lib/contracts";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { BeeMascot } from "@/components/mascot/BeeMascot";
import { NumericKeypad } from "@/components/ui/NumericKeypad";
import { formatCorrectAnswer, QuestionPrompt } from "./QuestionRenderer";

type PracticeClientProps = {
  skillCode: string;
  skillName: string;
};

type FeedbackState =
  | { kind: "none" }
  | { kind: "correct" }
  | { kind: "retry"; hint: string }
  | { kind: "revealed"; correctText: string };

type ErrorState = {
  message: string;
};

const MAX_INPUT_DIGITS = 7;

export function PracticeClient({ skillCode, skillName }: PracticeClientProps) {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<SessionQuestionView[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [inputValue, setInputValue] = useState("");
  const [feedback, setFeedback] = useState<FeedbackState>({ kind: "none" });
  const [loadingSession, setLoadingSession] = useState(true);
  const [loadError, setLoadError] = useState<ErrorState | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [finishing, setFinishing] = useState(false);
  const [finishResult, setFinishResult] = useState<FinishSessionResponse | null>(
    null,
  );
  const [finishError, setFinishError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentQuestion = questions[currentIndex] ?? null;

  const callFinish = useCallback(async (targetSessionId: string) => {
    setFinishing(true);
    setFinishError(null);
    try {
      const response = await fetch(`/api/sessions/${targetSessionId}/finish`, {
        method: "POST",
      });
      const data = (await response.json()) as FinishSessionResponse & {
        error?: { message?: string };
      };
      if (!response.ok) {
        setFinishError(
          data.error?.message ?? "Chưa thể chấm bài. Con thử lại nhé.",
        );
        return;
      }
      setFinishResult(data);
    } catch {
      setFinishError("Mất kết nối mạng. Con bấm Gửi lại để chấm bài nhé.");
    } finally {
      setFinishing(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadSession() {
      setLoadingSession(true);
      setLoadError(null);
      setFinishResult(null);
      setFinishError(null);
      setSubmitError(null);
      setInputValue("");
      setFeedback({ kind: "none" });

      try {
        const response = await fetch("/api/sessions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ skillCode }),
        });
        const data = (await response.json()) as CreateOrResumeSessionResponse & {
          error?: { message?: string };
        };
        if (cancelled) return;
        if (!response.ok || !data.sessionId) {
          setLoadError({
            message:
              data.error?.message ?? "Chưa mở được bài luyện tập. Con thử lại nhé.",
          });
          setLoadingSession(false);
          return;
        }

        setSessionId(data.sessionId);
        setQuestions(data.questions);

        const nextUnresolvedIdx = data.questions.findIndex((q) => !q.resolved);
        if (nextUnresolvedIdx === -1) {
          setCurrentIndex(data.questions.length - 1);
          setLoadingSession(false);
          await callFinish(data.sessionId);
          return;
        }

        const q = data.questions[nextUnresolvedIdx];
        setCurrentIndex(nextUnresolvedIdx);
        if (q.attempts >= 1 && q.hint) {
          setFeedback({ kind: "retry", hint: q.hint });
        }
        setLoadingSession(false);
      } catch {
        if (!cancelled) {
          setLoadError({
            message: "Không có kết nối mạng. Con kiểm tra mạng rồi thử lại nhé.",
          });
          setLoadingSession(false);
        }
      }
    }

    void loadSession();
    return () => {
      cancelled = true;
      if (advanceTimerRef.current) {
        clearTimeout(advanceTimerRef.current);
      }
    };
  }, [skillCode, retryToken, callFinish]);

  const moveToNextQuestion = useCallback(
    (updatedQuestions: SessionQuestionView[]) => {
      const nextIdx = updatedQuestions.findIndex((q) => !q.resolved);
      if (nextIdx === -1) {
        if (sessionId) {
          void callFinish(sessionId);
        }
        return;
      }
      setCurrentIndex(nextIdx);
      setInputValue("");
      setSubmitError(null);
      const nextQ = updatedQuestions[nextIdx];
      if (nextQ.attempts >= 1 && nextQ.hint) {
        setFeedback({ kind: "retry", hint: nextQ.hint });
      } else {
        setFeedback({ kind: "none" });
      }
    },
    [sessionId, callFinish],
  );

  const handleDigit = useCallback(
    (digit: string) => {
      if (submitting || feedback.kind === "correct" || feedback.kind === "revealed") {
        return;
      }
      setSubmitError(null);
      setInputValue((prev) => {
        if (prev.length >= MAX_INPUT_DIGITS) return prev;
        if (prev === "0") return digit;
        return `${prev}${digit}`;
      });
    },
    [submitting, feedback.kind],
  );

  const handleDelete = useCallback(() => {
    if (submitting || feedback.kind === "correct" || feedback.kind === "revealed") {
      return;
    }
    setSubmitError(null);
    setInputValue((prev) => prev.slice(0, -1));
  }, [submitting, feedback.kind]);

  const handleSubmit = useCallback(async () => {
    if (
      !sessionId ||
      !currentQuestion ||
      submitting ||
      feedback.kind === "correct" ||
      feedback.kind === "revealed" ||
      inputValue.length === 0
    ) {
      return;
    }

    const numericVal = Number.parseInt(inputValue, 10);
    if (!Number.isFinite(numericVal)) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      const response = await fetch(`/api/sessions/${sessionId}/answers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: currentQuestion.id,
          answer: { value: numericVal },
        }),
      });
      const data = (await response.json()) as SubmitAnswerResponse & {
        error?: { message?: string };
      };

      if (!response.ok) {
        // Keep student's answer intact so they can tap "Gửi lại".
        setSubmitError(
          data.error?.message ?? "Chưa gửi được đáp án. Con bấm Gửi lại nhé.",
        );
        return;
      }

      const nextQuestions = questions.map((q) => {
        if (q.id !== currentQuestion.id) return q;
        return {
          ...q,
          attempts: data.attempts,
          resolved: data.resolved,
          hint: data.hint,
          correctAnswer: data.correctAnswer,
          isCorrectFirstTry: data.correct ? data.attempts === 1 : false,
        };
      });
      setQuestions(nextQuestions);

      if (data.correct) {
        setFeedback({ kind: "correct" });
        advanceTimerRef.current = setTimeout(() => {
          moveToNextQuestion(nextQuestions);
        }, 400);
      } else if (!data.resolved && data.hint) {
        setFeedback({ kind: "retry", hint: data.hint });
        setInputValue("");
      } else {
        setFeedback({
          kind: "revealed",
          correctText: formatCorrectAnswer(
            currentQuestion.type,
            data.correctAnswer,
          ),
        });
      }
    } catch {
      // Preserve student input on network error (FR-11 acceptance criterion).
      setSubmitError("Mất mạng rồi! Đáp án vẫn được giữ, con bấm Gửi lại nhé.");
    } finally {
      setSubmitting(false);
    }
  }, [
    sessionId,
    currentQuestion,
    submitting,
    feedback.kind,
    inputValue,
    questions,
    moveToNextQuestion,
  ]);

  // Real keyboard support (digits, Backspace, Enter) per FR-11.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (loadingSession || finishResult || loadError) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      if (feedback.kind === "revealed" && event.key === "Enter") {
        event.preventDefault();
        moveToNextQuestion(questions);
        return;
      }
      if (/^[0-9]$/.test(event.key)) {
        event.preventDefault();
        handleDigit(event.key);
      } else if (event.key === "Backspace") {
        event.preventDefault();
        handleDelete();
      } else if (event.key === "Enter") {
        event.preventDefault();
        void handleSubmit();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    loadingSession,
    finishResult,
    loadError,
    feedback.kind,
    questions,
    moveToNextQuestion,
    handleDigit,
    handleDelete,
    handleSubmit,
  ]);

  if (loadError) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-md flex-col items-center justify-center px-4">
        <div className="w-full rounded-3xl border border-orange-200 bg-white p-6 text-center shadow-sm">
          <BeeMascot size={72} mood="thinking" className="mx-auto" />
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
            Chưa mở được bài
          </h1>
          <p className="mt-2 text-lg text-slate-700">{loadError.message}</p>
          <div className="mt-6 flex flex-col gap-3">
            <button
              type="button"
              onClick={() => setRetryToken((t) => t + 1)}
              className="min-h-[52px] rounded-2xl bg-sky-600 px-5 text-lg font-bold text-white hover:bg-sky-700"
            >
              Thử lại
            </button>
            <Link
              href="/student"
              className="inline-flex min-h-[52px] items-center justify-center rounded-2xl border border-slate-300 px-5 text-lg font-bold text-slate-800 hover:bg-slate-50"
            >
              Về trang chủ
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (finishResult) {
    const headline =
      finishResult.stars === 3
        ? "Xuất sắc!"
        : finishResult.stars === 2
          ? "Làm tốt lắm!"
          : "Con đã cố gắng, luyện thêm nhé!";
    const capNote =
      finishResult.pointsAwarded === 0 && finishResult.pointsRaw > 0
        ? "Hôm nay con đã nhận đủ 30 điểm"
        : finishResult.pointsAwarded > 0 &&
            finishResult.pointsAwarded < finishResult.pointsRaw
          ? `+${finishResult.pointsAwarded} điểm, đã đạt mức tối đa hôm nay`
          : null;

    return (
      <main className="mx-auto flex min-h-screen w-full max-w-lg flex-col items-center justify-center px-4 py-8">
        <div className="w-full rounded-3xl border border-amber-200 bg-white p-6 text-center shadow-sm sm:p-8">
          <BeeMascot size={92} mood="cheer" className="mx-auto" />
          <h1 className="mt-3 text-3xl font-extrabold text-slate-900">
            Hoàn thành!
          </h1>
          <p className="mt-2 text-4xl" aria-label={`${finishResult.stars} sao`}>
            {"⭐".repeat(finishResult.stars)}
          </p>
          <p className="mt-2 text-xl font-bold text-sky-800">{headline}</p>
          <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-4">
            <div>
              <p className="text-base text-slate-600">Đúng lần đầu</p>
              <p className="text-2xl font-extrabold text-slate-900">
                {finishResult.correctFirstTry}/{QUESTIONS_PER_SESSION}
              </p>
            </div>
            <div>
              <p className="text-base text-slate-600">Điểm nhận được</p>
              <p className="text-2xl font-extrabold text-emerald-700">
                +{finishResult.pointsAwarded}
              </p>
            </div>
          </div>
          {capNote && (
            <p className="mt-3 rounded-2xl bg-amber-50 px-4 py-2.5 text-base font-semibold text-amber-900">
              {capNote}
            </p>
          )}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => setRetryToken((t) => t + 1)}
              className="min-h-[52px] flex-1 rounded-2xl bg-sky-600 px-5 text-lg font-bold text-white hover:bg-sky-700"
            >
              Luyện tiếp
            </button>
            <Link
              href="/student"
              className="inline-flex min-h-[52px] flex-1 items-center justify-center rounded-2xl border border-slate-300 bg-white px-5 text-lg font-bold text-slate-800 hover:bg-slate-50"
            >
              Về trang chủ
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-2xl px-4 py-4 sm:py-6">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/student"
          className="inline-flex min-h-[48px] items-center rounded-xl border border-slate-300 bg-white px-4 text-base font-bold text-slate-800 hover:bg-slate-50"
        >
          ← Trang chủ
        </Link>
        <LogoutButton />
      </header>

      <section className="mt-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
            {skillName}
          </h1>
          <span className="text-lg font-bold text-sky-700">
            Câu {Math.min(questions.length || QUESTIONS_PER_SESSION, currentIndex + 1)}/{QUESTIONS_PER_SESSION}
          </span>
        </div>

        <ol
          className="mt-3 grid grid-cols-10 gap-1.5"
          aria-label="Tiến độ 10 câu"
        >
          {Array.from({ length: QUESTIONS_PER_SESSION }, (_, idx) => {
            const q = questions[idx];
            const isCurrent = idx === currentIndex && !q?.resolved;
            let cls = "bg-slate-100 text-slate-500 border-slate-200";
            let symbol = String(idx + 1);
            if (q?.resolved && q.isCorrectFirstTry) {
              cls = "bg-emerald-100 text-emerald-900 border-emerald-400";
              symbol = "✓";
            } else if (q?.resolved) {
              cls = "bg-amber-100 text-amber-900 border-amber-400";
              symbol = "•";
            } else if (isCurrent) {
              cls = "bg-sky-600 text-white border-sky-700";
            }
            return (
              <li
                key={idx}
                className={`flex h-8 items-center justify-center rounded-lg border text-sm font-bold ${cls}`}
              >
                {symbol}
              </li>
            );
          })}
        </ol>

        {loadingSession || !currentQuestion ? (
          <div className="py-12 text-center">
            <BeeMascot size={72} mood="happy" className="mx-auto" />
            <p className="mt-3 text-lg font-semibold text-slate-700">
              Chờ một chút nhé…
            </p>
          </div>
        ) : finishing || finishError ? (
          <div className="py-8 text-center">
            <BeeMascot size={72} mood="cheer" className="mx-auto" />
            {finishError ? (
              <>
                <p className="mt-3 text-lg font-semibold text-orange-900">
                  {finishError}
                </p>
                <button
                  type="button"
                  onClick={() => sessionId && void callFinish(sessionId)}
                  className="mt-4 min-h-[52px] rounded-2xl bg-sky-600 px-6 text-lg font-bold text-white hover:bg-sky-700"
                >
                  Gửi lại
                </button>
              </>
            ) : (
              <p className="mt-3 text-xl font-bold text-sky-900">
                Đang chấm bài…
              </p>
            )}
          </div>
        ) : (
          <div className="mt-6">
            <QuestionPrompt question={currentQuestion} />

            <div
              className={`mx-auto mt-5 flex min-h-[64px] max-w-xs items-center justify-center rounded-2xl border-2 px-4 text-3xl font-extrabold tracking-wide ${
                feedback.kind === "correct"
                  ? "border-emerald-500 bg-emerald-50 text-emerald-900"
                  : feedback.kind === "retry"
                    ? "border-orange-400 bg-orange-50 text-orange-950"
                    : "border-sky-300 bg-slate-50 text-slate-900"
              }`}
              aria-live="polite"
            >
              {feedback.kind === "correct" ? (
                <span>✓ {inputValue} ⭐</span>
              ) : inputValue.length > 0 ? (
                <span>{inputValue}</span>
              ) : (
                <span className="text-xl font-semibold text-slate-400">
                  Nhập đáp án
                </span>
              )}
            </div>

            {feedback.kind === "retry" && (
              <div
                role="status"
                className="mt-4 rounded-2xl border border-orange-300 bg-orange-50 px-4 py-3 text-center text-lg font-semibold text-orange-950"
              >
                <span aria-hidden="true">💡 </span>
                <span>Chưa đúng rồi. Gợi ý: {feedback.hint}</span>
              </div>
            )}

            {feedback.kind === "revealed" && (
              <div
                role="status"
                className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-center"
              >
                <p className="text-lg font-bold text-amber-950">
                  Đáp án đúng là: <span className="text-2xl">{feedback.correctText}</span>
                </p>
                <button
                  type="button"
                  onClick={() => moveToNextQuestion(questions)}
                  className="mt-3 min-h-[52px] w-full max-w-xs rounded-2xl bg-sky-600 px-6 text-lg font-bold text-white hover:bg-sky-700"
                >
                  Tiếp tục →
                </button>
              </div>
            )}

            {submitError && (
              <div
                role="alert"
                className="mt-4 rounded-2xl border border-orange-300 bg-orange-50 p-3 text-center text-base font-semibold text-orange-950"
              >
                <p>{submitError}</p>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleSubmit()}
                  className="mt-2 min-h-[48px] rounded-xl bg-amber-500 px-5 text-base font-bold text-slate-950 hover:bg-amber-400"
                >
                  Gửi lại
                </button>
              </div>
            )}

            {feedback.kind !== "revealed" && (
              <div className="mt-6">
                <NumericKeypad
                  value={inputValue}
                  onDigit={handleDigit}
                  onDelete={handleDelete}
                  onSubmit={() => void handleSubmit()}
                  disabled={submitting || feedback.kind === "correct"}
                  submitLabel={submitting ? "..." : "Kiểm tra"}
                />
              </div>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
