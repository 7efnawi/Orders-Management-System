import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isResponse, requireApiRole, wrapApi } from "@/lib/api";
import { updatePlatform } from "@/services/lookups";

const updatePlatformSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  key: z.string().trim().max(60).nullable().optional(),
  hexColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).nullable().optional(),
  commissionRate: z.number().min(0).max(100).optional(),
  isDirect: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return wrapApi(async () => {
    const user = await requireApiRole("OWNER", "MANAGER");
    if (isResponse(user)) return user;

    const { id } = await params;
    const body = updatePlatformSchema.parse(await request.json());
    const platform = await updatePlatform(user.id, user.organizationId, id, body);
    return NextResponse.json({ platform });
  });
}
