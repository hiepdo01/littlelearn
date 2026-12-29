import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { assertSameOrigin } from "@/lib/security";
import { requireApiRole } from "@/lib/services/auth";
import { resetEnrollmentPin } from "@/lib/services/teacher";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const teacher = await requireApiRole("teacher");
    const { id } = await context.params;
    const result = await resetEnrollmentPin(teacher, id);
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
