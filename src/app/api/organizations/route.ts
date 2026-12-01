import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isResponse, requireApiRole, wrapApi } from "@/lib/api";
import {
  getOrganizationById,
  updateOrganizationName,
} from "@/services/organization";

const updateOrgSchema = z.object({
  name: z.string().trim().min(1).max(120),
});

export async function GET() {
  return wrapApi(async () => {
    const user = await requireApiRole("OWNER", "MANAGER", "CASHIER", "KITCHEN");
    if (isResponse(user)) return user;

    const organization = await getOrganizationById(user.organizationId);
    if (!organization) {
      return NextResponse.json(
        { code: "NOT_FOUND", message: "Organization not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ organization });
  });
}

export async function PATCH(request: NextRequest) {
  return wrapApi(async () => {
    const user = await requireApiRole("OWNER");
    if (isResponse(user)) return user;

    const body = updateOrgSchema.parse(await request.json());
    const organization = await updateOrganizationName(
      user.organizationId,
      user.id,
      body.name
    );

    return NextResponse.json({ organization });
  });
}
