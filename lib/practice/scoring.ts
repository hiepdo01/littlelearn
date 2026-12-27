import { DAILY_PRACTICE_CAP } from "@/lib/contracts";
import type { ScoringResult } from "./types";

/**
 * Pure scoring formula from SRS 5.1 (BR-01, BR-02, BR-03).
 */
export function calculateSessionScore(
  correctFirstTry: number,
  earnedToday: number,
): ScoringResult {
  const c = Math.max(0, Math.trunc(correctFirstTry));
  const today = Math.max(0, Math.trunc(earnedToday));

  const pointsRaw = c + (c >= 5 ? 2 : 0);
  const pointsAwarded = Math.min(pointsRaw, Math.max(0, DAILY_PRACTICE_CAP - today));
  const stars: 1 | 2 | 3 = c >= 9 ? 3 : c >= 5 ? 2 : 1;

  return {
    correctFirstTry: c,
    pointsRaw,
    pointsAwarded,
    stars,
  };
}
