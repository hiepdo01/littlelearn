"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { QUESTIONS_PER_SESSION, type FinishSessionResponse } from "@/lib/contracts";
import { BeeMascot } from "@/components/mascot/BeeMascot";

type CompletionOverlayProps = {
  result: FinishSessionResponse;
  onPracticeAgain: () => void;
};

/**
 * ANI-03: Completion celebration with sequential stars, point counter,
 * optional lazy-loaded confetti (3 stars only), tap-to-skip, and reduced-motion support.
 */
export function CompletionOverlay({
  result,
  onPracticeAgain,
}: CompletionOverlayProps) {
  const prefersReducedMotion = useReducedMotion();
  const [skipped, setSkipped] = useState(false);
  const [animatedPoints, setAnimatedPoints] = useState(0);
  const [timerElapsed, setTimerElapsed] = useState(false);

  const instant = Boolean(prefersReducedMotion) || skipped;
  const shownPoints =
    instant || result.pointsAwarded === 0 ? result.pointsAwarded : animatedPoints;
  const actionsVisible = instant || timerElapsed;

  const headline =
    result.stars === 3
      ? "Xuất sắc!"
      : result.stars === 2
        ? "Làm tốt lắm!"
        : "Con đã cố gắng, luyện thêm nhé!";

  const capNote =
    result.pointsAwarded === 0 && result.pointsRaw > 0
      ? "Hôm nay con đã nhận đủ 30 điểm"
      : result.pointsAwarded > 0 && result.pointsAwarded < result.pointsRaw
        ? `+${result.pointsAwarded} điểm, đã đạt mức tối đa hôm nay`
        : null;

  // Count points up from 0 to pointsAwarded over 0.8s (skipped immediately under reduced motion / tap).
  useEffect(() => {
    if (instant || result.pointsAwarded === 0) {
      return;
    }

    const durationMs = 800;
    const startDelayMs = result.stars * 250;
    let rafId = 0;
    const delayTimer = setTimeout(() => {
      const startTime = performance.now();
      const tick = (now: number) => {
        const progress = Math.min(1, (now - startTime) / durationMs);
        setAnimatedPoints(Math.round(progress * result.pointsAwarded));
        if (progress < 1) {
          rafId = requestAnimationFrame(tick);
        }
      };
      rafId = requestAnimationFrame(tick);
    }, startDelayMs);

    return () => {
      clearTimeout(delayTimer);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [instant, result.pointsAwarded, result.stars]);

  // Ensure action buttons appear within 2 seconds max per ANI-03.
  useEffect(() => {
    if (instant) {
      return;
    }
    const timer = setTimeout(() => setTimerElapsed(true), 1200);
    return () => clearTimeout(timer);
  }, [instant]);

  // Lazy-load canvas-confetti ONLY for 3 stars and NOT reduced motion (ANI-03, ANI-04).
  useEffect(() => {
    if (result.stars !== 3 || prefersReducedMotion || skipped) {
      return;
    }

    let cancelled = false;
    let stopTimer: ReturnType<typeof setTimeout> | null = null;

    void import("canvas-confetti").then(({ default: confetti }) => {
      if (cancelled) return;
      void confetti({
        particleCount: 90,
        spread: 70,
        origin: { y: 0.6 },
        disableForReducedMotion: true,
      });
      stopTimer = setTimeout(() => {
        confetti.reset();
      }, 1500);
    });

    return () => {
      cancelled = true;
      if (stopTimer) clearTimeout(stopTimer);
    };
  }, [result.stars, prefersReducedMotion, skipped]);

  function handleSkip() {
    if (!skipped) {
      setSkipped(true);
    }
  }

  return (
    <main
      onClick={handleSkip}
      className="mx-auto flex min-h-screen w-full max-w-lg flex-col items-center justify-center px-4 py-8"
    >
      <motion.div
        initial={instant ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
        animate={instant ? { opacity: 1 } : { opacity: 1, scale: 1 }}
        transition={{ duration: instant ? 0.15 : 0.3, ease: "easeOut" }}
        className="w-full rounded-3xl border border-amber-200 bg-white p-6 text-center shadow-sm sm:p-8"
      >
        <BeeMascot size={96} mood="cheer" className="mx-auto" />
        <h1 className="mt-3 text-3xl font-extrabold text-slate-900">
          Hoàn thành!
        </h1>

        <div
          className="mt-3 flex items-center justify-center gap-2 text-4xl"
          aria-label={`${result.stars} sao`}
        >
          {Array.from({ length: result.stars }, (_, idx) => (
            <motion.span
              key={idx}
              initial={instant ? { opacity: 1 } : { scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{
                duration: instant ? 0.1 : 0.25,
                delay: instant ? 0 : idx * 0.25,
              }}
              aria-hidden="true"
            >
              ⭐
            </motion.span>
          ))}
        </div>

        <p className="mt-2 text-xl font-bold text-sky-800">{headline}</p>

        <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-4">
          <div>
            <p className="text-base text-slate-600">Đúng lần đầu</p>
            <p className="text-2xl font-extrabold text-slate-900">
              {result.correctFirstTry}/{QUESTIONS_PER_SESSION}
            </p>
          </div>
          <div>
            <p className="text-base text-slate-600">Điểm nhận được</p>
            <p className="text-2xl font-extrabold text-emerald-700">
              +{shownPoints}
            </p>
          </div>
        </div>

        <p className="mt-3 text-base text-slate-600">
          Hôm nay: <strong>{result.todayPoints}/30</strong> · Tổng điểm:{" "}
          <strong>{result.balance}</strong>
        </p>

        {capNote && (
          <p className="mt-3 rounded-2xl bg-amber-50 px-4 py-2.5 text-base font-semibold text-amber-900">
            {capNote}
          </p>
        )}

        <motion.div
          initial={{ opacity: actionsVisible ? 1 : 0 }}
          animate={{ opacity: actionsVisible ? 1 : 0 }}
          transition={{ duration: instant ? 0.1 : 0.2 }}
          className="mt-6 flex flex-col gap-3 sm:flex-row"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={onPracticeAgain}
            className="min-h-[52px] flex-1 rounded-2xl bg-sky-600 px-5 text-lg font-bold text-white transition hover:bg-sky-700"
          >
            Luyện tiếp
          </button>
          <Link
            href="/student"
            className="inline-flex min-h-[52px] flex-1 items-center justify-center rounded-2xl border border-slate-300 bg-white px-5 text-lg font-bold text-slate-800 transition hover:bg-slate-50"
          >
            Về trang chủ
          </Link>
        </motion.div>
      </motion.div>
    </main>
  );
}
