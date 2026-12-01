import { NextResponse } from "next/server";
import { z } from "zod";
import { isResponse, requireApiRole, wrapApi } from "@/lib/api";
import { updateBrand } from "@/services/menu";

const updateBrandSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  hexColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).nullable().optional(),
  badgeLabel: z.string().trim().max(12).nullable().optional(),
  isDefault: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return wrapApi(async () => {
    const user = await requireApiRole("OWNER", "MANAGER");
    if (isResponse(user)) return user;

    const { id } = await params;
    const body = updateBrandSchema.parse(await request.json());
    const brand = await updateBrand(user.id, user.organizationId, id, body);
    return NextResponse.json({ brand });
  });
}
