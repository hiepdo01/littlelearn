import { createHash, randomBytes } from "node:crypto";
import { AppError } from "./errors";

export const SESSION_COOKIE_NAME = "ll_session";
export const ADULT_SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60; // 7 days (FR-01)
export const STUDENT_SESSION_MAX_AGE_SECONDS = 12 * 60 * 60; // 12 hours (FR-02)
export const MAX_FAILED_LOGIN_ATTEMPTS = 5;
export const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes

export function generateSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function getSessionCookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSeconds,
    expires: new Date(Date.now() + maxAgeSeconds * 1000),
  };
}

export function getExpiredCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  };
}

export function computeLockoutUpdate(
  currentFailedAttempts: number,
  now: Date = new Date(),
): { failedAttempts: number; lockedUntil: Date | null; lockedNow: boolean } {
  const nextAttempts = currentFailedAttempts + 1;
  if (nextAttempts >= MAX_FAILED_LOGIN_ATTEMPTS) {
    return {
      failedAttempts: nextAttempts,
      lockedUntil: new Date(now.getTime() + LOCKOUT_DURATION_MS),
      lockedNow: true,
    };
  }
  return {
    failedAttempts: nextAttempts,
    lockedUntil: null,
    lockedNow: false,
  };
}

export function isCurrentlyLocked(
  lockedUntil: Date | null,
  now: Date = new Date(),
): boolean {
  return lockedUntil !== null && lockedUntil.getTime() > now.getTime();
}

function getExpectedHost(headers: Headers): string | null {
  const forwardedHost = headers.get("x-forwarded-host");
  if (forwardedHost) {
    const first = forwardedHost.split(",")[0]?.trim();
    if (first) return first.toLowerCase();
  }
  const host = headers.get("host")?.trim();
  return host ? host.toLowerCase() : null;
}

/**
 * Verifies same-origin for mutating requests (NFR-03 CSRF mitigation).
 */
export function isAllowedOrigin(headers: Headers): boolean {
  const secFetchSite = headers.get("sec-fetch-site")?.toLowerCase();
  if (secFetchSite && secFetchSite !== "same-origin" && secFetchSite !== "none") {
    return false;
  }

  const expectedHost = getExpectedHost(headers);
  const origin = headers.get("origin");
  if (origin !== null) {
    if (!expectedHost || origin === "null") {
      return false;
    }
    try {
      const originUrl = new URL(origin);
      return originUrl.host.toLowerCase() === expectedHost;
    } catch {
      return false;
    }
  }

  const referer = headers.get("referer");
  if (referer !== null) {
    if (!expectedHost) {
      return false;
    }
    try {
      const refererUrl = new URL(referer);
      return refererUrl.host.toLowerCase() === expectedHost;
    } catch {
      return false;
    }
  }

  // Missing Origin and Referer: reject cookie-authenticated browser mutations.
  const hasCookie = Boolean(headers.get("cookie"));
  return !hasCookie;
}

export function assertSameOrigin(request: Request): void {
  if (!isAllowedOrigin(request.headers)) {
    throw new AppError("FORBIDDEN", "Yêu cầu không hợp lệ.", 403);
  }
}

export function isDemoModeEnabled(): boolean {
  return process.env.DEMO_MODE === "true";
}
