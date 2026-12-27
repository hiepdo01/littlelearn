import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { assertSameOrigin } from "@/lib/security";
import { requireApiRole } from "@/lib/services/auth";
import { createOrResumeSession } from "@/lib/services/practice";
import { createSessionSchema } from "@/lib/validators/practice";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const student = await requireApiRole("student");
    const body = await request.json();
    const { skillCode } = createSessionSchema.parse(body);
    const data = await createOrResumeSession(student, skillCode);
    return NextResponse.json(data);
  } catch (error) {
    return handleApiError(error);
  }
}
