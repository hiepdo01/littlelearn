import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { assertSameOrigin } from "@/lib/security";
import { requireApiRole } from "@/lib/services/auth";
import { updateEnrollment } from "@/lib/services/teacher";
import { updateEnrollmentSchema } from "@/lib/validators/teacher";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const teacher = await requireApiRole("teacher");
    const { id } = await context.params;
    const body = await request.json();
    const input = updateEnrollmentSchema.parse(body);
    await updateEnrollment(teacher, id, input);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
