import { describe, expect, it } from "vitest";
import {
  LOCKOUT_DURATION_MS,
  computeLockoutUpdate,
  generateSessionToken,
  hashSessionToken,
  isAllowedOrigin,
  isCurrentlyLocked,
} from "./security";

describe("session tokens", () => {
  it("generates unique random tokens and deterministic SHA-256 hex digests", () => {
    const t1 = generateSessionToken();
    const t2 = generateSessionToken();
    expect(t1).not.toBe(t2);
    expect(t1.length).toBeGreaterThanOrEqual(40);
    expect(hashSessionToken(t1)).toMatch(/^[a-f0-9]{64}$/);
    expect(hashSessionToken(t1)).toBe(hashSessionToken(t1));
    expect(hashSessionToken(t1)).not.toBe(hashSessionToken(t2));
  });
});

describe("lockout logic", () => {
  it("does not lock before 5 consecutive failures", () => {
    const now = new Date("2026-12-27T10:00:00Z");
    const r = computeLockoutUpdate(3, now);
    expect(r.failedAttempts).toBe(4);
    expect(r.lockedUntil).toBeNull();
    expect(r.lockedNow).toBe(false);
  });

  it("locks for 15 minutes on the 5th consecutive failure", () => {
    const now = new Date("2026-12-27T10:00:00Z");
    const r = computeLockoutUpdate(4, now);
    expect(r.failedAttempts).toBe(5);
    expect(r.lockedNow).toBe(true);
    expect(r.lockedUntil?.getTime()).toBe(now.getTime() + LOCKOUT_DURATION_MS);
    expect(isCurrentlyLocked(r.lockedUntil, new Date("2026-12-27T10:14:59Z"))).toBe(true);
    expect(isCurrentlyLocked(r.lockedUntil, new Date("2026-12-27T10:15:00Z"))).toBe(false);
  });
});

describe("isAllowedOrigin (NFR-03)", () => {
  it("allows matching Origin and Host", () => {
    const headers = new Headers({
      host: "localhost:3000",
      origin: "http://localhost:3000",
      "sec-fetch-site": "same-origin",
    });
    expect(isAllowedOrigin(headers)).toBe(true);
  });

  it("uses x-forwarded-host when behind Vercel proxy", () => {
    const headers = new Headers({
      host: "internal.vercel.app",
      "x-forwarded-host": "littlelearn-eta.vercel.app, proxy.internal",
      origin: "https://littlelearn-eta.vercel.app",
    });
    expect(isAllowedOrigin(headers)).toBe(true);
  });

  it("rejects mismatched Origin", () => {
    const headers = new Headers({
      host: "littlelearn-eta.vercel.app",
      origin: "https://evil.example",
    });
    expect(isAllowedOrigin(headers)).toBe(false);
  });

  it("rejects null Origin and cross-site sec-fetch-site", () => {
    expect(
      isAllowedOrigin(
        new Headers({ host: "localhost:3000", origin: "null" }),
      ),
    ).toBe(false);
    expect(
      isAllowedOrigin(
        new Headers({
          host: "localhost:3000",
          "sec-fetch-site": "cross-site",
        }),
      ),
    ).toBe(false);
  });

  it("rejects cookie-bearing mutation with neither Origin nor Referer", () => {
    const headers = new Headers({
      host: "localhost:3000",
      cookie: "ll_session=abc",
    });
    expect(isAllowedOrigin(headers)).toBe(false);
  });

  it("allows cookieless request without Origin/Referer (e.g. non-browser API smoke check)", () => {
    const headers = new Headers({
      host: "localhost:3000",
    });
    expect(isAllowedOrigin(headers)).toBe(true);
  });

  it("falls back to Referer when Origin is absent", () => {
    expect(
      isAllowedOrigin(
        new Headers({
          host: "localhost:3000",
          referer: "http://localhost:3000/login",
          cookie: "ll_session=abc",
        }),
      ),
    ).toBe(true);
    expect(
      isAllowedOrigin(
        new Headers({
          host: "localhost:3000",
          referer: "https://evil.example/phish",
          cookie: "ll_session=abc",
        }),
      ),
    ).toBe(false);
  });
});
