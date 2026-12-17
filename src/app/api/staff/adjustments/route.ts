import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isResponse, requireApiRole, wrapApi } from "@/lib/api";
import { StaffAdjustmentType } from "@/types/enums";
import {
  createStaffAdjustment,
  listStaffAdjustments,
} from "@/services/staff";

const createAdjustmentSchema = z.object({
  userId: z.string().uuid(),
  type: z.enum([
    StaffAdjustmentType.BONUS,
    StaffAdjustmentType.ADVANCE,
    StaffAdjustmentType.DEDUCTION,
  ]),
  amount: z.number().positive(),
  reason: z.string().trim().min(1).max(300),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export async function GET(request: NextRequest) {
  return wrapApi(async () => {
    const user = await requireApiRole("OWNER", "MANAGER");
    if (isResponse(user)) return user;

    const month = new URL(request.url).searchParams.get("month") || undefined;
    const adjustments = await listStaffAdjustments(user.organizationId, month);
    return NextResponse.json({ adjustments });
  });
}

export async function POST(request: NextRequest) {
  return wrapApi(async () => {
    const user = await requireApiRole("OWNER", "MANAGER");
    if (isResponse(user)) return user;

    const body = createAdjustmentSchema.parse(await request.json());
    const adjustment = await createStaffAdjustment(user, body);
    return NextResponse.json({ adjustment }, { status: 201 });
  });
}
