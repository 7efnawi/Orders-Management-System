import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isResponse, requireApiRole, wrapApi } from "@/lib/api";
import { clockOutStaff } from "@/services/staff";

const clockOutSchema = z.object({
  notes: z.string().trim().max(300).nullable().optional(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return wrapApi(async () => {
    const user = await requireApiRole("OWNER", "MANAGER", "CASHIER", "KITCHEN");
    if (isResponse(user)) return user;

    const { id } = await params;
    const raw = await request.json().catch(() => ({}));
    const body = clockOutSchema.parse(raw);
    const attendance = await clockOutStaff(user, id, body.notes);
    return NextResponse.json({ attendance });
  });
}
