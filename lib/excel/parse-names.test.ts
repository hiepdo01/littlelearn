import { describe, expect, it } from "vitest";
import {
  buildImportPreview,
  extractNamesFromSheetRows,
  normalizeImportName,
} from "./parse-names";

describe("Excel import name parsing (SRS FR-07)", () => {
  it("normalizes Unicode NFD Vietnamese strings to NFC and collapses spaces", () => {
    const nfd = "  Đo\u0302\u0303   Thi\u0323   Đa\u0300o  ";
    expect(normalizeImportName(nfd)).toBe("Đỗ Thị Đào");
  });

  it("skips header row and blank cells from column A", () => {
    const rows = [
      ["Họ và tên", "Ghi chú"],
      ["  Nguyễn Văn An  "],
      [""],
      [null],
      ["Trần Minh Bảo"],
    ];
    expect(extractNamesFromSheetRows(rows)).toEqual([
      "Nguyễn Văn An",
      "Trần Minh Bảo",
    ]);
  });

  it("flags short/long names as errors and duplicate names as warnings", () => {
    const result = buildImportPreview(
      ["A", "Nguyễn Văn An", "nguyễn văn an", "Bình thường", "x".repeat(61)],
      ["Bình thường"],
    );
    expect(result.hasErrors).toBe(true);
    expect(result.hasWarnings).toBe(true);
    expect(result.rows[0].error).not.toBeNull();
    expect(result.rows[1].warning).toContain("Trùng tên trong file");
    expect(result.rows[2].warning).toContain("Trùng tên trong file");
    expect(result.rows[3].warning).toContain("Trùng tên đã có trong lớp");
    expect(result.rows[4].error).not.toBeNull();
  });

  it("handles a clean 30-row import without errors or warnings", () => {
    const thirty = Array.from({ length: 30 }, (_, i) => `Học Sinh Giả ${i + 1}`);
    const result = buildImportPreview(thirty, []);
    expect(result.rows).toHaveLength(30);
    expect(result.hasErrors).toBe(false);
    expect(result.hasWarnings).toBe(false);
    expect(result.tooMany).toBe(false);
  });

  it("flags imports exceeding 60 students", () => {
    const sixtyOne = Array.from({ length: 61 }, (_, i) => `Học Sinh ${i + 1}`);
    const result = buildImportPreview(sixtyOne, []);
    expect(result.tooMany).toBe(true);
  });
});
