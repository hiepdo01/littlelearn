import bcrypt from "bcryptjs";
import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getDb } from "@/lib/db/client";
import {
  authSessions,
  classes,
  enrollments,
  students,
  users,
} from "@/lib/db/schema";
import { AppError } from "@/lib/errors";
import {
  ADULT_SESSION_MAX_AGE_SECONDS,
  SESSION_COOKIE_NAME,
  STUDENT_SESSION_MAX_AGE_SECONDS,
  computeLockoutUpdate,
  generateSessionToken,
  hashSessionToken,
  isCurrentlyLocked,
  isDemoModeEnabled,
} from "@/lib/security";
import type {
  DemoLoginInput,
  LoginInput,
  StudentLoginInput,
} from "@/lib/validators/auth";

export type Role = "teacher" | "parent" | "student";

export type TeacherActor = {
  role: "teacher";
  userId: string;
  fullName: string;
  email: string;
};

export type ParentActor = {
  role: "parent";
  userId: string;
  fullName: string;
  email: string;
};

export type StudentActor = {
  role: "student";
  enrollmentId: string;
  studentId: string;
  classId: string;
  className: string;
  classCode: string;
  grade: number;
  fullName: string;
  username: string;
};

export type CurrentActor = TeacherActor | ParentActor | StudentActor;

export type LoginResult = {
  role: Role;
  token: string;
  maxAgeSeconds: number;
};

const STUDENT_INVALID_MESSAGE = "Chưa đúng, con xem lại thẻ nhé";
const ADULT_INVALID_MESSAGE = "Email hoặc mật khẩu chưa đúng.";
const DEMO_TEACHER_EMAIL = "giaovien@example.com";
const DEMO_PARENT_EMAIL = "phuhuynh@example.com";
const DEMO_CLASS_CODE = "LL3A26";
const DEMO_STUDENT_USERNAME = "annv";

// Precomputed valid bcrypt hash used to keep timing consistent when an account does not exist.
const DUMMY_HASH =
  "$2b$10$CwTycUXWue0Thq9StjUM0uJ8uP2rG1q0J6v0YQxk0T8fX0Y5xM2Hy";

async function createSession(params: {
  userId?: string;
  enrollmentId?: string;
  maxAgeSeconds: number;
}): Promise<string> {
  const db = getDb();
  const rawToken = generateSessionToken();
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + params.maxAgeSeconds * 1000);

  await db.insert(authSessions).values({
    tokenHash,
    userId: params.userId ?? null,
    enrollmentId: params.enrollmentId ?? null,
    expiresAt,
  });

  return rawToken;
}

export function getHomePathForRole(role: Role): string {
  switch (role) {
    case "teacher":
      return "/teacher";
    case "parent":
      return "/parent";
    case "student":
      return "/student";
  }
}

export async function loginAdult(input: LoginInput): Promise<LoginResult> {
  const db = getDb();
  const now = new Date();

  const [user] = await db
    .select({
      id: users.id,
      role: users.role,
      passwordHash: users.passwordHash,
      failedAttempts: users.failedAttempts,
      lockedUntil: users.lockedUntil,
    })
    .from(users)
    .where(eq(users.email, input.email))
    .limit(1);

  if (!user) {
    await bcrypt.compare(input.password, DUMMY_HASH);
    throw new AppError("INVALID_CREDENTIALS", ADULT_INVALID_MESSAGE, 401);
  }

  if (isCurrentlyLocked(user.lockedUntil, now)) {
    throw new AppError(
      "LOCKED",
      "Tài khoản đang tạm khóa 15 phút do nhập sai nhiều lần. Vui lòng thử lại sau.",
      423,
    );
  }

  const matched = await bcrypt.compare(input.password, user.passwordHash);
  if (!matched) {
    const effectiveAttempts =
      user.lockedUntil !== null && user.lockedUntil <= now
        ? 0
        : user.failedAttempts;
    const next = computeLockoutUpdate(effectiveAttempts, now);
    await db
      .update(users)
      .set({
        failedAttempts: next.failedAttempts,
        lockedUntil: next.lockedUntil,
      })
      .where(eq(users.id, user.id));

    if (next.lockedNow) {
      throw new AppError(
        "LOCKED",
        "Bạn đã nhập sai 5 lần liên tiếp. Tài khoản tạm khóa 15 phút.",
        423,
      );
    }
    throw new AppError("INVALID_CREDENTIALS", ADULT_INVALID_MESSAGE, 401);
  }

  if (user.failedAttempts !== 0 || user.lockedUntil !== null) {
    await db
      .update(users)
      .set({ failedAttempts: 0, lockedUntil: null })
      .where(eq(users.id, user.id));
  }

  const role = user.role === "teacher" ? "teacher" : "parent";
  const token = await createSession({
    userId: user.id,
    maxAgeSeconds: ADULT_SESSION_MAX_AGE_SECONDS,
  });

  return { role, token, maxAgeSeconds: ADULT_SESSION_MAX_AGE_SECONDS };
}

export async function loginStudent(
  input: StudentLoginInput,
): Promise<LoginResult> {
  const db = getDb();
  const now = new Date();

  const [row] = await db
    .select({
      enrollmentId: enrollments.id,
      pinHash: enrollments.pinHash,
      failedAttempts: enrollments.failedAttempts,
      lockedUntil: enrollments.lockedUntil,
    })
    .from(enrollments)
    .innerJoin(classes, eq(enrollments.classId, classes.id))
    .where(
      and(
        eq(classes.classCode, input.classCode),
        eq(enrollments.username, input.username),
        eq(enrollments.active, true),
      ),
    )
    .limit(1);

  if (!row) {
    await bcrypt.compare(input.pin, DUMMY_HASH);
    throw new AppError("INVALID_CREDENTIALS", STUDENT_INVALID_MESSAGE, 401);
  }

  if (isCurrentlyLocked(row.lockedUntil, now)) {
    throw new AppError(
      "LOCKED",
      "Tài khoản đang tạm khóa 15 phút. Con nhờ cô giáo cấp lại mã PIN nhé.",
      423,
    );
  }

  const matched = await bcrypt.compare(input.pin, row.pinHash);
  if (!matched) {
    const effectiveAttempts =
      row.lockedUntil !== null && row.lockedUntil <= now
        ? 0
        : row.failedAttempts;
    const next = computeLockoutUpdate(effectiveAttempts, now);
    await db
      .update(enrollments)
      .set({
        failedAttempts: next.failedAttempts,
        lockedUntil: next.lockedUntil,
      })
      .where(eq(enrollments.id, row.enrollmentId));

    if (next.lockedNow) {
      throw new AppError(
        "LOCKED",
        "Con đã nhập sai 5 lần. Tài khoản tạm khóa 15 phút nhé.",
        423,
      );
    }
    throw new AppError("INVALID_CREDENTIALS", STUDENT_INVALID_MESSAGE, 401);
  }

  if (row.failedAttempts !== 0 || row.lockedUntil !== null) {
    await db
      .update(enrollments)
      .set({ failedAttempts: 0, lockedUntil: null })
      .where(eq(enrollments.id, row.enrollmentId));
  }

  const token = await createSession({
    enrollmentId: row.enrollmentId,
    maxAgeSeconds: STUDENT_SESSION_MAX_AGE_SECONDS,
  });

  return {
    role: "student",
    token,
    maxAgeSeconds: STUDENT_SESSION_MAX_AGE_SECONDS,
  };
}

export async function loginDemo(input: DemoLoginInput): Promise<LoginResult> {
  if (!isDemoModeEnabled()) {
    throw new AppError("NOT_FOUND", "Không tìm thấy tài nguyên.", 404);
  }

  const db = getDb();

  if (input.as === "teacher" || input.as === "parent") {
    const email =
      input.as === "teacher" ? DEMO_TEACHER_EMAIL : DEMO_PARENT_EMAIL;
    const [user] = await db
      .select({ id: users.id, role: users.role })
      .from(users)
      .where(and(eq(users.email, email), eq(users.role, input.as)))
      .limit(1);

    if (!user) {
      throw new AppError(
        "NOT_FOUND",
        "Chưa có tài khoản mẫu. Vui lòng chạy db:seed.",
        404,
      );
    }

    const token = await createSession({
      userId: user.id,
      maxAgeSeconds: ADULT_SESSION_MAX_AGE_SECONDS,
    });
    return {
      role: input.as,
      token,
      maxAgeSeconds: ADULT_SESSION_MAX_AGE_SECONDS,
    };
  }

  const [studentRow] = await db
    .select({ enrollmentId: enrollments.id })
    .from(enrollments)
    .innerJoin(classes, eq(enrollments.classId, classes.id))
    .where(
      and(
        eq(classes.classCode, DEMO_CLASS_CODE),
        eq(enrollments.username, DEMO_STUDENT_USERNAME),
        eq(enrollments.active, true),
      ),
    )
    .limit(1);

  if (!studentRow) {
    throw new AppError(
      "NOT_FOUND",
      "Chưa có học sinh mẫu. Vui lòng chạy db:seed.",
      404,
    );
  }

  const token = await createSession({
    enrollmentId: studentRow.enrollmentId,
    maxAgeSeconds: STUDENT_SESSION_MAX_AGE_SECONDS,
  });

  return {
    role: "student",
    token,
    maxAgeSeconds: STUDENT_SESSION_MAX_AGE_SECONDS,
  };
}

export async function logoutByToken(rawToken: string | undefined): Promise<void> {
  if (!rawToken) return;
  const db = getDb();
  const tokenHash = hashSessionToken(rawToken);
  await db.delete(authSessions).where(eq(authSessions.tokenHash, tokenHash));
}

export async function getCurrentActor(): Promise<CurrentActor | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) {
    return null;
  }

  const db = getDb();
  const tokenHash = hashSessionToken(rawToken);
  const now = new Date();

  const [session] = await db
    .select({
      userId: authSessions.userId,
      enrollmentId: authSessions.enrollmentId,
    })
    .from(authSessions)
    .where(
      and(
        eq(authSessions.tokenHash, tokenHash),
        gt(authSessions.expiresAt, now),
      ),
    )
    .limit(1);

  if (!session) {
    return null;
  }

  if (session.userId) {
    const [user] = await db
      .select({
        id: users.id,
        role: users.role,
        fullName: users.fullName,
        email: users.email,
      })
      .from(users)
      .where(eq(users.id, session.userId))
      .limit(1);

    if (!user) return null;

    if (user.role === "teacher") {
      return {
        role: "teacher",
        userId: user.id,
        fullName: user.fullName,
        email: user.email,
      };
    }

    return {
      role: "parent",
      userId: user.id,
      fullName: user.fullName,
      email: user.email,
    };
  }

  if (session.enrollmentId) {
    const [row] = await db
      .select({
        enrollmentId: enrollments.id,
        studentId: enrollments.studentId,
        classId: enrollments.classId,
        className: classes.name,
        classCode: classes.classCode,
        grade: classes.grade,
        fullName: students.fullName,
        username: enrollments.username,
      })
      .from(enrollments)
      .innerJoin(students, eq(enrollments.studentId, students.id))
      .innerJoin(classes, eq(enrollments.classId, classes.id))
      .where(
        and(
          eq(enrollments.id, session.enrollmentId),
          eq(enrollments.active, true),
        ),
      )
      .limit(1);

    if (!row) return null;

    return {
      role: "student",
      ...row,
    };
  }

  return null;
}

export async function requireApiActor(): Promise<CurrentActor> {
  const actor = await getCurrentActor();
  if (!actor) {
    throw new AppError("UNAUTHENTICATED", "Vui lòng đăng nhập để tiếp tục.", 401);
  }
  return actor;
}

export async function requireApiRole<R extends Role>(
  role: R,
): Promise<Extract<CurrentActor, { role: R }>> {
  const actor = await requireApiActor();
  if (actor.role !== role) {
    throw new AppError("NOT_FOUND", "Không tìm thấy tài nguyên.", 404);
  }
  return actor as Extract<CurrentActor, { role: R }>;
}

export async function requirePageRole<R extends Role>(
  role: R,
): Promise<Extract<CurrentActor, { role: R }>> {
  const actor = await getCurrentActor();
  if (!actor) {
    redirect("/login");
  }
  if (actor.role !== role) {
    notFound();
  }
  return actor as Extract<CurrentActor, { role: R }>;
}

export function throwNotFound(): never {
  throw new AppError("NOT_FOUND", "Không tìm thấy tài nguyên.", 404);
}
