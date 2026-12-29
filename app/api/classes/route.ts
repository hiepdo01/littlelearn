import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { assertSameOrigin } from "@/lib/security";
import { requireApiRole } from "@/lib/services/auth";
import { createClass } from "@/lib/services/teacher";
import { createClassSchema } from "@/lib/validators/teacher";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const teacher = await requireApiRole("teacher");
    const body = await request.json();
    const input = createClassSchema.parse(body);
    const created = await createClass(teacher, input);
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
