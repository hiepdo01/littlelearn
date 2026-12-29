import { and, asc, desc, eq, sql } from "drizzle-orm";
import {
  canTransitionRedemption,
  type RedemptionStatus,
} from "@/lib/contracts";
import { getDb, type Database } from "@/lib/db/client";
import {
  classes,
  enrollments,
  pointTransactions,
  redemptions,
  rewards,
  students,
} from "@/lib/db/schema";
import { AppError } from "@/lib/errors";
import type { StudentActor, TeacherActor } from "@/lib/services/auth";
import { assertTeacherOwnsClass } from "@/lib/services/teacher";
import { vnDate } from "@/lib/time";
import { isUuid } from "@/lib/validators/practice";

type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];

function isPgUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  if ((error as { code?: unknown }).code === "23505") return true;
  const cause = (error as { cause?: unknown }).cause;
  return Boolean(
    cause &&
      typeof cause === "object" &&
      (cause as { code?: unknown }).code === "23505",
  );
}

async function getBalance(tx: Database | Tx, enrollmentId: string): Promise<number> {
  const [row] = await tx
    .select({
      total: sql<number>`COALESCE(SUM(${pointTransactions.amount}), 0)::int`,
    })
    .from(pointTransactions)
    .where(eq(pointTransactions.enrollmentId, enrollmentId));
  return row?.total ?? 0;
}

export type StudentRewardView = {
  id: string;
  title: string;
  description: string | null;
  icon: string;
  cost: number;
  stock: number;
  hasPending: boolean;
};

export type StudentRedemptionView = {
  id: string;
  rewardId: string;
  rewardTitle: string;
  rewardIcon: string;
  cost: number;
  status: RedemptionStatus;
  rejectReason: string | null;
  createdAt: string;
};

export async function getStudentRewardsData(student: StudentActor): Promise<{
  balance: number;
  rewards: StudentRewardView[];
  redemptions: StudentRedemptionView[];
}> {
  const db = getDb();

  const [balance, rewardRows, redemptionRows] = await Promise.all([
    getBalance(db, student.enrollmentId),
    db
      .select({
        id: rewards.id,
        title: rewards.title,
        description: rewards.description,
        icon: rewards.icon,
        cost: rewards.cost,
        stock: rewards.stock,
      })
      .from(rewards)
      .where(and(eq(rewards.classId, student.classId), eq(rewards.active, true)))
      .orderBy(asc(rewards.cost), asc(rewards.title)),
    db
      .select({
        id: redemptions.id,
        rewardId: redemptions.rewardId,
        rewardTitle: rewards.title,
        rewardIcon: rewards.icon,
        cost: redemptions.cost,
        status: redemptions.status,
        rejectReason: redemptions.rejectReason,
        createdAt: redemptions.createdAt,
      })
      .from(redemptions)
      .innerJoin(rewards, eq(redemptions.rewardId, rewards.id))
      .where(eq(redemptions.enrollmentId, student.enrollmentId))
      .orderBy(desc(redemptions.createdAt)),
  ]);

  const pendingRewardIds = new Set(
    redemptionRows.filter((r) => r.status === "pending").map((r) => r.rewardId),
  );

  return {
    balance,
    rewards: rewardRows.map((r) => ({
      ...r,
      hasPending: pendingRewardIds.has(r.id),
    })),
    redemptions: redemptionRows.map((r) => ({
      ...r,
      status: r.status as RedemptionStatus,
      createdAt: r.createdAt.toISOString(),
    })),
  };
}

/**
 * Creates a redemption in a single transaction with fixed lock order:
 * enrollments -> rewards -> redemptions (BR-06, BR-12, SRS 5.2).
 */
export async function createRedemption(
  student: StudentActor,
  rewardId: string,
): Promise<{ id: string; balance: number }> {
  if (!isUuid(rewardId)) {
    throw new AppError("NOT_FOUND", "Không tìm thấy món quà.", 404);
  }

  const db = getDb();

  try {
    return await db.transaction(async (tx) => {
      await tx.execute(
        sql`SELECT id FROM enrollments WHERE id = ${student.enrollmentId} FOR UPDATE`,
      );

      const lockedReward = await tx.execute(sql`
        SELECT id, class_id, cost, stock, active
        FROM rewards
        WHERE id = ${rewardId}
        FOR UPDATE
      `);

      const reward = lockedReward.rows[0] as
        | {
            id: string;
            class_id: string;
            cost: number;
            stock: number;
            active: boolean;
          }
        | undefined;

      if (!reward || !reward.active || reward.class_id !== student.classId) {
        throw new AppError("NOT_FOUND", "Không tìm thấy món quà.", 404);
      }

      const [existingPending] = await tx
        .select({ id: redemptions.id })
        .from(redemptions)
        .where(
          and(
            eq(redemptions.enrollmentId, student.enrollmentId),
            eq(redemptions.rewardId, reward.id),
            eq(redemptions.status, "pending"),
          ),
        )
        .limit(1);

      if (existingPending) {
        throw new AppError(
          "ALREADY_PENDING",
          "Con đã gửi yêu cầu đổi món quà này rồi, đang chờ cô duyệt nhé.",
          409,
        );
      }

      if (reward.stock <= 0) {
        throw new AppError(
          "OUT_OF_STOCK",
          "Món quà này đã hết mất rồi.",
          422,
        );
      }

      const balance = await getBalance(tx, student.enrollmentId);
      if (balance < reward.cost) {
        throw new AppError(
          "NOT_ENOUGH_POINTS",
          `Còn thiếu ${reward.cost - balance} điểm nữa nhé.`,
          422,
        );
      }

      const now = new Date();
      const [created] = await tx
        .insert(redemptions)
        .values({
          enrollmentId: student.enrollmentId,
          rewardId: reward.id,
          cost: reward.cost,
          status: "pending",
          createdAt: now,
          updatedAt: now,
        })
        .returning({ id: redemptions.id });

      await tx.insert(pointTransactions).values({
        enrollmentId: student.enrollmentId,
        type: "redeem_hold",
        amount: -reward.cost,
        redemptionId: created.id,
        localDate: vnDate(now),
        createdAt: now,
      });

      await tx
        .update(rewards)
        .set({ stock: reward.stock - 1 })
        .where(eq(rewards.id, reward.id));

      return { id: created.id, balance: balance - reward.cost };
    });
  } catch (error) {
    if (isPgUniqueViolation(error)) {
      throw new AppError(
        "ALREADY_PENDING",
        "Con đã gửi yêu cầu đổi món quà này rồi, đang chờ cô duyệt nhé.",
        409,
      );
    }
    throw error;
  }
}

export async function cancelRedemption(
  student: StudentActor,
  redemptionId: string,
): Promise<void> {
  if (!isUuid(redemptionId)) {
    throw new AppError("NOT_FOUND", "Không tìm thấy yêu cầu đổi quà.", 404);
  }

  const db = getDb();

  await db.transaction(async (tx) => {
    // Fixed lock order: enrollments -> rewards -> redemptions.
    await tx.execute(
      sql`SELECT id FROM enrollments WHERE id = ${student.enrollmentId} FOR UPDATE`,
    );

    const [lookup] = await tx
      .select({
        id: redemptions.id,
        rewardId: redemptions.rewardId,
      })
      .from(redemptions)
      .where(
        and(
          eq(redemptions.id, redemptionId),
          eq(redemptions.enrollmentId, student.enrollmentId),
        ),
      )
      .limit(1);

    if (!lookup) {
      throw new AppError("NOT_FOUND", "Không tìm thấy yêu cầu đổi quà.", 404);
    }

    await tx.execute(sql`SELECT id FROM rewards WHERE id = ${lookup.rewardId} FOR UPDATE`);

    const lockedRedemption = await tx.execute(sql`
      SELECT id, status, cost, reward_id
      FROM redemptions
      WHERE id = ${redemptionId} AND enrollment_id = ${student.enrollmentId}
      FOR UPDATE
    `);

    const row = lockedRedemption.rows[0] as
      | { id: string; status: RedemptionStatus; cost: number; reward_id: string }
      | undefined;

    if (!row) {
      throw new AppError("NOT_FOUND", "Không tìm thấy yêu cầu đổi quà.", 404);
    }

    if (!canTransitionRedemption(row.status, "cancelled")) {
      throw new AppError(
        "INVALID_STATE",
        "Yêu cầu này không thể hủy ở trạng thái hiện tại.",
        409,
      );
    }

    const now = new Date();
    await tx
      .update(redemptions)
      .set({ status: "cancelled", updatedAt: now })
      .where(eq(redemptions.id, row.id));

    await tx.insert(pointTransactions).values({
      enrollmentId: student.enrollmentId,
      type: "redeem_refund",
      amount: row.cost,
      redemptionId: row.id,
      localDate: vnDate(now),
      createdAt: now,
    });

    await tx
      .update(rewards)
      .set({ stock: sql`${rewards.stock} + 1` })
      .where(eq(rewards.id, row.reward_id));
  });
}

// ===== Teacher side (FR-18, SRS 5.2, BR-07) =====

export type TeacherRewardItem = {
  id: string;
  title: string;
  description: string | null;
  icon: string;
  cost: number;
  stock: number;
  active: boolean;
};

export type TeacherRedemptionItem = {
  id: string;
  studentName: string;
  username: string;
  rewardTitle: string;
  rewardIcon: string;
  cost: number;
  status: RedemptionStatus;
  rejectReason: string | null;
  createdAt: string;
  updatedAt: string;
};

export async function getClassRewardsData(
  teacher: TeacherActor,
  classId: string,
): Promise<{
  classInfo: { id: string; name: string; classCode: string };
  rewards: TeacherRewardItem[];
  redemptions: TeacherRedemptionItem[];
}> {
  const classInfo = await assertTeacherOwnsClass(teacher, classId);
  const db = getDb();

  const [rewardRows, redemptionRows] = await Promise.all([
    db
      .select({
        id: rewards.id,
        title: rewards.title,
        description: rewards.description,
        icon: rewards.icon,
        cost: rewards.cost,
        stock: rewards.stock,
        active: rewards.active,
      })
      .from(rewards)
      .where(eq(rewards.classId, classInfo.id))
      .orderBy(desc(rewards.active), asc(rewards.cost), asc(rewards.title)),

    db
      .select({
        id: redemptions.id,
        studentName: students.fullName,
        username: enrollments.username,
        rewardTitle: rewards.title,
        rewardIcon: rewards.icon,
        cost: redemptions.cost,
        status: redemptions.status,
        rejectReason: redemptions.rejectReason,
        createdAt: redemptions.createdAt,
        updatedAt: redemptions.updatedAt,
      })
      .from(redemptions)
      .innerJoin(enrollments, eq(redemptions.enrollmentId, enrollments.id))
      .innerJoin(students, eq(enrollments.studentId, students.id))
      .innerJoin(rewards, eq(redemptions.rewardId, rewards.id))
      .where(eq(enrollments.classId, classInfo.id))
      .orderBy(
        sql`CASE ${redemptions.status} WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END`,
        desc(redemptions.updatedAt),
      ),
  ]);

  return {
    classInfo: {
      id: classInfo.id,
      name: classInfo.name,
      classCode: classInfo.classCode,
    },
    rewards: rewardRows,
    redemptions: redemptionRows.map((r) => ({
      ...r,
      status: r.status as RedemptionStatus,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    })),
  };
}

export async function createReward(
  teacher: TeacherActor,
  classId: string,
  input: {
    title: string;
    description?: string | null;
    icon: string;
    cost: number;
    stock: number;
  },
): Promise<{ id: string }> {
  const cls = await assertTeacherOwnsClass(teacher, classId);
  const db = getDb();

  const [created] = await db
    .insert(rewards)
    .values({
      classId: cls.id,
      title: input.title,
      description: input.description ?? null,
      icon: input.icon,
      cost: input.cost,
      stock: input.stock,
      active: true,
    })
    .returning({ id: rewards.id });

  return created;
}

export async function updateReward(
  teacher: TeacherActor,
  rewardId: string,
  input: {
    title?: string;
    description?: string | null;
    icon?: string;
    cost?: number;
    stock?: number;
    active?: boolean;
  },
): Promise<void> {
  if (!isUuid(rewardId)) {
    throw new AppError("NOT_FOUND", "Không tìm thấy món quà.", 404);
  }
  const db = getDb();

  const [existing] = await db
    .select({ id: rewards.id })
    .from(rewards)
    .innerJoin(classes, eq(rewards.classId, classes.id))
    .where(and(eq(rewards.id, rewardId), eq(classes.teacherId, teacher.userId)))
    .limit(1);

  if (!existing) {
    throw new AppError("NOT_FOUND", "Không tìm thấy món quà.", 404);
  }

  const updateValues: Partial<typeof rewards.$inferInsert> = {};
  if (input.title !== undefined) updateValues.title = input.title;
  if (input.description !== undefined) updateValues.description = input.description;
  if (input.icon !== undefined) updateValues.icon = input.icon;
  if (input.cost !== undefined) updateValues.cost = input.cost;
  if (input.stock !== undefined) updateValues.stock = input.stock;
  if (input.active !== undefined) updateValues.active = input.active;

  await db.update(rewards).set(updateValues).where(eq(rewards.id, existing.id));
}

export async function transitionRedemptionAsTeacher(
  teacher: TeacherActor,
  redemptionId: string,
  targetStatus: "approved" | "rejected" | "delivered",
  rejectReason?: string,
): Promise<void> {
  if (!isUuid(redemptionId)) {
    throw new AppError("NOT_FOUND", "Không tìm thấy yêu cầu đổi quà.", 404);
  }

  const db = getDb();

  await db.transaction(async (tx) => {
    const [lookup] = await tx
      .select({
        id: redemptions.id,
        enrollmentId: redemptions.enrollmentId,
        rewardId: redemptions.rewardId,
      })
      .from(redemptions)
      .innerJoin(enrollments, eq(redemptions.enrollmentId, enrollments.id))
      .innerJoin(classes, eq(enrollments.classId, classes.id))
      .where(
        and(
          eq(redemptions.id, redemptionId),
          eq(classes.teacherId, teacher.userId),
        ),
      )
      .limit(1);

    if (!lookup) {
      throw new AppError("NOT_FOUND", "Không tìm thấy yêu cầu đổi quà.", 404);
    }

    // Fixed lock order: enrollments -> rewards -> redemptions.
    await tx.execute(
      sql`SELECT id FROM enrollments WHERE id = ${lookup.enrollmentId} FOR UPDATE`,
    );
    await tx.execute(
      sql`SELECT id FROM rewards WHERE id = ${lookup.rewardId} FOR UPDATE`,
    );

    const lockedRedemption = await tx.execute(sql`
      SELECT id, status, cost, reward_id, enrollment_id
      FROM redemptions
      WHERE id = ${redemptionId}
      FOR UPDATE
    `);

    const row = lockedRedemption.rows[0] as
      | {
          id: string;
          status: RedemptionStatus;
          cost: number;
          reward_id: string;
          enrollment_id: string;
        }
      | undefined;

    if (!row) {
      throw new AppError("NOT_FOUND", "Không tìm thấy yêu cầu đổi quà.", 404);
    }

    if (!canTransitionRedemption(row.status, targetStatus)) {
      throw new AppError(
        "INVALID_STATE",
        "Không thể chuyển trạng thái yêu cầu này.",
        409,
      );
    }

    const now = new Date();
    await tx
      .update(redemptions)
      .set({
        status: targetStatus,
        rejectReason: targetStatus === "rejected" ? (rejectReason ?? null) : null,
        updatedAt: now,
      })
      .where(eq(redemptions.id, row.id));

    if (targetStatus === "rejected") {
      await tx.insert(pointTransactions).values({
        enrollmentId: row.enrollment_id,
        type: "redeem_refund",
        amount: row.cost,
        redemptionId: row.id,
        localDate: vnDate(now),
        createdAt: now,
      });

      await tx
        .update(rewards)
        .set({ stock: sql`${rewards.stock} + 1` })
        .where(eq(rewards.id, row.reward_id));
    }
  });
}
