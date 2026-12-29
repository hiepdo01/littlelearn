import bcrypt from "bcryptjs";
import { and, asc, desc, eq, gte, inArray, isNotNull, sql } from "drizzle-orm";
import {
  allocateUniqueUsername,
  generateClassCode,
  generateInviteCode,
  generatePin,
} from "@/lib/codes";
import type { CreatedStudentCard } from "@/lib/contracts";
import { getDb } from "@/lib/db/client";
import {
  authSessions,
  classes,
  enrollments,
  pointTransactions,
  practiceSessions,
  questions,
  redemptions,
  students,
} from "@/lib/db/schema";
import { AppError } from "@/lib/errors";
import type { TeacherActor } from "@/lib/services/auth";
import { vnDateDaysAgo } from "@/lib/time";
import { isUuid } from "@/lib/validators/practice";

const BCRYPT_ROUNDS = 10;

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

export type TeacherClassSummary = {
  id: string;
  name: string;
  grade: number;
  schoolYear: string;
  classCode: string;
  studentCount: number;
  pendingRedemptions: number;
};

export async function listTeacherClasses(
  teacher: TeacherActor,
): Promise<TeacherClassSummary[]> {
  const db = getDb();

  const rows = await db
    .select({
      id: classes.id,
      name: classes.name,
      grade: classes.grade,
      schoolYear: classes.schoolYear,
      classCode: classes.classCode,
    })
    .from(classes)
    .where(eq(classes.teacherId, teacher.userId))
    .orderBy(desc(classes.schoolYear), asc(classes.grade), asc(classes.name));

  if (rows.length === 0) return [];

  const classIds = rows.map((r) => r.id);

  const studentCounts = await db
    .select({
      classId: enrollments.classId,
      count: sql<number>`COUNT(*)::int`,
    })
    .from(enrollments)
    .where(
      and(inArray(enrollments.classId, classIds), eq(enrollments.active, true)),
    )
    .groupBy(enrollments.classId);

  const pendingCounts = await db
    .select({
      classId: enrollments.classId,
      count: sql<number>`COUNT(*)::int`,
    })
    .from(redemptions)
    .innerJoin(enrollments, eq(redemptions.enrollmentId, enrollments.id))
    .where(
      and(
        inArray(enrollments.classId, classIds),
        eq(redemptions.status, "pending"),
      ),
    )
    .groupBy(enrollments.classId);

  const scMap = new Map(studentCounts.map((r) => [r.classId, r.count]));
  const pcMap = new Map(pendingCounts.map((r) => [r.classId, r.count]));

  return rows.map((row) => ({
    ...row,
    studentCount: scMap.get(row.id) ?? 0,
    pendingRedemptions: pcMap.get(row.id) ?? 0,
  }));
}

export async function assertTeacherOwnsClass(
  teacher: TeacherActor,
  classId: string,
) {
  if (!isUuid(classId)) {
    throw new AppError("NOT_FOUND", "Không tìm thấy lớp học.", 404);
  }
  const db = getDb();
  const [cls] = await db
    .select({
      id: classes.id,
      name: classes.name,
      grade: classes.grade,
      schoolYear: classes.schoolYear,
      classCode: classes.classCode,
    })
    .from(classes)
    .where(and(eq(classes.id, classId), eq(classes.teacherId, teacher.userId)))
    .limit(1);

  if (!cls) {
    throw new AppError("NOT_FOUND", "Không tìm thấy lớp học.", 404);
  }
  return cls;
}

export async function createClass(
  teacher: TeacherActor,
  input: { name: string; grade: number; schoolYear: string },
): Promise<{ id: string; classCode: string }> {
  const db = getDb();

  // Check duplicate (teacher_id, name, school_year) upfront for a clear error.
  const [duplicate] = await db
    .select({ id: classes.id })
    .from(classes)
    .where(
      and(
        eq(classes.teacherId, teacher.userId),
        eq(classes.name, input.name),
        eq(classes.schoolYear, input.schoolYear),
      ),
    )
    .limit(1);

  if (duplicate) {
    throw new AppError(
      "DUPLICATE",
      `Lớp "${input.name}" năm học ${input.schoolYear} đã tồn tại.`,
      409,
    );
  }

  for (let attempt = 0; attempt < 10; attempt += 1) {
    const classCode = generateClassCode();
    try {
      const [created] = await db
        .insert(classes)
        .values({
          teacherId: teacher.userId,
          name: input.name,
          grade: input.grade,
          schoolYear: input.schoolYear,
          classCode,
        })
        .returning({ id: classes.id, classCode: classes.classCode });
      return created;
    } catch (error) {
      if (isPgUniqueViolation(error)) {
        // Re-check whether the collision was on (teacher, name, year) vs class_code.
        const [dupAfter] = await db
          .select({ id: classes.id })
          .from(classes)
          .where(
            and(
              eq(classes.teacherId, teacher.userId),
              eq(classes.name, input.name),
              eq(classes.schoolYear, input.schoolYear),
            ),
          )
          .limit(1);
        if (dupAfter) {
          throw new AppError(
            "DUPLICATE",
            `Lớp "${input.name}" năm học ${input.schoolYear} đã tồn tại.`,
            409,
          );
        }
        continue;
      }
      throw error;
    }
  }

  throw new AppError(
    "INTERNAL",
    "Không thể sinh mã lớp mới. Vui lòng thử lại.",
    500,
  );
}

export async function createStudentsInClass(
  teacher: TeacherActor,
  classId: string,
  names: string[],
): Promise<CreatedStudentCard[]> {
  const cls = await assertTeacherOwnsClass(teacher, classId);
  const db = getDb();

  // Pre-hash random PINs outside the transaction to keep DB lock duration short.
  const prepared = await Promise.all(
    names.map(async (fullName) => {
      const pin = generatePin();
      const pinHash = await bcrypt.hash(pin, BCRYPT_ROUNDS);
      return { fullName, pin, pinHash };
    }),
  );

  return db.transaction(async (tx) => {
    // Lock class row to serialize username allocation within the same class.
    await tx.execute(sql`SELECT id FROM classes WHERE id = ${cls.id} FOR UPDATE`);

    const existingRows = await tx
      .select({ username: enrollments.username })
      .from(enrollments)
      .where(eq(enrollments.classId, cls.id));

    const takenUsernames = new Set(existingRows.map((r) => r.username));
    const cards: CreatedStudentCard[] = [];

    for (const item of prepared) {
      const username = allocateUniqueUsername(item.fullName, takenUsernames);
      let inviteCode = generateInviteCode();

      const [student] = await tx
        .insert(students)
        .values({ fullName: item.fullName })
        .returning({ id: students.id });

      let enrollmentId = "";
      for (let attempt = 0; attempt < 5; attempt += 1) {
        try {
          const [enrollment] = await tx
            .insert(enrollments)
            .values({
              classId: cls.id,
              studentId: student.id,
              username,
              pinHash: item.pinHash,
              inviteCode,
              active: true,
            })
            .returning({ id: enrollments.id });
          enrollmentId = enrollment.id;
          break;
        } catch (error) {
          if (isPgUniqueViolation(error) && attempt < 4) {
            inviteCode = generateInviteCode();
            continue;
          }
          throw error;
        }
      }

      cards.push({
        enrollmentId,
        fullName: item.fullName,
        username,
        pin: item.pin,
        inviteCode,
        classCode: cls.classCode,
        className: cls.name,
      });
    }

    return cards;
  });
}

async function assertTeacherOwnsEnrollment(
  teacher: TeacherActor,
  enrollmentId: string,
) {
  if (!isUuid(enrollmentId)) {
    throw new AppError("NOT_FOUND", "Không tìm thấy học sinh.", 404);
  }
  const db = getDb();
  const [row] = await db
    .select({
      enrollmentId: enrollments.id,
      studentId: enrollments.studentId,
      classId: enrollments.classId,
      username: enrollments.username,
      active: enrollments.active,
      fullName: students.fullName,
      classCode: classes.classCode,
      className: classes.name,
    })
    .from(enrollments)
    .innerJoin(classes, eq(enrollments.classId, classes.id))
    .innerJoin(students, eq(enrollments.studentId, students.id))
    .where(
      and(
        eq(enrollments.id, enrollmentId),
        eq(classes.teacherId, teacher.userId),
      ),
    )
    .limit(1);

  if (!row) {
    throw new AppError("NOT_FOUND", "Không tìm thấy học sinh.", 404);
  }
  return row;
}

export async function updateEnrollment(
  teacher: TeacherActor,
  enrollmentId: string,
  input: { fullName?: string; active?: boolean },
): Promise<void> {
  const row = await assertTeacherOwnsEnrollment(teacher, enrollmentId);
  const db = getDb();

  await db.transaction(async (tx) => {
    if (input.fullName !== undefined) {
      await tx
        .update(students)
        .set({ fullName: input.fullName })
        .where(eq(students.id, row.studentId));
    }

    if (input.active !== undefined) {
      await tx
        .update(enrollments)
        .set({ active: input.active })
        .where(eq(enrollments.id, row.enrollmentId));

      // Immediately revoke active login sessions when student is deactivated (FR-08 / T00).
      if (!input.active) {
        await tx
          .delete(authSessions)
          .where(eq(authSessions.enrollmentId, row.enrollmentId));
      }
    }
  });
}

export async function resetEnrollmentPin(
  teacher: TeacherActor,
  enrollmentId: string,
): Promise<{ pin: string }> {
  const row = await assertTeacherOwnsEnrollment(teacher, enrollmentId);
  const pin = generatePin();
  const pinHash = await bcrypt.hash(pin, BCRYPT_ROUNDS);
  const db = getDb();

  // Reset lockout state along with PIN reissue (SRS FR-08 / T00).
  await db
    .update(enrollments)
    .set({
      pinHash,
      failedAttempts: 0,
      lockedUntil: null,
    })
    .where(eq(enrollments.id, row.enrollmentId));

  return { pin };
}

export type ClassReportRow = {
  enrollmentId: string;
  fullName: string;
  username: string;
  inviteCode: string;
  active: boolean;
  balance: number;
  sessions7d: number;
  correctFirstTry7d: number;
  totalQuestions7d: number;
  accuracy7d: number | null; // null => render "—"
  lastPracticeDate: string | null; // YYYY-MM-DD or null => "—"
  inactive7d: boolean;
};

export async function getClassReport(
  teacher: TeacherActor,
  classId: string,
): Promise<{
  classInfo: {
    id: string;
    name: string;
    grade: number;
    schoolYear: string;
    classCode: string;
  };
  existingNames: string[];
  students: ClassReportRow[];
}> {
  const classInfo = await assertTeacherOwnsClass(teacher, classId);
  const db = getDb();
  const sinceDate = vnDateDaysAgo(6, new Date()); // inclusive 7-day window including today (vnDate)

  const roster = await db
    .select({
      enrollmentId: enrollments.id,
      fullName: students.fullName,
      username: enrollments.username,
      inviteCode: enrollments.inviteCode,
      active: enrollments.active,
    })
    .from(enrollments)
    .innerJoin(students, eq(enrollments.studentId, students.id))
    .where(eq(enrollments.classId, classInfo.id))
    .orderBy(desc(enrollments.active), asc(students.fullName));

  if (roster.length === 0) {
    return { classInfo, existingNames: [], students: [] };
  }

  const enrollmentIds = roster.map((r) => r.enrollmentId);

  const [balances, lastDates, completed7dSessions, accuracy7dRows] =
    await Promise.all([
      db
        .select({
          enrollmentId: pointTransactions.enrollmentId,
          balance: sql<number>`COALESCE(SUM(${pointTransactions.amount}), 0)::int`,
        })
        .from(pointTransactions)
        .where(inArray(pointTransactions.enrollmentId, enrollmentIds))
        .groupBy(pointTransactions.enrollmentId),

      db
        .select({
          enrollmentId: practiceSessions.enrollmentId,
          lastDate: sql<string>`MAX(${practiceSessions.localDate})::text`,
        })
        .from(practiceSessions)
        .where(
          and(
            inArray(practiceSessions.enrollmentId, enrollmentIds),
            isNotNull(practiceSessions.finishedAt),
          ),
        )
        .groupBy(practiceSessions.enrollmentId),

      db
        .select({
          enrollmentId: practiceSessions.enrollmentId,
          sessions7d: sql<number>`COUNT(*)::int`,
        })
        .from(practiceSessions)
        .where(
          and(
            inArray(practiceSessions.enrollmentId, enrollmentIds),
            isNotNull(practiceSessions.finishedAt),
            gte(practiceSessions.localDate, sinceDate),
          ),
        )
        .groupBy(practiceSessions.enrollmentId),

      db
        .select({
          enrollmentId: practiceSessions.enrollmentId,
          totalQuestions: sql<number>`COUNT(${questions.id})::int`,
          correctFirstTry: sql<number>`COALESCE(SUM(CASE WHEN ${questions.isCorrectFirstTry} = true THEN 1 ELSE 0 END), 0)::int`,
        })
        .from(practiceSessions)
        .innerJoin(questions, eq(questions.sessionId, practiceSessions.id))
        .where(
          and(
            inArray(practiceSessions.enrollmentId, enrollmentIds),
            isNotNull(practiceSessions.finishedAt),
            gte(practiceSessions.localDate, sinceDate),
          ),
        )
        .groupBy(practiceSessions.enrollmentId),
    ]);

  const balanceMap = new Map(balances.map((r) => [r.enrollmentId, r.balance]));
  const lastDateMap = new Map(lastDates.map((r) => [r.enrollmentId, r.lastDate]));
  const sessions7dMap = new Map(
    completed7dSessions.map((r) => [r.enrollmentId, r.sessions7d]),
  );
  const accMap = new Map(accuracy7dRows.map((r) => [r.enrollmentId, r]));

  const reportRows: ClassReportRow[] = roster.map((row) => {
    const sessions7d = sessions7dMap.get(row.enrollmentId) ?? 0;
    const acc = accMap.get(row.enrollmentId);
    const totalQ = acc?.totalQuestions ?? 0;
    const correctQ = acc?.correctFirstTry ?? 0;

    return {
      ...row,
      balance: balanceMap.get(row.enrollmentId) ?? 0,
      sessions7d,
      correctFirstTry7d: correctQ,
      totalQuestions7d: totalQ,
      accuracy7d: totalQ > 0 ? Math.round((correctQ / totalQ) * 100) : null,
      lastPracticeDate: lastDateMap.get(row.enrollmentId) ?? null,
      inactive7d: sessions7d === 0,
    };
  });

  return {
    classInfo,
    existingNames: roster.map((r) => r.fullName),
    students: reportRows,
  };
}
