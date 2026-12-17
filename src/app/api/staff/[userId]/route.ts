import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isResponse, requireApiRole, wrapApi } from "@/lib/api";
import { STAFF_PERMISSIONS } from "@/lib/payroll";
import { updateStaffCompensationAndPermissions } from "@/services/staff";

const updateStaffSchema = z.object({
  permissions: z.array(z.enum(STAFF_PERMISSIONS)).optional(),
  baseSalary: z.number().nonnegative().optional(),
  hourlyRate: z.number().nonnegative().optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  return wrapApi(async () => {
    const user = await requireApiRole("OWNER", "MANAGER");
    if (isResponse(user)) return user;

    const { userId } = await params;
    const body = updateStaffSchema.parse(await request.json());
    const updated = await updateStaffCompensationAndPermissions(user, userId, body);
    return NextResponse.json({ staff: updated });
  });
}
