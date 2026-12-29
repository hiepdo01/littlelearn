import { describe, expect, it } from "vitest";
import { SAFE_CODE_ALPHABET } from "./contracts";
import {
  allocateUniqueUsername,
  buildBaseUsername,
  generateClassCode,
  generateInviteCode,
  generatePin,
  inferGradeFromClassName,
  normalizeFullName,
} from "./codes";

describe("Vietnamese username generation (SRS 5.4)", () => {
  it("converts SRS examples accurately including đ -> d", () => {
    expect(buildBaseUsername("Nguyễn Văn An")).toBe("annv");
    expect(buildBaseUsername("Đỗ Thị Đào")).toBe("daodt");
  });

  it("handles NFD decomposed Vietnamese input and extra spaces", () => {
    const nfd = "  Nguye\u0302\u0303n   Va\u0306n   An  ";
    expect(normalizeFullName(nfd)).toBe("Nguyễn Văn An");
    expect(buildBaseUsername(nfd)).toBe("annv");
  });

  it("appends numeric suffixes when usernames collide in the same class", () => {
    const taken = new Set<string>();
    expect(allocateUniqueUsername("Nguyễn Văn An", taken)).toBe("annv");
    expect(allocateUniqueUsername("Nguyễn Văn An", taken)).toBe("annv2");
    expect(allocateUniqueUsername("Ngô Việt An", taken)).toBe("annv3");
  });
});

describe("codes and PIN generation", () => {
  it("generates classCode (6), inviteCode (8) strictly from safe alphabet", () => {
    for (let i = 0; i < 100; i += 1) {
      const cc = generateClassCode();
      const ic = generateInviteCode();
      expect(cc).toHaveLength(6);
      expect(ic).toHaveLength(8);
      for (const ch of cc + ic) {
        expect(SAFE_CODE_ALPHABET.includes(ch)).toBe(true);
      }
    }
  });

  it("generates zero-padded 4-digit PINs", () => {
    for (let i = 0; i < 100; i += 1) {
      expect(generatePin()).toMatch(/^\d{4}$/);
    }
  });

  it("infers grade 1–5 from class name leading digit", () => {
    expect(inferGradeFromClassName("3A")).toBe(3);
    expect(inferGradeFromClassName(" 5B1 ")).toBe(5);
    expect(inferGradeFromClassName("6A")).toBeNull();
    expect(inferGradeFromClassName("Lớp Mầm")).toBeNull();
  });
});
