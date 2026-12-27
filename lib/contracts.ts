import type { ErrorCode } from "./errors";
import type { Role } from "./services/auth";

export type { ErrorCode, Role };

export type ApiErrorResponse = {
  error: {
    code: ErrorCode;
    message: string;
  };
};

// ===== Question & Practice contracts (extensible by `type`, SRS 11 / NFR-07) =====

export type MathQuestionType = "numeric" | "quotient_remainder";
export type QuestionType = MathQuestionType | (string & {});

export type NumericQuestionPayload = {
  text: string;
  label?: string;
};

export type QuotientRemainderPayload = {
  text: string;
  dividend: number;
  divisor: number;
};

export type NumericAnswer = {
  value: number;
};

export type QuotientRemainderAnswer = {
  quotient: number;
  remainder: number;
};

export type QuestionPayload = NumericQuestionPayload | QuotientRemainderPayload | Record<string, unknown>;
export type QuestionAnswer = NumericAnswer | QuotientRemainderAnswer | Record<string, unknown>;

export type SessionQuestionView = {
  id: string;
  position: number;
  type: QuestionType;
  payload: QuestionPayload;
  attempts: number;
  resolved: boolean;
  // Only populated after attempt 1 fails (so reload preserves hint) or once resolved.
  hint?: string;
  isCorrectFirstTry?: boolean;
  correctAnswer?: QuestionAnswer;
};

export type CreateOrResumeSessionResponse = {
  sessionId: string;
  skillCode: string;
  skillName: string;
  questions: SessionQuestionView[];
};

export type SubmitAnswerRequest = {
  questionId: string;
  answer: QuestionAnswer;
};

export type SubmitAnswerResponse = {
  correct: boolean;
  attempts: number;
  resolved: boolean;
  hint?: string;
  correctAnswer?: QuestionAnswer;
};

export type FinishSessionResponse = {
  correctFirstTry: number;
  stars: 1 | 2 | 3;
  pointsRaw: number;
  pointsAwarded: number;
  todayPoints: number;
  balance: number;
};

// ===== Auth contracts =====

export type LoginRequest = {
  email: string;
  password: string;
};

export type StudentLoginRequest = {
  classCode: string;
  username: string;
  pin: string;
};

export type DemoLoginRequest = {
  as: Role;
};

export type AuthRoleResponse = {
  role: Role;
};

// ===== Class & Student contracts =====

export type CreateClassRequest = {
  name: string;
  grade: number;
  schoolYear: string;
};

export type CreateClassResponse = {
  id: string;
  classCode: string;
};

export type CreateStudentsRequest = {
  names: string[];
};

export type CreatedStudentCard = {
  enrollmentId: string;
  fullName: string;
  username: string;
  pin: string;
  inviteCode: string;
  classCode: string;
  className: string;
};

export type CreateStudentsResponse = {
  students: CreatedStudentCard[];
};

export type UpdateEnrollmentRequest = {
  fullName?: string;
  active?: boolean;
};

export type ResetPinResponse = {
  pin: string;
};

// ===== Reward & Redemption contracts (SRS 5.2) =====

export type RedemptionStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "cancelled"
  | "delivered";

export type PointTransactionType = "practice" | "redeem_hold" | "redeem_refund";

export const ALLOWED_REDEMPTION_TRANSITIONS: Record<
  RedemptionStatus,
  readonly RedemptionStatus[]
> = {
  pending: ["approved", "rejected", "cancelled"],
  approved: ["delivered"],
  rejected: [],
  cancelled: [],
  delivered: [],
};

export function canTransitionRedemption(
  from: RedemptionStatus,
  to: RedemptionStatus,
): boolean {
  return ALLOWED_REDEMPTION_TRANSITIONS[from].includes(to);
}

export type CreateRewardRequest = {
  title: string;
  description?: string | null;
  icon: string;
  cost: number;
  stock: number;
};

export type CreateRewardResponse = {
  id: string;
};

export type UpdateRewardRequest = Partial<CreateRewardRequest> & {
  active?: boolean;
};

export type CreateRedemptionRequest = {
  rewardId: string;
};

export type CreateRedemptionResponse = {
  id: string;
  balance: number;
};

export type RejectRedemptionRequest = {
  reason: string;
};

// ===== Shared display constants =====

export const DAILY_PRACTICE_CAP = 30;
export const QUESTIONS_PER_SESSION = 10;
export const MAX_QUESTION_ATTEMPTS = 2;
export const MAX_IMPORT_STUDENTS = 60;
export const MAX_IMPORT_FILE_BYTES = 1024 * 1024; // 1 MB
export const SAFE_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const REDEMPTION_STATUS_LABELS: Record<RedemptionStatus, string> = {
  pending: "Chờ duyệt",
  approved: "Đã duyệt",
  rejected: "Từ chối",
  cancelled: "Đã hủy",
  delivered: "Đã trao quà",
};
