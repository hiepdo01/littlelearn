import { describe, expect, it } from "vitest";
import {
  ALLOWED_REDEMPTION_TRANSITIONS,
  canTransitionRedemption,
  type RedemptionStatus,
} from "./contracts";

describe("redemption state machine (SRS 5.2)", () => {
  const allStatuses: RedemptionStatus[] = [
    "pending",
    "approved",
    "rejected",
    "cancelled",
    "delivered",
  ];

  it("allows only documented transitions", () => {
    expect(canTransitionRedemption("pending", "approved")).toBe(true);
    expect(canTransitionRedemption("pending", "rejected")).toBe(true);
    expect(canTransitionRedemption("pending", "cancelled")).toBe(true);
    expect(canTransitionRedemption("approved", "delivered")).toBe(true);
  });

  it("blocks every invalid transition", () => {
    for (const from of allStatuses) {
      for (const to of allStatuses) {
        const expected = ALLOWED_REDEMPTION_TRANSITIONS[from].includes(to);
        expect(canTransitionRedemption(from, to)).toBe(expected);
      }
    }
    expect(canTransitionRedemption("pending", "delivered")).toBe(false);
    expect(canTransitionRedemption("approved", "rejected")).toBe(false);
    expect(canTransitionRedemption("approved", "cancelled")).toBe(false);
    expect(canTransitionRedemption("rejected", "approved")).toBe(false);
    expect(canTransitionRedemption("cancelled", "pending")).toBe(false);
    expect(canTransitionRedemption("delivered", "rejected")).toBe(false);
  });
});
