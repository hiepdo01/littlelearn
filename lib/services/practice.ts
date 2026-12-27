import { and, asc, eq, isNull, sql } from "drizzle-orm";
import type {
  CreateOrResumeSessionResponse,
  FinishSessionResponse,
  QuestionAnswer,
  SessionQuestionView,
  SubmitAnswerResponse,
} from "@/lib/contracts";
import { MAX_QUESTION_ATTEMPTS, QUESTIONS_PER_SESSION } from "@/lib/contracts";
import { getDb, type Database } from "@/lib/db/client";
import {
  pointTransactions,
  practiceSessions,
  questions,
  skills,
} from "@/lib/db/schema";
import { AppError } from "@/lib/errors";
import { generateQuestions, hasQuestionGenerator } from "@/lib/practice/generators";
import { gradeQuestion } from "@/lib/practice/graders";
import { getHintForQuestion } from "@/lib/practice/hints";
import { calculateSessionScore } from "@/lib/practice/scoring";
import type { StudentActor } from "@/lib/services/auth";
import { vnDate } from "@/lib/time";
import { isUuid } from "@/lib/validators/practice";

type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];

function isPgUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const direct = (error as { code?: unknown }).code;
  if (direct === "23505") return true;
  const cause = (error as { cause?: unknown }).cause;
  if (cause && typeof cause === "object") {
    return (cause as { code?: unknown }).code === "23505";
  }
  return false;
}

export async function getEnrollmentPointTotals(
  executor: Database | Tx,
  enrollmentId: string,
  localDate: string,
): Promise<{ balance: number; todayPoints: number }> {
  const [balanceRow] = await executor
    .select({
      total: sql<number>`COALESCE(SUM(${pointTransactions.amount}), 0)::int`,
    })
    .from(pointTransactions)
    .where(eq(pointTransactions.enrollmentId, enrollmentId));

  const [todayRow] = await executor
    .select({
      total: sql<number>`COALESCE(SUM(${pointTransactions.amount}), 0)::int`,
    })
    .from(pointTransactions)
    .where(
      and(
        eq(pointTransactions.enrollmentId, enrollmentId),
        eq(pointTransactions.type, "practice"),
        eq(pointTransactions.localDate, localDate),
      ),
    );

  return {
    balance: balanceRow?.total ?? 0,
    todayPoints: todayRow?.total ?? 0,
  };
}

export type StudentSkillCard = {
  code: string;
  name: string;
  sortOrder: number;
  hasOpenSession: boolean;
  available: boolean;
};

export async function getStudentHomeData(student: StudentActor): Promise<{
  balance: number;
  todayPoints: number;
  skills: StudentSkillCard[];
}> {
  const db = getDb();
  const today = vnDate();

  const [{ balance, todayPoints }, gradeSkills, openSessions] =
    await Promise.all([
      getEnrollmentPointTotals(db, student.enrollmentId, today),
      db
        .select({
          code: skills.code,
          name: skills.name,
          sortOrder: skills.sortOrder,
        })
        .from(skills)
        .where(eq(skills.grade, student.grade))
        .orderBy(asc(skills.sortOrder)),
      db
        .select({ skillCode: practiceSessions.skillCode })
        .from(practiceSessions)
        .where(
          and(
            eq(practiceSessions.enrollmentId, student.enrollmentId),
            eq(practiceSessions.localDate, today),
            isNull(practiceSessions.finishedAt),
          ),
        ),
    ]);

  const openSet = new Set(openSessions.map((s) => s.skillCode));

  return {
    balance,
    todayPoints,
    skills: gradeSkills.map((skill) => ({
      ...skill,
      hasOpenSession: openSet.has(skill.code),
      available: hasQuestionGenerator(skill.code),
    })),
  };
}

async function loadSessionView(
  sessionId: string,
  skillCode: string,
  skillName: string,
): Promise<CreateOrResumeSessionResponse> {
  const db = getDb();
  const rows = await db
    .select({
      id: questions.id,
      position: questions.position,
      type: questions.type,
      payload: questions.payload,
      answer: questions.answer,
      attempts: questions.attempts,
      isCorrectFirstTry: questions.isCorrectFirstTry,
      resolvedAt: questions.resolvedAt,
    })
    .from(questions)
    .where(eq(questions.sessionId, sessionId))
    .orderBy(asc(questions.position));

  const views: SessionQuestionView[] = rows.map((row) => {
    const resolved = row.resolvedAt !== null;
    const base: SessionQuestionView = {
      id: row.id,
      position: row.position,
      type: row.type,
      payload: row.payload,
      attempts: row.attempts,
      resolved,
    };

    // Never send answers before a question is resolved (AGENTS.md + SRS FR-11).
    if (resolved) {
      base.isCorrectFirstTry = row.isCorrectFirstTry ?? false;
      base.correctAnswer = row.answer as QuestionAnswer;
    } else if (row.attempts >= 1) {
      // Preserve hint on reload after wrong attempt 1.
      base.hint = getHintForQuestion(skillCode, row.payload);
    }

    return base;
  });

  return {
    sessionId,
    skillCode,
    skillName,
    questions: views,
  };
}

export async function createOrResumeSession(
  student: StudentActor,
  skillCode: string,
): Promise<CreateOrResumeSessionResponse> {
  const db = getDb();

  const [skill] = await db
    .select({
      code: skills.code,
      name: skills.name,
      grade: skills.grade,
    })
    .from(skills)
    .where(and(eq(skills.code, skillCode), eq(skills.grade, student.grade)))
    .limit(1);

  if (!skill || !hasQuestionGenerator(skill.code)) {
    throw new AppError("UNKNOWN_SKILL", "Không tìm thấy kỹ năng luyện tập.", 404);
  }

  const today = vnDate();

  const [existing] = await db
    .select({ id: practiceSessions.id })
    .from(practiceSessions)
    .where(
      and(
        eq(practiceSessions.enrollmentId, student.enrollmentId),
        eq(practiceSessions.skillCode, skill.code),
        eq(practiceSessions.localDate, today),
        isNull(practiceSessions.finishedAt),
      ),
    )
    .limit(1);

  if (existing) {
    return loadSessionView(existing.id, skill.code, skill.name);
  }

  const generated = generateQuestions(skill.code, QUESTIONS_PER_SESSION);

  try {
    const createdId = await db.transaction(async (tx) => {
      const [session] = await tx
        .insert(practiceSessions)
        .values({
          enrollmentId: student.enrollmentId,
          skillCode: skill.code,
          localDate: today,
        })
        .returning({ id: practiceSessions.id });

      await tx.insert(questions).values(
        generated.map((q, index) => ({
          sessionId: session.id,
          position: index + 1,
          type: q.type,
          payload: q.payload as Record<string, unknown>,
          answer: q.answer as Record<string, unknown>,
          attempts: 0,
        })),
      );

      return session.id;
    });

    return loadSessionView(createdId, skill.code, skill.name);
  } catch (error) {
    // Handle concurrent creation (e.g. React StrictMode double effect) via partial unique index.
    if (isPgUniqueViolation(error)) {
      const [winner] = await db
        .select({ id: practiceSessions.id })
        .from(practiceSessions)
        .where(
          and(
            eq(practiceSessions.enrollmentId, student.enrollmentId),
            eq(practiceSessions.skillCode, skill.code),
            eq(practiceSessions.localDate, today),
            isNull(practiceSessions.finishedAt),
          ),
        )
        .limit(1);

      if (winner) {
        return loadSessionView(winner.id, skill.code, skill.name);
      }
    }
    throw error;
  }
}

export async function submitAnswer(
  student: StudentActor,
  sessionId: string,
  questionId: string,
  submittedAnswer: unknown,
): Promise<SubmitAnswerResponse> {
  if (!isUuid(sessionId) || !isUuid(questionId)) {
    throw new AppError("NOT_FOUND", "Không tìm thấy câu hỏi.", 404);
  }

  const db = getDb();

  return db.transaction(async (tx) => {
    const [session] = await tx
      .select({
        id: practiceSessions.id,
        skillCode: practiceSessions.skillCode,
        finishedAt: practiceSessions.finishedAt,
      })
      .from(practiceSessions)
      .where(
        and(
          eq(practiceSessions.id, sessionId),
          eq(practiceSessions.enrollmentId, student.enrollmentId),
        ),
      )
      .limit(1);

    if (!session) {
      throw new AppError("NOT_FOUND", "Không tìm thấy phiên luyện tập.", 404);
    }

    if (session.finishedAt !== null) {
      throw new AppError(
        "ALREADY_RESOLVED",
        "Bài luyện tập này đã hoàn thành rồi.",
        409,
      );
    }

    const lockedResult = await tx.execute(sql`
      SELECT id, type, payload, answer, attempts, resolved_at
      FROM questions
      WHERE id = ${questionId} AND session_id = ${sessionId}
      FOR UPDATE
    `);

    const row = lockedResult.rows[0] as
      | {
          id: string;
          type: string;
          payload: Record<string, unknown>;
          answer: Record<string, unknown>;
          attempts: number;
          resolved_at: Date | string | null;
        }
      | undefined;

    if (!row) {
      throw new AppError("NOT_FOUND", "Không tìm thấy câu hỏi.", 404);
    }

    if (row.resolved_at !== null || row.attempts >= MAX_QUESTION_ATTEMPTS) {
      throw new AppError(
        "ALREADY_RESOLVED",
        "Câu hỏi này đã hoàn thành rồi.",
        409,
      );
    }

    const correct = gradeQuestion(row.type, submittedAnswer, row.answer);
    const nextAttempts = row.attempts + 1;
    const now = new Date();

    if (correct) {
      await tx
        .update(questions)
        .set({
          attempts: nextAttempts,
          isCorrectFirstTry: nextAttempts === 1,
          resolvedAt: now,
        })
        .where(eq(questions.id, row.id));

      return {
        correct: true,
        attempts: nextAttempts,
        resolved: true,
        correctAnswer: row.answer as QuestionAnswer,
      };
    }

    if (nextAttempts < MAX_QUESTION_ATTEMPTS) {
      await tx
        .update(questions)
        .set({
          attempts: nextAttempts,
          isCorrectFirstTry: false,
        })
        .where(eq(questions.id, row.id));

      return {
        correct: false,
        attempts: nextAttempts,
        resolved: false,
        hint: getHintForQuestion(session.skillCode, row.payload),
      };
    }

    await tx
      .update(questions)
      .set({
        attempts: nextAttempts,
        isCorrectFirstTry: false,
        resolvedAt: now,
      })
      .where(eq(questions.id, row.id));

    return {
      correct: false,
      attempts: nextAttempts,
      resolved: true,
      correctAnswer: row.answer as QuestionAnswer,
    };
  });
}

export async function finishSession(
  student: StudentActor,
  sessionId: string,
): Promise<FinishSessionResponse> {
  if (!isUuid(sessionId)) {
    throw new AppError("NOT_FOUND", "Không tìm thấy phiên luyện tập.", 404);
  }

  const db = getDb();

  return db.transaction(async (tx) => {
    // Lock enrollment row first so concurrent finishes cannot bypass the 30/day cap (SRS 5.1).
    const lockedEnrollment = await tx.execute(sql`
      SELECT id FROM enrollments WHERE id = ${student.enrollmentId} FOR UPDATE
    `);
    if (lockedEnrollment.rows.length === 0) {
      throw new AppError("NOT_FOUND", "Không tìm thấy học sinh.", 404);
    }

    const [session] = await tx
      .select({
        id: practiceSessions.id,
        finishedAt: practiceSessions.finishedAt,
        correctFirstTry: practiceSessions.correctFirstTry,
        pointsRaw: practiceSessions.pointsRaw,
        pointsAwarded: practiceSessions.pointsAwarded,
      })
      .from(practiceSessions)
      .where(
        and(
          eq(practiceSessions.id, sessionId),
          eq(practiceSessions.enrollmentId, student.enrollmentId),
        ),
      )
      .limit(1);

    if (!session) {
      throw new AppError("NOT_FOUND", "Không tìm thấy phiên luyện tập.", 404);
    }

    const finishLocalDate = vnDate();

    // Idempotent second call: return previously computed result without adding points.
    if (session.finishedAt !== null) {
      const c = session.correctFirstTry ?? 0;
      const pointsRaw = session.pointsRaw ?? 0;
      const pointsAwarded = session.pointsAwarded ?? 0;
      const { balance, todayPoints } = await getEnrollmentPointTotals(
        tx,
        student.enrollmentId,
        finishLocalDate,
      );
      const stars: 1 | 2 | 3 = c >= 9 ? 3 : c >= 5 ? 2 : 1;
      return {
        correctFirstTry: c,
        stars,
        pointsRaw,
        pointsAwarded,
        todayPoints,
        balance,
      };
    }

    const sessionQuestions = await tx
      .select({
        isCorrectFirstTry: questions.isCorrectFirstTry,
        resolvedAt: questions.resolvedAt,
      })
      .from(questions)
      .where(eq(questions.sessionId, session.id));

    if (
      sessionQuestions.length !== QUESTIONS_PER_SESSION ||
      sessionQuestions.some((q) => q.resolvedAt === null)
    ) {
      throw new AppError(
        "SESSION_INCOMPLETE",
        "Con cần làm hết 10 câu trước khi hoàn thành nhé.",
        409,
      );
    }

    const correctFirstTry = sessionQuestions.filter(
      (q) => q.isCorrectFirstTry === true,
    ).length;

    const beforeTotals = await getEnrollmentPointTotals(
      tx,
      student.enrollmentId,
      finishLocalDate,
    );

    const score = calculateSessionScore(correctFirstTry, beforeTotals.todayPoints);
    const now = new Date();

    await tx
      .update(practiceSessions)
      .set({
        finishedAt: now,
        correctFirstTry: score.correctFirstTry,
        pointsRaw: score.pointsRaw,
        pointsAwarded: score.pointsAwarded,
      })
      .where(eq(practiceSessions.id, session.id));

    // Only insert a ledger row when pointsAwarded > 0 (schema CHECK amount > 0).
    if (score.pointsAwarded > 0) {
      await tx.insert(pointTransactions).values({
        enrollmentId: student.enrollmentId,
        type: "practice",
        amount: score.pointsAwarded,
        sessionId: session.id,
        localDate: finishLocalDate,
        createdAt: now,
      });
    }

    return {
      correctFirstTry: score.correctFirstTry,
      stars: score.stars,
      pointsRaw: score.pointsRaw,
      pointsAwarded: score.pointsAwarded,
      todayPoints: beforeTotals.todayPoints + score.pointsAwarded,
      balance: beforeTotals.balance + score.pointsAwarded,
    };
  });
}
