import { QUESTIONS_PER_SESSION } from "@/lib/contracts";
import { AppError } from "@/lib/errors";
import {
  countAddCarries,
  countSubBorrows,
  formatMathNumber,
} from "./format";
import type { GeneratedQuestion, Rng } from "./types";

function randInt(min: number, max: number, rng: Rng): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function generateAddQuestion(rng: Rng): GeneratedQuestion {
  for (let i = 0; i < 500; i += 1) {
    const a = randInt(100, 9999, rng);
    const b = randInt(100, 9999, rng);
    const carries = countAddCarries(a, b);
    if (carries === 1 || carries === 2) {
      return {
        type: "numeric",
        payload: { text: `${formatMathNumber(a)} + ${formatMathNumber(b)}` },
        answer: { value: a + b },
      };
    }
  }
  throw new Error("Could not generate g3-add question within attempt budget");
}

function generateSubQuestion(rng: Rng): GeneratedQuestion {
  for (let i = 0; i < 500; i += 1) {
    const a = randInt(200, 9999, rng);
    const b = randInt(100, a - 1, rng);
    const borrows = countSubBorrows(a, b);
    if (borrows === 1 || borrows === 2) {
      return {
        type: "numeric",
        payload: { text: `${formatMathNumber(a)} − ${formatMathNumber(b)}` },
        answer: { value: a - b },
      };
    }
  }
  throw new Error("Could not generate g3-sub question within attempt budget");
}

function generateMulTableQuestion(rng: Rng): GeneratedQuestion {
  const a = randInt(2, 9, rng);
  const b = randInt(2, 10, rng);
  return {
    type: "numeric",
    payload: { text: `${a} × ${b}` },
    answer: { value: a * b },
  };
}

function generateDivTableQuestion(rng: Rng): GeneratedQuestion {
  const d = randInt(2, 9, rng);
  const q = randInt(2, 10, rng);
  const n = d * q;
  return {
    type: "numeric",
    payload: { text: `${n} : ${d}` },
    answer: { value: q },
  };
}

function generateMul1DigitQuestion(rng: Rng): GeneratedQuestion {
  const a = randInt(12, 999, rng);
  const b = randInt(2, 9, rng);
  return {
    type: "numeric",
    payload: { text: `${formatMathNumber(a)} × ${b}` },
    answer: { value: a * b },
  };
}

const generatorRegistry = new Map<string, (rng: Rng) => GeneratedQuestion>([
  ["g3-add", generateAddQuestion],
  ["g3-sub", generateSubQuestion],
  ["g3-mul-table", generateMulTableQuestion],
  ["g3-div-table", generateDivTableQuestion],
  ["g3-mul-1digit", generateMul1DigitQuestion],
]);

export function hasQuestionGenerator(skillCode: string): boolean {
  return generatorRegistry.has(skillCode);
}

export function generateQuestions(
  skillCode: string,
  count: number = QUESTIONS_PER_SESSION,
  rng: Rng = Math.random,
): GeneratedQuestion[] {
  const generator = generatorRegistry.get(skillCode);
  if (!generator) {
    throw new AppError("UNKNOWN_SKILL", "Không tìm thấy kỹ năng luyện tập.", 404);
  }

  const seen = new Set<string>();
  const results: GeneratedQuestion[] = [];
  const maxAttempts = count * 100;

  for (let attempt = 0; attempt < maxAttempts && results.length < count; attempt += 1) {
    const question = generator(rng);
    const key = String((question.payload as { text?: unknown }).text ?? "");
    if (!key || seen.has(key)) {
      continue;
    }
    seen.add(key);
    results.push(question);
  }

  if (results.length !== count) {
    throw new Error(`Failed to generate ${count} unique questions for ${skillCode}`);
  }

  return results;
}
