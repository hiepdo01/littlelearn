import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import {
  SESSION_COOKIE_NAME,
  assertSameOrigin,
  getExpiredCookieOptions,
} from "@/lib/security";
import { logoutByToken } from "@/lib/services/auth";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    await logoutByToken(rawToken);

    const response = new NextResponse(null, { status: 204 });
    response.cookies.set(SESSION_COOKIE_NAME, "", getExpiredCookieOptions());
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
