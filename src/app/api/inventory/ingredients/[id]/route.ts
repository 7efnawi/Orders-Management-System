import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isResponse, requireApiRole, wrapApi } from "@/lib/api";
import { updateIngredient } from "@/services/inventory";

const updateIngredientSchema = z.object({
  name: z.string().trim().min(1).max(150).optional(),
  consumptionUnit: z.string().trim().min(1).max(30).optional(),
  purchaseUnit: z.string().trim().min(1).max(30).optional(),
  conversionFactor: z.number().positive().optional(),
  reorderLevel: z.number().nonnegative().optional(),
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
    const body = updateIngredientSchema.parse(await request.json());
    const ingredient = await updateIngredient(user.id, user.organizationId, id, body);
    return NextResponse.json({ ingredient });
  });
}
