export const VN_TIME_ZONE = "Asia/Ho_Chi_Minh";

const vnDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: VN_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/**
 * Returns the calendar date (YYYY-MM-DD) in Asia/Ho_Chi_Minh regardless of server timezone.
 */
export function vnDate(date: Date = new Date()): string {
  const parts = vnDateFormatter.formatToParts(date);
  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  const day = parts.find((p) => p.type === "day")?.value;

  if (!year || !month || !day) {
    throw new Error("Failed to format Vietnam local date");
  }

  return `${year}-${month}-${day}`;
}

/**
 * Shifts a YYYY-MM-DD calendar date by `deltaDays` (can be negative) without DST/timezone drift.
 */
export function shiftLocalDate(localDate: string, deltaDays: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(localDate);
  if (!match) {
    throw new Error(`Invalid localDate format: ${localDate}`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = new Date(Date.UTC(year, month - 1, day + deltaDays));
  const y = String(utc.getUTCFullYear()).padStart(4, "0");
  const m = String(utc.getUTCMonth() + 1).padStart(2, "0");
  const d = String(utc.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Returns the Vietnam calendar date `days` before `from`.
 */
export function vnDateDaysAgo(days: number, from: Date = new Date()): string {
  return shiftLocalDate(vnDate(from), -days);
}

/**
 * Formats a YYYY-MM-DD string or Date object as dd/mm/yyyy (NFR-08).
 */
export function formatVnDate(input: string | Date): string {
  const local = typeof input === "string" ? input : vnDate(input);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(local);
  if (!match) {
    throw new Error(`Invalid date for dd/mm/yyyy formatting: ${local}`);
  }
  return `${match[3]}/${match[2]}/${match[1]}`;
}

/**
 * Creates a UTC Date representing a specific wall-clock time in Vietnam (UTC+07:00).
 */
export function vnTimestamp(
  localDate: string,
  hour = 19,
  minute = 0,
): Date {
  const h = String(hour).padStart(2, "0");
  const m = String(minute).padStart(2, "0");
  return new Date(`${localDate}T${h}:${m}:00+07:00`);
}
