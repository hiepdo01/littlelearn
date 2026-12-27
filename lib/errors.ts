import { NextResponse } from "next/server";
import { ZodError } from "zod";

export type ErrorCode =
  | "VALIDATION"
  | "UNAUTHENTICATED"
  | "INVALID_CREDENTIALS"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "UNKNOWN_SKILL"
  | "INVALID_CODE"
  | "EMAIL_TAKEN"
  | "DUPLICATE"
  | "ALREADY_RESOLVED"
  | "SESSION_INCOMPLETE"
  | "ALREADY_PENDING"
  | "NOT_ENOUGH_POINTS"
  | "OUT_OF_STOCK"
  | "INVALID_STATE"
  | "LOCKED"
  | "INTERNAL";

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;

  constructor(code: ErrorCode, message: string, status: number) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = status;
  }
}

export function errorResponse(
  code: ErrorCode,
  message: string,
  status: number,
): NextResponse {
  return NextResponse.json({ error: { code, message } }, { status });
}

export function handleApiError(error: unknown): NextResponse {
  if (error instanceof AppError) {
    return errorResponse(error.code, error.message, error.status);
  }

  if (error instanceof ZodError) {
    const firstMessage =
      error.issues[0]?.message ?? "Dữ liệu gửi lên chưa hợp lệ.";
    return errorResponse("VALIDATION", firstMessage, 400);
  }

  if (error instanceof SyntaxError) {
    return errorResponse("VALIDATION", "Dữ liệu JSON không hợp lệ.", 400);
  }

  console.error("Unhandled API error:", error);
  return errorResponse(
    "INTERNAL",
    "Đã xảy ra lỗi hệ thống, vui lòng thử lại sau.",
    500,
  );
}
