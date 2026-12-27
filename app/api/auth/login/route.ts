import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import {
  SESSION_COOKIE_NAME,
  assertSameOrigin,
  getSessionCookieOptions,
} from "@/lib/security";
import { loginAdult } from "@/lib/services/auth";
import { loginSchema } from "@/lib/validators/auth";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await request.json();
    const input = loginSchema.parse(body);
    const result = await loginAdult(input);

    const response = NextResponse.json({ role: result.role });
    response.cookies.set(
      SESSION_COOKIE_NAME,
      result.token,
      getSessionCookieOptions(result.maxAgeSeconds),
    );
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
