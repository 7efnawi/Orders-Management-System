import { NextResponse, type NextRequest } from "next/server";
import { isResponse, requireApiRole, wrapApi } from "@/lib/api";
import {
  listStaffAdjustments,
  listStaffAttendance,
  listStaffOverview,
} from "@/services/staff";

export async function GET(request: NextRequest) {
  return wrapApi(async () => {
    const user = await requireApiRole("OWNER", "MANAGER");
    if (isResponse(user)) return user;

    const month = new URL(request.url).searchParams.get("month") || undefined;
    const [overview, attendances, adjustments] = await Promise.all([
      listStaffOverview(user.organizationId, month),
      listStaffAttendance(user.organizationId, 40),
      listStaffAdjustments(user.organizationId, month),
    ]);

    return NextResponse.json({
      ...overview,
      attendances,
      adjustments,
    });
  });
}
