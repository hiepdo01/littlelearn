import { describe, expect, it } from "vitest";
import {
  formatVnDate,
  shiftLocalDate,
  vnDate,
  vnDateDaysAgo,
  vnTimestamp,
} from "./time";

describe("vnDate", () => {
  it("treats 17:30 UTC day 01 as day 02 in Vietnam (SRS 5.5)", () => {
    expect(vnDate(new Date("2026-12-01T17:30:00Z"))).toBe("2026-12-02");
  });

  it("treats 16:59:59 UTC day 01 as day 01 in Vietnam", () => {
    expect(vnDate(new Date("2026-12-01T16:59:59Z"))).toBe("2026-12-01");
  });

  it("flips to the next day at 17:00:00 UTC exactly", () => {
    expect(vnDate(new Date("2026-12-01T17:00:00Z"))).toBe("2026-12-02");
  });

  it("handles year rollover in Vietnam timezone", () => {
    expect(vnDate(new Date("2026-12-31T17:30:00Z"))).toBe("2027-01-01");
  });
});

describe("shiftLocalDate and vnDateDaysAgo", () => {
  it("shifts across month boundaries accurately", () => {
    expect(shiftLocalDate("2026-03-01", -1)).toBe("2026-02-28");
    expect(shiftLocalDate("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("computes the inclusive 7-day start date from today in VN", () => {
    const now = new Date("2026-12-01T17:30:00Z"); // 2026-12-02 in VN
    expect(vnDateDaysAgo(6, now)).toBe("2026-11-26");
  });
});

describe("formatVnDate and vnTimestamp", () => {
  it("formats YYYY-MM-DD as dd/mm/yyyy", () => {
    expect(formatVnDate("2026-12-25")).toBe("25/12/2026");
  });

  it("formats Date instances using Vietnam timezone", () => {
    expect(formatVnDate(new Date("2026-12-01T17:30:00Z"))).toBe("02/12/2026");
  });

  it("builds UTC Date matching VN wall clock time", () => {
    expect(vnTimestamp("2026-12-02", 0, 30).toISOString()).toBe(
      "2026-12-01T17:30:00.000Z",
    );
  });
});
