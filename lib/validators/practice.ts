import { z } from "zod";

export const createSessionSchema = z.object({
  skillCode: z
    .string()
    .trim()
    .min(1, { message: "Thiếu mã kỹ năng." })
    .max(40, { message: "Mã kỹ năng không hợp lệ." }),
});

export const numericAnswerSchema = z.object({
  value: z.number({ message: "Con hãy nhập một số nhé." }).int().finite(),
});

export const quotientRemainderAnswerSchema = z.object({
  quotient: z.number().int().min(0).finite(),
  remainder: z.number().int().min(0).finite(),
});

export const submitAnswerSchema = z.object({
  questionId: z.uuid({ message: "Mã câu hỏi không hợp lệ." }),
  answer: z.union([numericAnswerSchema, quotientRemainderAnswerSchema]),
});

export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}
