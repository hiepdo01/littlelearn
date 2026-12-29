import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { assertSameOrigin } from "@/lib/security";
import { requireApiRole } from "@/lib/services/auth";
import { createStudentsInClass } from "@/lib/services/teacher";
import { createStudentsSchema } from "@/lib/validators/teacher";

export async function POST(
  request: Request,
  context: { params: Promise<{ classId: string }> },
) {
  try {
    assertSameOrigin(request);
    const teacher = await requireApiRole("teacher");
    const { classId } = await context.params;
    const body = await request.json();
    const { names } = createStudentsSchema.parse(body);
    const students = await createStudentsInClass(teacher, classId, names);
    return NextResponse.json({ students }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
