"use client";

import { useEffect } from "react";
import { motion, useReducedMotion } from "motion/react";
import { BeeMascot } from "@/components/mascot/BeeMascot";

type SessionIntroProps = {
  skillName: string;
  loading: boolean;
  onComplete: () => void;
};

/**
 * ANI-01: max 1.5s intro overlay running in parallel with POST /api/sessions.
 * Tap or press Enter to skip; respects prefers-reduced-motion (0.15s fade).
 */
export function SessionIntro({
  skillName,
  loading,
  onComplete,
}: SessionIntroProps) {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const duration = prefersReducedMotion ? 150 : 1500;
    const timer = setTimeout(onComplete, duration);
    return () => clearTimeout(timer);
  }, [prefersReducedMotion, onComplete]);

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onComplete();
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onComplete]);

  return (
    <motion.div
      role="dialog"
      aria-label={`Bắt đầu luyện ${skillName}`}
      onClick={onComplete}
      initial={
        prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.92 }
      }
      animate={
        prefersReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }
      }
      exit={{ opacity: 0 }}
      transition={{
        duration: prefersReducedMotion ? 0.15 : 0.3,
        ease: "easeOut",
      }}
      className="fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center bg-gradient-to-b from-amber-100 via-sky-50 to-white px-6 text-center"
    >
      <motion.div
        initial={prefersReducedMotion ? { opacity: 0 } : { y: 24, scale: 0.8, opacity: 0 }}
        animate={
          prefersReducedMotion
            ? { opacity: 1 }
            : { y: [24, -10, 0], scale: [0.8, 1.06, 1], opacity: 1 }
        }
        transition={{
          duration: prefersReducedMotion ? 0.15 : 0.7,
          ease: "easeOut",
        }}
      >
        <BeeMascot size={120} mood="cheer" />
      </motion.div>

      <motion.h2
        initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: prefersReducedMotion ? 0.15 : 0.35,
          delay: prefersReducedMotion ? 0 : 0.2,
        }}
        className="mt-5 text-3xl font-extrabold text-slate-900 sm:text-4xl"
      >
        Cùng luyện {skillName}!
      </motion.h2>

      <p className="mt-3 text-lg font-medium text-slate-600">
        {loading ? "Chờ một chút nhé…" : "Chạm màn hình hoặc nhấn Enter để vào ngay"}
      </p>
    </motion.div>
  );
}
