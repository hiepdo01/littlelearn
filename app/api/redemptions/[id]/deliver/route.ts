import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { assertSameOrigin } from "@/lib/security";
import { requireApiRole } from "@/lib/services/auth";
import { transitionRedemptionAsTeacher } from "@/lib/services/rewards";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const teacher = await requireApiRole("teacher");
    const { id } = await context.params;
    await transitionRedemptionAsTeacher(teacher, id, "delivered");
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
