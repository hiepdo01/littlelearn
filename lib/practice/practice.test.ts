import { describe, expect, it } from "vitest";
import { QUESTIONS_PER_SESSION } from "@/lib/contracts";
import { countAddCarries, countSubBorrows, formatMathNumber } from "./format";
import { generateQuestions } from "./generators";
import { gradeQuestion } from "./graders";
import { getHintForQuestion } from "./hints";
import { calculateSessionScore } from "./scoring";

describe("formatMathNumber & carry/borrow helpers", () => {
  it("formats numbers >= 10,000 with space separator only", () => {
    expect(formatMathNumber(999)).toBe("999");
    expect(formatMathNumber(9999)).toBe("9999");
    expect(formatMathNumber(10000)).toBe("10 000");
    expect(formatMathNumber(12345)).toBe("12 345");
  });

  it("counts addition carries accurately across chained carries", () => {
    expect(countAddCarries(123, 456)).toBe(0);
    expect(countAddCarries(128, 456)).toBe(1);
    expect(countAddCarries(195, 5)).toBe(2); // 5+5=10 (carry 1), 9+0+1=10 (carry 1)
    expect(countAddCarries(999, 1)).toBe(3);
  });

  it("counts subtraction borrows accurately across chained borrows", () => {
    expect(countSubBorrows(543, 121)).toBe(0);
    expect(countSubBorrows(542, 128)).toBe(1);
    expect(countSubBorrows(500, 1)).toBe(2); // units borrow chains into tens
    expect(countSubBorrows(1000, 1)).toBe(3);
  });
});

describe("P0 question generators (1,000 sets per skill)", () => {
  it("generates 1,000 valid unique 10-question sets for g3-add", () => {
    for (let s = 0; s < 1000; s += 1) {
      const qs = generateQuestions("g3-add");
      expect(qs).toHaveLength(QUESTIONS_PER_SESSION);
      const texts = new Set<string>();
      for (const q of qs) {
        const text = (q.payload as { text: string }).text;
        expect(texts.has(text)).toBe(false);
        texts.add(text);
        const match = /^(\d+) \+ (\d+)$/.exec(text);
        expect(match).not.toBeNull();
        const a = Number(match![1]);
        const b = Number(match![2]);
        expect(a).toBeGreaterThanOrEqual(100);
        expect(a).toBeLessThanOrEqual(9999);
        expect(b).toBeGreaterThanOrEqual(100);
        expect(b).toBeLessThanOrEqual(9999);
        expect([1, 2]).toContain(countAddCarries(a, b));
        expect((q.answer as { value: number }).value).toBe(a + b);
      }
    }
  });

  it("generates 1,000 valid unique 10-question sets for g3-sub", () => {
    for (let s = 0; s < 1000; s += 1) {
      const qs = generateQuestions("g3-sub");
      expect(qs).toHaveLength(QUESTIONS_PER_SESSION);
      const texts = new Set<string>();
      for (const q of qs) {
        const text = (q.payload as { text: string }).text;
        expect(texts.has(text)).toBe(false);
        texts.add(text);
        const match = /^(\d+) − (\d+)$/.exec(text);
        expect(match).not.toBeNull();
        const a = Number(match![1]);
        const b = Number(match![2]);
        expect(a).toBeGreaterThanOrEqual(200);
        expect(a).toBeLessThanOrEqual(9999);
        expect(b).toBeGreaterThanOrEqual(100);
        expect(b).toBeLessThan(a);
        expect([1, 2]).toContain(countSubBorrows(a, b));
        expect((q.answer as { value: number }).value).toBe(a - b);
      }
    }
  });

  it("generates 1,000 valid unique 10-question sets for g3-mul-table", () => {
    for (let s = 0; s < 1000; s += 1) {
      const qs = generateQuestions("g3-mul-table");
      expect(qs).toHaveLength(QUESTIONS_PER_SESSION);
      const pairs = new Set<string>();
      for (const q of qs) {
        const text = (q.payload as { text: string }).text;
        expect(pairs.has(text)).toBe(false);
        pairs.add(text);
        const match = /^(\d+) × (\d+)$/.exec(text);
        expect(match).not.toBeNull();
        const a = Number(match![1]);
        const b = Number(match![2]);
        expect(a).toBeGreaterThanOrEqual(2);
        expect(a).toBeLessThanOrEqual(9);
        expect(b).toBeGreaterThanOrEqual(2);
        expect(b).toBeLessThanOrEqual(10);
        expect((q.answer as { value: number }).value).toBe(a * b);
      }
    }
  });

  it("generates 1,000 valid unique 10-question sets for g3-div-table", () => {
    for (let s = 0; s < 1000; s += 1) {
      const qs = generateQuestions("g3-div-table");
      expect(qs).toHaveLength(QUESTIONS_PER_SESSION);
      const texts = new Set<string>();
      for (const q of qs) {
        const text = (q.payload as { text: string }).text;
        expect(texts.has(text)).toBe(false);
        texts.add(text);
        const match = /^(\d+) : (\d+)$/.exec(text);
        expect(match).not.toBeNull();
        const n = Number(match![1]);
        const d = Number(match![2]);
        const quotient = (q.answer as { value: number }).value;
        expect(d).toBeGreaterThanOrEqual(2);
        expect(d).toBeLessThanOrEqual(9);
        expect(quotient).toBeGreaterThanOrEqual(2);
        expect(quotient).toBeLessThanOrEqual(10);
        expect(n).toBe(d * quotient);
      }
    }
  });

  it("generates 1,000 valid unique 10-question sets for g3-mul-1digit", () => {
    for (let s = 0; s < 1000; s += 1) {
      const qs = generateQuestions("g3-mul-1digit");
      expect(qs).toHaveLength(QUESTIONS_PER_SESSION);
      const texts = new Set<string>();
      for (const q of qs) {
        const text = (q.payload as { text: string }).text;
        expect(texts.has(text)).toBe(false);
        texts.add(text);
        const match = /^(\d+) × (\d+)$/.exec(text);
        expect(match).not.toBeNull();
        const a = Number(match![1]);
        const b = Number(match![2]);
        expect(a).toBeGreaterThanOrEqual(12);
        expect(a).toBeLessThanOrEqual(999);
        expect(b).toBeGreaterThanOrEqual(2);
        expect(b).toBeLessThanOrEqual(9);
        expect((q.answer as { value: number }).value).toBe(a * b);
      }
    }
  });
});

describe("graders & hints", () => {
  it("grades numeric and quotient_remainder questions", () => {
    expect(gradeQuestion("numeric", { value: 56 }, { value: 56 })).toBe(true);
    expect(gradeQuestion("numeric", { value: 54 }, { value: 56 })).toBe(false);
    expect(
      gradeQuestion(
        "quotient_remainder",
        { quotient: 7, remainder: 2 },
        { quotient: 7, remainder: 2 },
      ),
    ).toBe(true);
    expect(
      gradeQuestion(
        "quotient_remainder",
        { quotient: 7, remainder: 1 },
        { quotient: 7, remainder: 2 },
      ),
    ).toBe(false);
  });

  it("builds exact SRS hints", () => {
    expect(getHintForQuestion("g3-add", { text: "128 + 456" })).toBe(
      "Cộng từ phải sang trái, đừng quên số nhớ",
    );
    expect(getHintForQuestion("g3-mul-table", { text: "7 × 8" })).toBe(
      "Đọc lại bảng nhân 7 nhé",
    );
    expect(getHintForQuestion("g3-div-table", { text: "56 : 7" })).toBe(
      "7 nhân mấy thì được 56?",
    );
  });
});

describe("calculateSessionScore (all 6 rows of SRS 5.1 table)", () => {
  it.each([
    { today: 0, c: 10, raw: 12, awarded: 12, stars: 3 },
    { today: 0, c: 5, raw: 7, awarded: 7, stars: 2 },
    { today: 0, c: 4, raw: 4, awarded: 4, stars: 1 },
    { today: 25, c: 10, raw: 12, awarded: 5, stars: 3 },
    { today: 30, c: 8, raw: 10, awarded: 0, stars: 2 },
    { today: 0, c: 0, raw: 0, awarded: 0, stars: 1 },
  ])("today=$today c=$c -> raw=$raw awarded=$awarded stars=$stars", (row) => {
    expect(calculateSessionScore(row.c, row.today)).toEqual({
      correctFirstTry: row.c,
      pointsRaw: row.raw,
      pointsAwarded: row.awarded,
      stars: row.stars,
    });
  });
});
