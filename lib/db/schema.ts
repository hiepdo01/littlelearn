import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    role: text("role").notNull(),
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    fullName: text("full_name").notNull(),
    failedAttempts: integer("failed_attempts").notNull().default(0),
    lockedUntil: timestamp("locked_until", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check("users_role_check", sql`${table.role} IN ('teacher','parent')`),
  ],
);

export const classes = pgTable(
  "classes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    teacherId: uuid("teacher_id")
      .notNull()
      .references(() => users.id),
    name: text("name").notNull(),
    grade: integer("grade").notNull(),
    schoolYear: text("school_year").notNull(),
    classCode: text("class_code").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check("classes_grade_check", sql`${table.grade} BETWEEN 1 AND 5`),
    unique("classes_teacher_name_year_unique").on(
      table.teacherId,
      table.name,
      table.schoolYear,
    ),
  ],
);

export const students = pgTable("students", {
  id: uuid("id").defaultRandom().primaryKey(),
  fullName: text("full_name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const enrollments = pgTable(
  "enrollments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    classId: uuid("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    username: text("username").notNull(),
    pinHash: text("pin_hash").notNull(),
    inviteCode: text("invite_code").notNull().unique(),
    failedAttempts: integer("failed_attempts").notNull().default(0),
    lockedUntil: timestamp("locked_until", { withTimezone: true }),
    active: boolean("active").notNull().default(true),
  },
  (table) => [
    unique("enrollments_class_username_unique").on(
      table.classId,
      table.username,
    ),
    unique("enrollments_class_student_unique").on(
      table.classId,
      table.studentId,
    ),
  ],
);

export const guardianLinks = pgTable(
  "guardian_links",
  {
    parentId: uuid("parent_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    consentedAt: timestamp("consented_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
  },
  (table) => [primaryKey({ columns: [table.parentId, table.studentId] })],
);

export const authSessions = pgTable(
  "auth_sessions",
  {
    tokenHash: text("token_hash").primaryKey(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    enrollmentId: uuid("enrollment_id").references(() => enrollments.id, {
      onDelete: "cascade",
    }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (table) => [
    check(
      "auth_sessions_actor_check",
      sql`(${table.userId} IS NULL) <> (${table.enrollmentId} IS NULL)`,
    ),
  ],
);

export const subjects = pgTable("subjects", {
  code: text("code").primaryKey(),
  name: text("name").notNull(),
});

export const skills = pgTable(
  "skills",
  {
    code: text("code").primaryKey(),
    subjectCode: text("subject_code")
      .notNull()
      .references(() => subjects.code),
    grade: integer("grade").notNull(),
    name: text("name").notNull(),
    sortOrder: integer("sort_order").notNull(),
  },
  (table) => [
    check("skills_grade_check", sql`${table.grade} BETWEEN 1 AND 5`),
  ],
);

export const practiceSessions = pgTable(
  "practice_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    enrollmentId: uuid("enrollment_id")
      .notNull()
      .references(() => enrollments.id, { onDelete: "cascade" }),
    skillCode: text("skill_code")
      .notNull()
      .references(() => skills.code),
    localDate: date("local_date", { mode: "string" }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    correctFirstTry: integer("correct_first_try"),
    pointsRaw: integer("points_raw"),
    pointsAwarded: integer("points_awarded"),
  },
  (table) => [
    uniqueIndex("one_open_session")
      .on(table.enrollmentId, table.skillCode, table.localDate)
      .where(sql`${table.finishedAt} IS NULL`),
  ],
);

export const questions = pgTable(
  "questions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => practiceSessions.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    type: text("type").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
    answer: jsonb("answer").$type<Record<string, unknown>>().notNull(),
    attempts: integer("attempts").notNull().default(0),
    isCorrectFirstTry: boolean("is_correct_first_try"),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (table) => [
    check("questions_position_check", sql`${table.position} BETWEEN 1 AND 10`),
    unique("questions_session_position_unique").on(
      table.sessionId,
      table.position,
    ),
  ],
);

export const rewards = pgTable(
  "rewards",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    classId: uuid("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    icon: text("icon").notNull(),
    cost: integer("cost").notNull(),
    stock: integer("stock").notNull(),
    active: boolean("active").notNull().default(true),
  },
  (table) => [
    check("rewards_cost_check", sql`${table.cost} BETWEEN 1 AND 1000`),
    check("rewards_stock_check", sql`${table.stock} BETWEEN 0 AND 999`),
  ],
);

export const redemptions = pgTable(
  "redemptions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    enrollmentId: uuid("enrollment_id")
      .notNull()
      .references(() => enrollments.id, { onDelete: "cascade" }),
    rewardId: uuid("reward_id")
      .notNull()
      .references(() => rewards.id),
    cost: integer("cost").notNull(),
    status: text("status").notNull(),
    rejectReason: text("reject_reason"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "redemptions_status_check",
      sql`${table.status} IN ('pending','approved','rejected','cancelled','delivered')`,
    ),
    uniqueIndex("one_pending_redemption")
      .on(table.enrollmentId, table.rewardId)
      .where(sql`${table.status} = 'pending'`),
  ],
);

export const pointTransactions = pgTable(
  "point_transactions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    enrollmentId: uuid("enrollment_id")
      .notNull()
      .references(() => enrollments.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    amount: integer("amount").notNull(),
    sessionId: uuid("session_id").references(() => practiceSessions.id, {
      onDelete: "cascade",
    }),
    redemptionId: uuid("redemption_id").references(() => redemptions.id, {
      onDelete: "cascade",
    }),
    localDate: date("local_date", { mode: "string" }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "point_transactions_type_check",
      sql`${table.type} IN ('practice','redeem_hold','redeem_refund')`,
    ),
    check(
      "point_transactions_amount_check",
      sql`(${table.type} = 'redeem_hold' AND ${table.amount} < 0) OR (${table.type} <> 'redeem_hold' AND ${table.amount} > 0)`,
    ),
    uniqueIndex("one_practice_txn")
      .on(table.sessionId)
      .where(sql`${table.type} = 'practice'`),
    uniqueIndex("one_refund")
      .on(table.redemptionId)
      .where(sql`${table.type} = 'redeem_refund'`),
    index("points_by_day").on(table.enrollmentId, table.localDate),
  ],
);
