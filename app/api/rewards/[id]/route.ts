import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { assertSameOrigin } from "@/lib/security";
import { requireApiRole } from "@/lib/services/auth";
import { updateReward } from "@/lib/services/rewards";
import { updateRewardSchema } from "@/lib/validators/rewards";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const teacher = await requireApiRole("teacher");
    const { id } = await context.params;
    const body = await request.json();
    const input = updateRewardSchema.parse(body);
    await updateReward(teacher, id, input);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
