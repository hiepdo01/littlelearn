import { MAX_IMPORT_STUDENTS } from "@/lib/contracts";

export type ImportPreviewRow = {
  id: string;
  raw: string;
  normalized: string;
  error: string | null;
  warning: string | null;
};

/**
 * Browser-safe Unicode NFC normalization + trim + collapsing whitespace.
 */
export function normalizeImportName(raw: string): string {
  return raw.normalize("NFC").trim().replace(/\s+/g, " ");
}

/**
 * Extracts raw non-empty string values from column A of sheet 1.
 * Skips the first row when it matches the template header "Họ và tên".
 */
export function extractNamesFromSheetRows(sheetRows: unknown[][]): string[] {
  const names: string[] = [];
  for (let i = 0; i < sheetRows.length; i += 1) {
    const cell = sheetRows[i]?.[0];
    if (cell === null || cell === undefined) continue;
    const text = normalizeImportName(String(cell));
    if (!text) continue;
    if (i === 0 && text.toLowerCase() === "họ và tên") continue;
    names.push(text);
  }
  return names;
}

/**
 * Builds validation & duplicate preview rows per SRS FR-07.
 */
export function buildImportPreview(
  rawNames: string[],
  existingClassNames: string[],
): {
  rows: ImportPreviewRow[];
  hasErrors: boolean;
  hasWarnings: boolean;
  tooMany: boolean;
} {
  const existingSet = new Set(
    existingClassNames.map((n) => normalizeImportName(n).toLowerCase()),
  );
  const countsInFile = new Map<string, number>();
  const normalizedList = rawNames.map((raw) => normalizeImportName(raw));

  for (const name of normalizedList) {
    if (!name) continue;
    const key = name.toLowerCase();
    countsInFile.set(key, (countsInFile.get(key) ?? 0) + 1);
  }

  const rows: ImportPreviewRow[] = normalizedList.map((normalized, idx) => {
    const key = normalized.toLowerCase();
    let error: string | null = null;
    if (normalized.length < 2) {
      error = "Tên phải có ít nhất 2 ký tự.";
    } else if (normalized.length > 60) {
      error = "Tên tối đa 60 ký tự.";
    }

    const warnings: string[] = [];
    if (!error) {
      if ((countsInFile.get(key) ?? 0) > 1) {
        warnings.push("Trùng tên trong file");
      }
      if (existingSet.has(key)) {
        warnings.push("Trùng tên đã có trong lớp");
      }
    }

    return {
      id: `row-${idx}-${normalized.slice(0, 10)}`,
      raw: rawNames[idx] ?? "",
      normalized,
      error,
      warning: warnings.length > 0 ? warnings.join(" · ") : null,
    };
  });

  const hasErrors = rows.some((r) => r.error !== null);
  const hasWarnings = rows.some((r) => r.warning !== null);
  const tooMany = rows.length > MAX_IMPORT_STUDENTS;

  return { rows, hasErrors, hasWarnings, tooMany };
}
