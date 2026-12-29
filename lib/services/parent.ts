import { and, asc, desc, eq, gte, isNotNull, isNull, sql } from "drizzle-orm";
import type { PointTransactionType, RedemptionStatus } from "@/lib/contracts";
import { getDb } from "@/lib/db/client";
import {
  classes,
  enrollments,
  guardianLinks,
  pointTransactions,
  practiceSessions,
  questions,
  redemptions,
  rewards,
  skills,
  students,
} from "@/lib/db/schema";
import type { ParentActor } from "@/lib/services/auth";
import { vnDateDaysAgo } from "@/lib/time";

export type ParentChildProgress = {
  enrollmentId: string;
  studentId: string;
  fullName: string;
  className: string;
  grade: number;
  balance: number;
  sessions7d: number;
  skillStats: Array<{
    skillCode: string;
    skillName: string;
    sessionsCount: number;
    correctFirstTry: number;
    totalQuestions: number;
    accuracy: number | null;
  }>;
  recentTransactions: Array<{
    id: string;
    type: PointTransactionType;
    amount: number;
    localDate: string;
    skillName: string | null;
    rewardTitle: string | null;
  }>;
  redemptions: Array<{
    id: string;
    rewardTitle: string;
    rewardIcon: string;
    cost: number;
    status: RedemptionStatus;
    rejectReason: string | null;
    createdAt: string;
  }>;
};

/**
 * Loads progress strictly for children actively linked to this parent
 * (`guardian_links.revoked_at IS NULL`, SRS FR-04 & FR-22).
 */
export async function getParentChildrenProgress(
  parent: ParentActor,
): Promise<ParentChildProgress[]> {
  const db = getDb();
  const sinceDate = vnDateDaysAgo(6, new Date());

  const linked = await db
    .select({
      enrollmentId: enrollments.id,
      studentId: students.id,
      fullName: students.fullName,
      className: classes.name,
      grade: classes.grade,
    })
    .from(guardianLinks)
    .innerJoin(students, eq(guardianLinks.studentId, students.id))
    .innerJoin(enrollments, eq(enrollments.studentId, students.id))
    .innerJoin(classes, eq(enrollments.classId, classes.id))
    .where(
      and(
        eq(guardianLinks.parentId, parent.userId),
        isNull(guardianLinks.revokedAt),
      ),
    )
    .orderBy(asc(students.fullName));

  const results: ParentChildProgress[] = [];

  for (const child of linked) {
    const [
      balanceRows,
      sessions7dRows,
      skillStatsRows,
      txnRows,
      redemptionRows,
    ] = await Promise.all([
      db
        .select({
          total: sql<number>`COALESCE(SUM(${pointTransactions.amount}), 0)::int`,
        })
        .from(pointTransactions)
        .where(eq(pointTransactions.enrollmentId, child.enrollmentId)),

      db
        .select({ count: sql<number>`COUNT(*)::int` })
        .from(practiceSessions)
        .where(
          and(
            eq(practiceSessions.enrollmentId, child.enrollmentId),
            isNotNull(practiceSessions.finishedAt),
            gte(practiceSessions.localDate, sinceDate),
          ),
        ),

      db
        .select({
          skillCode: skills.code,
          skillName: skills.name,
          sessionsCount: sql<number>`COUNT(DISTINCT ${practiceSessions.id})::int`,
          totalQuestions: sql<number>`COUNT(${questions.id})::int`,
          correctFirstTry: sql<number>`COALESCE(SUM(CASE WHEN ${questions.isCorrectFirstTry} = true THEN 1 ELSE 0 END), 0)::int`,
        })
        .from(practiceSessions)
        .innerJoin(skills, eq(practiceSessions.skillCode, skills.code))
        .innerJoin(questions, eq(questions.sessionId, practiceSessions.id))
        .where(
          and(
            eq(practiceSessions.enrollmentId, child.enrollmentId),
            isNotNull(practiceSessions.finishedAt),
          ),
        )
        .groupBy(skills.code, skills.name, skills.sortOrder)
        .orderBy(asc(skills.sortOrder)),

      db
        .select({
          id: pointTransactions.id,
          type: pointTransactions.type,
          amount: pointTransactions.amount,
          localDate: pointTransactions.localDate,
          skillName: skills.name,
          rewardTitle: rewards.title,
        })
        .from(pointTransactions)
        .leftJoin(
          practiceSessions,
          eq(pointTransactions.sessionId, practiceSessions.id),
        )
        .leftJoin(skills, eq(practiceSessions.skillCode, skills.code))
        .leftJoin(redemptions, eq(pointTransactions.redemptionId, redemptions.id))
        .leftJoin(rewards, eq(redemptions.rewardId, rewards.id))
        .where(eq(pointTransactions.enrollmentId, child.enrollmentId))
        .orderBy(desc(pointTransactions.createdAt))
        .limit(10),

      db
        .select({
          id: redemptions.id,
          rewardTitle: rewards.title,
          rewardIcon: rewards.icon,
          cost: redemptions.cost,
          status: redemptions.status,
          rejectReason: redemptions.rejectReason,
          createdAt: redemptions.createdAt,
        })
        .from(redemptions)
        .innerJoin(rewards, eq(redemptions.rewardId, rewards.id))
        .where(eq(redemptions.enrollmentId, child.enrollmentId))
        .orderBy(desc(redemptions.createdAt)),
    ]);

    results.push({
      ...child,
      balance: balanceRows[0]?.total ?? 0,
      sessions7d: sessions7dRows[0]?.count ?? 0,
      skillStats: skillStatsRows.map((s) => ({
        ...s,
        accuracy:
          s.totalQuestions > 0
            ? Math.round((s.correctFirstTry / s.totalQuestions) * 100)
            : null,
      })),
      recentTransactions: txnRows.map((t) => ({
        ...t,
        type: t.type as PointTransactionType,
      })),
      redemptions: redemptionRows.map((r) => ({
        ...r,
        status: r.status as RedemptionStatus,
        createdAt: r.createdAt.toISOString(),
      })),
    });
  }

  return results;
}
