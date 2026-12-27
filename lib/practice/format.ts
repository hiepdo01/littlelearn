/**
 * Formats integers >= 10,000 with space thousands grouping (e.g. "12 345") per SRS 5.3.
 */
export function formatMathNumber(value: number): string {
  const abs = Math.abs(Math.trunc(value));
  const raw = String(abs);
  const formatted =
    abs >= 10_000 ? raw.replace(/\B(?=(\d{3})+(?!\d))/g, " ") : raw;
  return value < 0 ? `−${formatted}` : formatted;
}

/**
 * Counts how many base-10 columns produce a carry when adding `a + b` from right to left.
 */
export function countAddCarries(a: number, b: number): number {
  let x = a;
  let y = b;
  let carry = 0;
  let carries = 0;

  while (x > 0 || y > 0) {
    const sum = (x % 10) + (y % 10) + carry;
    if (sum >= 10) {
      carry = 1;
      carries += 1;
    } else {
      carry = 0;
    }
    x = Math.floor(x / 10);
    y = Math.floor(y / 10);
  }

  return carries;
}

/**
 * Counts how many base-10 columns require borrowing when subtracting `a - b` (a >= b >= 0).
 */
export function countSubBorrows(a: number, b: number): number {
  let x = a;
  let y = b;
  let borrow = 0;
  let borrows = 0;

  while (x > 0 || y > 0) {
    const diff = (x % 10) - (y % 10) - borrow;
    if (diff < 0) {
      borrow = 1;
      borrows += 1;
    } else {
      borrow = 0;
    }
    x = Math.floor(x / 10);
    y = Math.floor(y / 10);
  }

  return borrows;
}
