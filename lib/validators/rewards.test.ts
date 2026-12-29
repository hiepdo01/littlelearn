import { describe, expect, it } from "vitest";
import {
  createRewardSchema,
  rejectRedemptionSchema,
  updateRewardSchema,
} from "./rewards";

describe("reward validators (FR-18, SRS 5.2)", () => {
  it("accepts valid rewards within cost 1..1000 and stock 0..999", () => {
    const parsed = createRewardSchema.parse({
      title: "  Sticker   ngôi sao ",
      description: "Bộ nhãn dán",
      icon: "⭐",
      cost: 10,
      stock: 0,
    });
    expect(parsed.title).toBe("Sticker ngôi sao");
    expect(parsed.stock).toBe(0);
  });

  it("rejects out-of-range cost/stock and empty title", () => {
    expect(
      createRewardSchema.safeParse({
        title: "",
        icon: "⭐",
        cost: 10,
        stock: 5,
      }).success,
    ).toBe(false);
    expect(
      createRewardSchema.safeParse({
        title: "Quà",
        icon: "⭐",
        cost: 0,
        stock: 5,
      }).success,
    ).toBe(false);
    expect(
      createRewardSchema.safeParse({
        title: "Quà",
        icon: "⭐",
        cost: 1001,
        stock: 5,
      }).success,
    ).toBe(false);
    expect(
      createRewardSchema.safeParse({
        title: "Quà",
        icon: "⭐",
        cost: 10,
        stock: 1000,
      }).success,
    ).toBe(false);
  });

  it("requires reject reason between 1 and 200 characters", () => {
    expect(rejectRedemptionSchema.safeParse({ reason: "   " }).success).toBe(
      false,
    );
    expect(
      rejectRedemptionSchema.safeParse({ reason: "x".repeat(201) }).success,
    ).toBe(false);
    expect(
      rejectRedemptionSchema.parse({ reason: "  Chưa đủ điều kiện  " }).reason,
    ).toBe("Chưa đủ điều kiện");
  });

  it("rejects empty updateReward payload", () => {
    expect(updateRewardSchema.safeParse({}).success).toBe(false);
    expect(updateRewardSchema.safeParse({ active: false }).success).toBe(true);
  });
});
