import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isResponse, requireApiRole, wrapApi } from "@/lib/api";
import { createIngredient, listIngredients } from "@/services/inventory";

const createIngredientSchema = z.object({
  name: z.string().trim().min(1).max(150),
  consumptionUnit: z.string().trim().min(1).max(30).default("g"),
  purchaseUnit: z.string().trim().min(1).max(30).default("kg"),
  conversionFactor: z.number().positive(),
  currentStock: z.number().optional(),
  reorderLevel: z.number().nonnegative().optional(),
  averageCost: z.number().nonnegative().optional(),
});

export async function GET(request: NextRequest) {
  return wrapApi(async () => {
    const user = await requireApiRole("OWNER", "MANAGER");
    if (isResponse(user)) return user;

    const { searchParams } = new URL(request.url);
    const data = await listIngredients(user.organizationId, {
      search: searchParams.get("search") || undefined,
      includeInactive: searchParams.get("includeInactive") === "true",
    });

    return NextResponse.json(data);
  });
}

export async function POST(request: NextRequest) {
  return wrapApi(async () => {
    const user = await requireApiRole("OWNER", "MANAGER");
    if (isResponse(user)) return user;

    const body = createIngredientSchema.parse(await request.json());
    const ingredient = await createIngredient(user.id, user.organizationId, body);
    return NextResponse.json({ ingredient }, { status: 201 });
  });
}
