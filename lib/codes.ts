import { randomInt } from "node:crypto";
import { SAFE_CODE_ALPHABET } from "./contracts";

/**
 * Normalizes a Vietnamese name to NFC, trims, and collapses internal whitespace.
 */
export function normalizeFullName(raw: string): string {
  return raw.normalize("NFC").trim().replace(/\s+/g, " ");
}

/**
 * Removes Vietnamese diacritics and converts đ/Đ explicitly (NFD alone cannot split đ).
 */
export function stripVietnameseDiacritics(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");
}

/**
 * Generates base username per SRS 5.4:
 * "Nguyễn Văn An" -> "annv", "Đỗ Thị Đào" -> "daodt".
 */
export function buildBaseUsername(fullName: string): string {
  const cleaned = stripVietnameseDiacritics(normalizeFullName(fullName))
    .toLowerCase()
    .replace(/[^a-z\s]/g, "")
    .trim();

  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "hs";
  }
  if (parts.length === 1) {
    return parts[0];
  }

  const givenName = parts[parts.length - 1];
  const initials = parts
    .slice(0, -1)
    .map((p) => p[0] ?? "")
    .join("");
  return `${givenName}${initials}`;
}

/**
 * Ensures unique username within a class by appending 2, 3, ... on collision.
 */
export function allocateUniqueUsername(
  fullName: string,
  takenUsernames: Set<string>,
): string {
  const base = buildBaseUsername(fullName);
  if (!takenUsernames.has(base)) {
    takenUsernames.add(base);
    return base;
  }

  let suffix = 2;
  while (takenUsernames.has(`${base}${suffix}`)) {
    suffix += 1;
  }
  const allocated = `${base}${suffix}`;
  takenUsernames.add(allocated);
  return allocated;
}

export function generateCode(length: number): string {
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += SAFE_CODE_ALPHABET[randomInt(0, SAFE_CODE_ALPHABET.length)];
  }
  return out;
}

export function generateClassCode(): string {
  return generateCode(6);
}

export function generateInviteCode(): string {
  return generateCode(8);
}

export function generatePin(): string {
  return String(randomInt(0, 10000)).padStart(4, "0");
}

/**
 * Infers grade (1–5) from the first digit in a class name (e.g. "3A" -> 3).
 */
export function inferGradeFromClassName(name: string): number | null {
  const match = /^\s*([1-5])/.exec(name);
  return match ? Number(match[1]) : null;
}
