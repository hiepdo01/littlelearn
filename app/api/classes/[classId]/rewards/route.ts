import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { assertSameOrigin } from "@/lib/security";
import { requireApiRole } from "@/lib/services/auth";
import { createReward } from "@/lib/services/rewards";
import { createRewardSchema } from "@/lib/validators/rewards";

export async function POST(
  request: Request,
  context: { params: Promise<{ classId: string }> },
) {
  try {
    assertSameOrigin(request);
    const teacher = await requireApiRole("teacher");
    const { classId } = await context.params;
    const body = await request.json();
    const input = createRewardSchema.parse(body);
    const created = await createReward(teacher, classId, input);
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
