import { existsSync } from "node:fs";
import bcrypt from "bcryptjs";
import { closeDb, getDb, type Database } from "../lib/db/client";
import {
  authSessions,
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
  subjects,
  users,
} from "../lib/db/schema";
import { vnDate, vnDateDaysAgo, vnTimestamp } from "../lib/time";

if (existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}

const DAILY_PRACTICE_CAP = 30;
const BCRYPT_ROUNDS = 10;

type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];

type SeedSessionSpec = {
  studentKey: string;
  skillCode: string;
  daysAgo: number;
  hour: number;
  minute: number;
  correctFirstTry: number;
};

type SeedRedemptionSpec = {
  studentKey: string;
  rewardKey: string;
  status: "pending" | "approved" | "rejected" | "cancelled" | "delivered";
  daysAgo: number;
  rejectReason?: string;
};

const SEED_SKILLS = [
  { code: "g3-add", subjectCode: "math", grade: 3, name: "Cộng có nhớ", sortOrder: 1 },
  { code: "g3-sub", subjectCode: "math", grade: 3, name: "Trừ có nhớ", sortOrder: 2 },
  { code: "g3-mul-table", subjectCode: "math", grade: 3, name: "Bảng nhân", sortOrder: 3 },
  { code: "g3-div-table", subjectCode: "math", grade: 3, name: "Bảng chia", sortOrder: 4 },
  {
    code: "g3-mul-1digit",
    subjectCode: "math",
    grade: 3,
    name: "Nhân với số có một chữ số",
    sortOrder: 5,
  },
] as const;

const SEED_STUDENTS = [
  { key: "an", fullName: "Nguyễn Văn An", username: "annv", pin: "1234", inviteCode: "LL3A2345" },
  { key: "bao", fullName: "Trần Minh Bảo", username: "baotm", pin: "2345", inviteCode: "LL3A2346" },
  { key: "chi", fullName: "Lê Ngọc Chi", username: "chiln", pin: "3456", inviteCode: "LL3A2347" },
  { key: "dao", fullName: "Đỗ Thị Đào", username: "daodt", pin: "4567", inviteCode: "LL3A2348" },
  { key: "huy", fullName: "Phạm Gia Huy", username: "huypg", pin: "5678", inviteCode: "LL3A2349" },
  { key: "khanh", fullName: "Vũ Bảo Khánh", username: "khanhvb", pin: "6789", inviteCode: "LL3A2352" },
  { key: "linh", fullName: "Hoàng Thu Linh", username: "linhht", pin: "7890", inviteCode: "LL3A2353" },
  { key: "nam", fullName: "Bùi Đức Nam", username: "nambd", pin: "8901", inviteCode: "LL3A2354" },
] as const;

const SEED_REWARDS = [
  {
    key: "sticker",
    title: "Sticker ngôi sao",
    description: "Một bộ 5 nhãn dán ngôi sao lấp lánh.",
    icon: "⭐",
    cost: 10,
    stock: 19, // 20 initial - 1 pending (An)
  },
  {
    key: "pencil",
    title: "Bút chì hoạt hình",
    description: "Bút chì 2B dễ thương kèm tẩy nhỏ.",
    icon: "✏️",
    cost: 15,
    stock: 10, // 12 initial - 1 approved (Bảo) - 1 pending (Khánh)
  },
  {
    key: "notebook",
    title: "Quyển vở vẽ",
    description: "Vở vẽ khổ A4 giấy dày 40 trang.",
    icon: "📓",
    cost: 25,
    stock: 9, // 10 initial - 1 delivered (Chi)
  },
  {
    key: "plushie",
    title: "Gấu bông mini",
    description: "Móc khóa gấu bông nhỏ treo cặp sách.",
    icon: "🧸",
    cost: 40,
    stock: 3,
  },
  {
    key: "badge",
    title: "Huy hiệu Ong Vàng",
    description: "Huy hiệu phiên bản đặc biệt cuối tháng.",
    icon: "🏅",
    cost: 50,
    stock: 0, // Out of stock demo item
  },
] as const;

const SEED_SESSIONS: SeedSessionSpec[] = [
  // An: total 42 earned, 0 today -> after 10 pending hold => 32 balance
  { studentKey: "an", skillCode: "g3-add", daysAgo: 6, hour: 19, minute: 10, correctFirstTry: 8 },
  { studentKey: "an", skillCode: "g3-sub", daysAgo: 4, hour: 18, minute: 45, correctFirstTry: 7 },
  { studentKey: "an", skillCode: "g3-mul-table", daysAgo: 2, hour: 19, minute: 30, correctFirstTry: 9 },
  { studentKey: "an", skillCode: "g3-div-table", daysAgo: 1, hour: 19, minute: 15, correctFirstTry: 10 },

  // Bảo: total 41 earned -> after 15 approved hold => 26 balance
  { studentKey: "bao", skillCode: "g3-add", daysAgo: 5, hour: 17, minute: 20, correctFirstTry: 6 },
  { studentKey: "bao", skillCode: "g3-mul-table", daysAgo: 3, hour: 18, minute: 5, correctFirstTry: 9 },
  { studentKey: "bao", skillCode: "g3-div-table", daysAgo: 1, hour: 20, minute: 0, correctFirstTry: 8 },
  { studentKey: "bao", skillCode: "g3-mul-1digit", daysAgo: 0, hour: 8, minute: 15, correctFirstTry: 10 },

  // Chi: showcases daily cap 30 on day -2 (11 + 12 + 7 = 30 from raw 11 + 12 + 10) -> total 54 -> after 25 delivered => 29 balance
  { studentKey: "chi", skillCode: "g3-add", daysAgo: 6, hour: 18, minute: 0, correctFirstTry: 10 },
  { studentKey: "chi", skillCode: "g3-sub", daysAgo: 3, hour: 18, minute: 30, correctFirstTry: 10 },
  { studentKey: "chi", skillCode: "g3-mul-table", daysAgo: 2, hour: 16, minute: 0, correctFirstTry: 9 },
  { studentKey: "chi", skillCode: "g3-div-table", daysAgo: 2, hour: 16, minute: 30, correctFirstTry: 10 },
  { studentKey: "chi", skillCode: "g3-mul-1digit", daysAgo: 2, hour: 17, minute: 0, correctFirstTry: 8 },

  // Đào: total 11 earned -> rejected sticker refunded => 11 balance
  { studentKey: "dao", skillCode: "g3-add", daysAgo: 4, hour: 19, minute: 5, correctFirstTry: 5 },
  { studentKey: "dao", skillCode: "g3-sub", daysAgo: 1, hour: 19, minute: 40, correctFirstTry: 4 },

  // Huy: total 27 earned
  { studentKey: "huy", skillCode: "g3-mul-table", daysAgo: 5, hour: 19, minute: 0, correctFirstTry: 7 },
  { studentKey: "huy", skillCode: "g3-div-table", daysAgo: 2, hour: 19, minute: 20, correctFirstTry: 8 },
  { studentKey: "huy", skillCode: "g3-add", daysAgo: 0, hour: 9, minute: 0, correctFirstTry: 6 },

  // Khánh: total 20 earned -> after 15 pending hold => 5 balance
  { studentKey: "khanh", skillCode: "g3-mul-table", daysAgo: 3, hour: 20, minute: 10, correctFirstTry: 9 },
  { studentKey: "khanh", skillCode: "g3-mul-1digit", daysAgo: 1, hour: 18, minute: 20, correctFirstTry: 7 },

  // Linh: 0 completed sessions in last 7 days (1 older session 10 days ago) -> triggers "Chưa luyện 7 ngày"
  { studentKey: "linh", skillCode: "g3-add", daysAgo: 10, hour: 19, minute: 0, correctFirstTry: 6 },
  // Nam: 0 sessions ever -> triggers "Chưa luyện 7 ngày", balance 0, accuracy "—"
];

const SEED_REDEMPTIONS: SeedRedemptionSpec[] = [
  { studentKey: "an", rewardKey: "sticker", status: "pending", daysAgo: 1 },
  { studentKey: "khanh", rewardKey: "pencil", status: "pending", daysAgo: 0 },
  { studentKey: "bao", rewardKey: "pencil", status: "approved", daysAgo: 1 },
  { studentKey: "chi", rewardKey: "notebook", status: "delivered", daysAgo: 2 },
  {
    studentKey: "dao",
    rewardKey: "sticker",
    status: "rejected",
    daysAgo: 3,
    rejectReason: "Con cố gắng luyện thêm 1 bài nữa rồi đổi lại nhé!",
  },
];

function buildSampleQuestion(skillCode: string, position: number): {
  payload: Record<string, unknown>;
  answer: Record<string, unknown>;
} {
  switch (skillCode) {
    case "g3-add": {
      const a = 148 + position * 37;
      const b = 265 + position * 19;
      return { payload: { text: `${a} + ${b}` }, answer: { value: a + b } };
    }
    case "g3-sub": {
      const a = 524 + position * 29;
      const b = 178 + position * 13;
      return { payload: { text: `${a} − ${b}` }, answer: { value: a - b } };
    }
    case "g3-mul-table": {
      const a = 2 + (position % 8);
      const b = 2 + ((position + 1) % 9);
      return { payload: { text: `${a} × ${b}` }, answer: { value: a * b } };
    }
    case "g3-div-table": {
      const d = 2 + (position % 8);
      const q = 2 + ((position + 2) % 9);
      return { payload: { text: `${d * q} : ${d}` }, answer: { value: q } };
    }
    case "g3-mul-1digit": {
      const a = 123 + position * 17;
      const b = 2 + (position % 7);
      return { payload: { text: `${a} × ${b}` }, answer: { value: a * b } };
    }
    default:
      throw new Error(`Unsupported seed skillCode: ${skillCode}`);
  }
}

async function clearDemoData(tx: Tx): Promise<void> {
  await tx.delete(pointTransactions);
  await tx.delete(redemptions);
  await tx.delete(rewards);
  await tx.delete(questions);
  await tx.delete(practiceSessions);
  await tx.delete(authSessions);
  await tx.delete(guardianLinks);
  await tx.delete(enrollments);
  await tx.delete(students);
  await tx.delete(classes);
  await tx.delete(users);
  await tx.delete(skills);
  await tx.delete(subjects);
}

function assertSafeToSeed(): void {
  if (!process.env.DATABASE_URL) {
    throw new Error("Missing DATABASE_URL. Populate .env.local before running db:seed.");
  }
  const isProd = process.env.NODE_ENV === "production";
  const allowDemo =
    process.env.DEMO_MODE === "true" || process.env.ALLOW_DEMO_SEED === "true";

  if (isProd && !allowDemo) {
    throw new Error(
      "Refusing to run db:seed when NODE_ENV=production unless DEMO_MODE=true or ALLOW_DEMO_SEED=true.",
    );
  }
}

async function main(): Promise<void> {
  assertSafeToSeed();

  const db = getDb();
  const teacherPasswordHash = await bcrypt.hash("Demo@12345", BCRYPT_ROUNDS);
  const parentPasswordHash = await bcrypt.hash("Demo@12345", BCRYPT_ROUNDS);
  const pinHashes = new Map<string, string>();
  for (const s of SEED_STUDENTS) {
    pinHashes.set(s.key, await bcrypt.hash(s.pin, BCRYPT_ROUNDS));
  }

  const now = new Date();
  const today = vnDate(now);

  await db.transaction(async (tx) => {
    await clearDemoData(tx);

    await tx.insert(subjects).values({ code: "math", name: "Toán" });
    await tx.insert(skills).values([...SEED_SKILLS]);

    const [teacher] = await tx
      .insert(users)
      .values({
        role: "teacher",
        email: "giaovien@example.com",
        passwordHash: teacherPasswordHash,
        fullName: "Cô Nguyễn Thị Lan",
      })
      .returning();

    const [parent] = await tx
      .insert(users)
      .values({
        role: "parent",
        email: "phuhuynh@example.com",
        passwordHash: parentPasswordHash,
        fullName: "Trần Văn Minh",
      })
      .returning();

    const [demoClass] = await tx
      .insert(classes)
      .values({
        teacherId: teacher.id,
        name: "3A",
        grade: 3,
        schoolYear: "2026-2027",
        classCode: "LL3A26",
      })
      .returning();

    const enrollmentByKey = new Map<string, string>();
    const studentByKey = new Map<string, string>();

    for (const spec of SEED_STUDENTS) {
      const [student] = await tx
        .insert(students)
        .values({ fullName: spec.fullName })
        .returning();

      const [enrollment] = await tx
        .insert(enrollments)
        .values({
          classId: demoClass.id,
          studentId: student.id,
          username: spec.username,
          pinHash: pinHashes.get(spec.key)!,
          inviteCode: spec.inviteCode,
          active: true,
        })
        .returning();

      studentByKey.set(spec.key, student.id);
      enrollmentByKey.set(spec.key, enrollment.id);
    }

    await tx.insert(guardianLinks).values({
      parentId: parent.id,
      studentId: studentByKey.get("an")!,
      consentedAt: vnTimestamp(vnDateDaysAgo(14, now), 9, 0),
    });

    const rewardByKey = new Map<string, { id: string; cost: number }>();
    for (const r of SEED_REWARDS) {
      const [created] = await tx
        .insert(rewards)
        .values({
          classId: demoClass.id,
          title: r.title,
          description: r.description,
          icon: r.icon,
          cost: r.cost,
          stock: r.stock,
          active: true,
        })
        .returning();
      rewardByKey.set(r.key, { id: created.id, cost: created.cost });
    }

    // Track daily practice points per (studentKey, localDate) so seed strictly follows SRS 5.1 cap.
    const earnedByStudentDay = new Map<string, number>();
    const sortedSessions = [...SEED_SESSIONS].sort((a, b) => {
      if (a.daysAgo !== b.daysAgo) return b.daysAgo - a.daysAgo;
      return a.hour * 60 + a.minute - (b.hour * 60 + b.minute);
    });

    for (const spec of sortedSessions) {
      const enrollmentId = enrollmentByKey.get(spec.studentKey)!;
      const localDate = vnDateDaysAgo(spec.daysAgo, now);
      const startedAt = vnTimestamp(localDate, spec.hour, spec.minute);
      const finishedAt = new Date(startedAt.getTime() + 4 * 60_000);

      const raw = spec.correctFirstTry + (spec.correctFirstTry >= 5 ? 2 : 0);
      const dayKey = `${spec.studentKey}:${localDate}`;
      const usedToday = earnedByStudentDay.get(dayKey) ?? 0;
      const awarded = Math.min(raw, Math.max(0, DAILY_PRACTICE_CAP - usedToday));
      earnedByStudentDay.set(dayKey, usedToday + awarded);

      const [session] = await tx
        .insert(practiceSessions)
        .values({
          enrollmentId,
          skillCode: spec.skillCode,
          localDate,
          createdAt: startedAt,
          finishedAt,
          correctFirstTry: spec.correctFirstTry,
          pointsRaw: raw,
          pointsAwarded: awarded,
        })
        .returning();

      const questionRows = Array.from({ length: 10 }, (_, idx) => {
        const position = idx + 1;
        const { payload, answer } = buildSampleQuestion(spec.skillCode, position);
        const isCorrectFirstTry = position <= spec.correctFirstTry;
        return {
          sessionId: session.id,
          position,
          type: "numeric",
          payload,
          answer,
          attempts: isCorrectFirstTry ? 1 : 2,
          isCorrectFirstTry,
          resolvedAt: new Date(startedAt.getTime() + position * 20_000),
        };
      });
      await tx.insert(questions).values(questionRows);

      // SRS 5.1 + CHECK constraint: only insert a point_transactions row when awarded > 0.
      if (awarded > 0) {
        await tx.insert(pointTransactions).values({
          enrollmentId,
          type: "practice",
          amount: awarded,
          sessionId: session.id,
          localDate,
          createdAt: finishedAt,
        });
      }
    }

    for (const spec of SEED_REDEMPTIONS) {
      const enrollmentId = enrollmentByKey.get(spec.studentKey)!;
      const reward = rewardByKey.get(spec.rewardKey)!;
      const localDate = vnDateDaysAgo(spec.daysAgo, now);
      const createdAt = vnTimestamp(localDate, 20, 0);
      const updatedAt =
        spec.status === "pending"
          ? createdAt
          : new Date(createdAt.getTime() + 60 * 60_000);

      const [redemption] = await tx
        .insert(redemptions)
        .values({
          enrollmentId,
          rewardId: reward.id,
          cost: reward.cost,
          status: spec.status,
          rejectReason: spec.rejectReason ?? null,
          createdAt,
          updatedAt,
        })
        .returning();

      await tx.insert(pointTransactions).values({
        enrollmentId,
        type: "redeem_hold",
        amount: -reward.cost,
        redemptionId: redemption.id,
        localDate,
        createdAt,
      });

      if (spec.status === "rejected" || spec.status === "cancelled") {
        await tx.insert(pointTransactions).values({
          enrollmentId,
          type: "redeem_refund",
          amount: reward.cost,
          redemptionId: redemption.id,
          localDate,
          createdAt: updatedAt,
        });
      }
    }
  });

  console.log(`Seed complete (VN date: ${today})`);
  console.log(`- Subject: math | Skills: ${SEED_SKILLS.length} (P0 Grade 3)`);
  console.log(`- Class: 3A (classCode: LL3A26) | Students: ${SEED_STUDENTS.length}`);
  console.log(`- Rewards: ${SEED_REWARDS.length} | Sessions: ${SEED_SESSIONS.length} | Redemptions: ${SEED_REDEMPTIONS.length}`);
  console.log("Fake demo accounts:");
  console.log("- Teacher: giaovien@example.com / Demo@12345");
  console.log("- Parent : phuhuynh@example.com / Demo@12345 (linked to Nguyễn Văn An)");
  console.log("- Student: LL3A26 / annv / 1234");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDb();
  });
