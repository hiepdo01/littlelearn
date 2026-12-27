import type {
  QuestionAnswer,
  QuestionPayload,
  QuestionType,
} from "@/lib/contracts";

export type Rng = () => number;

export type GeneratedQuestion = {
  type: QuestionType;
  payload: QuestionPayload;
  answer: QuestionAnswer;
};

export type Grader = {
  grade(submitted: unknown, expected: unknown): boolean;
};

export type SkillGenerator = () => GeneratedQuestion;

export type ScoringResult = {
  correctFirstTry: number;
  pointsRaw: number;
  pointsAwarded: number;
  stars: 1 | 2 | 3;
};
