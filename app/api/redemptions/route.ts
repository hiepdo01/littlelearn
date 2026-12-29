import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { assertSameOrigin } from "@/lib/security";
import { requireApiRole } from "@/lib/services/auth";
import { createRedemption } from "@/lib/services/rewards";
import { createRedemptionSchema } from "@/lib/validators/rewards";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const student = await requireApiRole("student");
    const body = await request.json();
    const { rewardId } = createRedemptionSchema.parse(body);
    const result = await createRedemption(student, rewardId);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
