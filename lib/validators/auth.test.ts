import { describe, expect, it } from "vitest";
import {
  demoLoginSchema,
  loginSchema,
  studentLoginSchema,
} from "./auth";

describe("auth validators", () => {
  it("normalizes email to lowercase and trims whitespace", () => {
    const parsed = loginSchema.parse({
      email: "  GiaoVien@Example.COM  ",
      password: "Password123",
    });
    expect(parsed.email).toBe("giaovien@example.com");
  });

  it("rejects adult password shorter than 8 characters", () => {
    const res = loginSchema.safeParse({
      email: "giaovien@example.com",
      password: "short",
    });
    expect(res.success).toBe(false);
  });

  it("normalizes classCode to uppercase and username to lowercase", () => {
    const parsed = studentLoginSchema.parse({
      classCode: " ll3a26 ",
      username: " AnNV ",
      pin: "1234",
    });
    expect(parsed).toEqual({
      classCode: "LL3A26",
      username: "annv",
      pin: "1234",
    });
  });

  it("returns generic Vietnamese message on invalid student fields", () => {
    const res = studentLoginSchema.safeParse({
      classCode: "123",
      username: "annv",
      pin: "12ab",
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.issues[0]?.message).toBe(
        "Chưa đúng, con xem lại thẻ nhé",
      );
    }
  });

  it("validates demo role enum", () => {
    expect(demoLoginSchema.parse({ as: "student" })).toEqual({ as: "student" });
    expect(demoLoginSchema.safeParse({ as: "admin" }).success).toBe(false);
  });
});
