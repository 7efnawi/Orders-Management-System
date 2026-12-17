import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isResponse, requireApiRole, wrapApi } from "@/lib/api";
import { clockInStaff } from "@/services/staff";

const clockInSchema = z.object({
  userId: z.string().uuid().optional(),
  shiftId: z.string().uuid().nullable().optional(),
  notes: z.string().trim().max(300).nullable().optional(),
});

export async function POST(request: NextRequest) {
  return wrapApi(async () => {
    const user = await requireApiRole("OWNER", "MANAGER", "CASHIER", "KITCHEN");
    if (isResponse(user)) return user;

    const raw = await request.json().catch(() => ({}));
    const body = clockInSchema.parse(raw);
    const attendance = await clockInStaff(user, body);
    return NextResponse.json({ attendance }, { status: 201 });
  });
}
