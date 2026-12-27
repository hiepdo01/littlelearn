import { z } from "zod";
import { AppError } from "@/lib/errors";
import type { Grader } from "./types";

const numericAnswerSchema = z.object({
  value: z.number().int().finite(),
});

const quotientRemainderAnswerSchema = z.object({
  quotient: z.number().int().min(0).finite(),
  remainder: z.number().int().min(0).finite(),
});

const graderRegistry = new Map<string, Grader>();

export function registerGrader(type: string, grader: Grader): void {
  graderRegistry.set(type, grader);
}

registerGrader("numeric", {
  grade(submitted: unknown, expected: unknown): boolean {
    const parsedSubmitted = numericAnswerSchema.parse(submitted);
    const parsedExpected = numericAnswerSchema.parse(expected);
    return parsedSubmitted.value === parsedExpected.value;
  },
});

registerGrader("quotient_remainder", {
  grade(submitted: unknown, expected: unknown): boolean {
    const parsedSubmitted = quotientRemainderAnswerSchema.parse(submitted);
    const parsedExpected = quotientRemainderAnswerSchema.parse(expected);
    return (
      parsedSubmitted.quotient === parsedExpected.quotient &&
      parsedSubmitted.remainder === parsedExpected.remainder
    );
  },
});

export function gradeQuestion(
  type: string,
  submitted: unknown,
  expected: unknown,
): boolean {
  const grader = graderRegistry.get(type);
  if (!grader) {
    throw new AppError(
      "INTERNAL",
      `Chưa hỗ trợ bộ chấm cho loại câu hỏi "${type}".`,
      500,
    );
  }
  return grader.grade(submitted, expected);
}
