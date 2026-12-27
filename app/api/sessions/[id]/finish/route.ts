import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { assertSameOrigin } from "@/lib/security";
import { requireApiRole } from "@/lib/services/auth";
import { finishSession } from "@/lib/services/practice";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const student = await requireApiRole("student");
    const { id } = await context.params;
    const result = await finishSession(student, id);
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
