"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import type {
  CreateOrResumeSessionResponse,
  FinishSessionResponse,
  SessionQuestionView,
  SubmitAnswerResponse,
} from "@/lib/contracts";
import { QUESTIONS_PER_SESSION } from "@/lib/contracts";
import { CompletionOverlay } from "@/components/animations/CompletionOverlay";
import { SessionIntro } from "@/components/animations/SessionIntro";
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
  | { kind: "retry"; hint: string; shakeKey: number }
  | { kind: "revealed"; correctText: string };

type ErrorState = {
  message: string;
};

const MAX_INPUT_DIGITS = 7;

export function PracticeClient({ skillCode, skillName }: PracticeClientProps) {
  const prefersReducedMotion = useReducedMotion();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<SessionQuestionView[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [inputValue, setInputValue] = useState("");
  const [feedback, setFeedback] = useState<FeedbackState>({ kind: "none" });
  const [showIntro, setShowIntro] = useState(true);
  const [loadingSession, setLoadingSession] = useState(true);
  const [loadError, setLoadError] = useState<ErrorState | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [finishing, setFinishing] = useState(false);
  const [showSlowGrading, setShowSlowGrading] = useState(false);
  const [finishResult, setFinishResult] = useState<FinishSessionResponse | null>(
    null,
  );
  const [finishError, setFinishError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentQuestion = questions[currentIndex] ?? null;

  const dismissIntro = useCallback(() => {
    setShowIntro(false);
  }, []);

  const callFinish = useCallback(async (targetSessionId: string) => {
    setFinishing(true);
    setShowSlowGrading(false);
    setFinishError(null);
    const slowTimer = setTimeout(() => setShowSlowGrading(true), 500);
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
      clearTimeout(slowTimer);
      setFinishing(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadSession() {
      setShowIntro(true);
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
          setShowIntro(false);
          setLoadingSession(false);
          return;
        }

        setSessionId(data.sessionId);
        setQuestions(data.questions);

        const nextUnresolvedIdx = data.questions.findIndex((q) => !q.resolved);
        if (nextUnresolvedIdx === -1) {
          setCurrentIndex(data.questions.length - 1);
          setShowIntro(false);
          setLoadingSession(false);
          await callFinish(data.sessionId);
          return;
        }

        const q = data.questions[nextUnresolvedIdx];
        setCurrentIndex(nextUnresolvedIdx);
        if (q.attempts >= 1 && q.hint) {
          setFeedback({ kind: "retry", hint: q.hint, shakeKey: 0 });
        }
        setLoadingSession(false);
      } catch {
        if (!cancelled) {
          setLoadError({
            message: "Không có kết nối mạng. Con kiểm tra mạng rồi thử lại nhé.",
          });
          setShowIntro(false);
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
        setFeedback({ kind: "retry", hint: nextQ.hint, shakeKey: 0 });
      } else {
        setFeedback({ kind: "none" });
      }
    },
    [sessionId, callFinish],
  );

  const handleDigit = useCallback(
    (digit: string) => {
      if (
        showIntro ||
        submitting ||
        feedback.kind === "correct" ||
        feedback.kind === "revealed"
      ) {
        return;
      }
      setSubmitError(null);
      setInputValue((prev) => {
        if (prev.length >= MAX_INPUT_DIGITS) return prev;
        if (prev === "0") return digit;
        return `${prev}${digit}`;
      });
    },
    [showIntro, submitting, feedback.kind],
  );

  const handleDelete = useCallback(() => {
    if (
      showIntro ||
      submitting ||
      feedback.kind === "correct" ||
      feedback.kind === "revealed"
    ) {
      return;
    }
    setSubmitError(null);
    setInputValue((prev) => prev.slice(0, -1));
  }, [showIntro, submitting, feedback.kind]);

  const handleSubmit = useCallback(async () => {
    if (
      showIntro ||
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
        const delay = prefersReducedMotion ? 150 : 400;
        advanceTimerRef.current = setTimeout(() => {
          moveToNextQuestion(nextQuestions);
        }, delay);
      } else if (!data.resolved && data.hint) {
        setFeedback((prev) => ({
          kind: "retry",
          hint: data.hint!,
          shakeKey: prev.kind === "retry" ? prev.shakeKey + 1 : 1,
        }));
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
      setSubmitError("Mất mạng rồi! Đáp án vẫn được giữ, con bấm Gửi lại nhé.");
    } finally {
      setSubmitting(false);
    }
  }, [
    showIntro,
    sessionId,
    currentQuestion,
    submitting,
    feedback.kind,
    inputValue,
    questions,
    prefersReducedMotion,
    moveToNextQuestion,
  ]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (showIntro || loadingSession || finishResult || loadError) return;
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
    showIntro,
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
      <MotionConfig reducedMotion="user">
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
      </MotionConfig>
    );
  }

  if (finishResult) {
    return (
      <MotionConfig reducedMotion="user">
        <CompletionOverlay
          result={finishResult}
          onPracticeAgain={() => setRetryToken((t) => t + 1)}
        />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {showIntro && (
          <SessionIntro
            skillName={skillName}
            loading={loadingSession}
            onComplete={dismissIntro}
          />
        )}
      </AnimatePresence>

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

        <section className="mt-4 overflow-hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-7">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
              {skillName}
            </h1>
            <span className="text-lg font-bold text-sky-700">
              Câu{" "}
              {Math.min(
                questions.length || QUESTIONS_PER_SESSION,
                currentIndex + 1,
              )}
              /{QUESTIONS_PER_SESSION}
            </span>
          </div>

          <ol
            className="mt-3 grid grid-cols-10 gap-1 sm:gap-1.5"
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
              <motion.div
                animate={prefersReducedMotion ? undefined : { y: [0, -8, 0] }}
                transition={{ repeat: Infinity, duration: 0.9, ease: "easeInOut" }}
                className="inline-block"
              >
                <BeeMascot size={72} mood="happy" />
              </motion.div>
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
                  {showSlowGrading ? "Đang chấm bài…" : "Sắp xong rồi…"}
                </p>
              )}
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={currentQuestion.id}
                initial={
                  prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: 24 }
                }
                animate={{ opacity: 1, x: 0 }}
                exit={
                  prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: -24 }
                }
                transition={{
                  duration: prefersReducedMotion ? 0.12 : 0.22,
                  ease: "easeOut",
                }}
                className="mt-6"
              >
                <QuestionPrompt question={currentQuestion} />

                <motion.div
                  key={feedback.kind === "retry" ? `retry-${feedback.shakeKey}` : feedback.kind}
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : feedback.kind === "retry" && feedback.shakeKey > 0
                        ? { x: [0, -8, 8, -5, 5, 0] }
                        : feedback.kind === "correct"
                          ? { scale: [1, 1.06, 1] }
                          : undefined
                  }
                  transition={{ duration: 0.28 }}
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
                </motion.div>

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
                      Đáp án đúng là:{" "}
                      <span className="text-2xl">{feedback.correctText}</span>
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
              </motion.div>
            </AnimatePresence>
          )}
        </section>
      </main>
    </MotionConfig>
  );
}
