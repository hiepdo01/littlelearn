import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { assertSameOrigin } from "@/lib/security";
import { requireApiRole } from "@/lib/services/auth";
import { submitAnswer } from "@/lib/services/practice";
import { submitAnswerSchema } from "@/lib/validators/practice";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const student = await requireApiRole("student");
    const { id } = await context.params;
    const body = await request.json();
    const input = submitAnswerSchema.parse(body);
    const result = await submitAnswer(
      student,
      id,
      input.questionId,
      input.answer,
    );
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
