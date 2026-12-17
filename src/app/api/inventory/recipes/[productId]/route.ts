import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isResponse, requireApiRole, wrapApi } from "@/lib/api";
import {
  listProductRecipesSummary,
  setProductRecipe,
} from "@/services/inventory";

const putRecipeSchema = z.object({
  items: z.array(
    z.object({
      ingredientId: z.string().uuid(),
      quantity: z.number().positive(),
    })
  ),
});

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ productId: string }> }
) {
  return wrapApi(async () => {
    const user = await requireApiRole("OWNER", "MANAGER");
    if (isResponse(user)) return user;

    const { productId } = await params;
    const all = await listProductRecipesSummary(user.organizationId);
    const recipe = all.find((p) => p.productId === productId);
    if (!recipe) {
      return NextResponse.json(
        { code: "NOT_FOUND", message: "Product recipe not found" },
        { status: 404 }
      );
    }
    return NextResponse.json({ recipe });
  });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ productId: string }> }
) {
  return wrapApi(async () => {
    const user = await requireApiRole("OWNER", "MANAGER");
    if (isResponse(user)) return user;

    const { productId } = await params;
    const body = putRecipeSchema.parse(await request.json());
    const recipe = await setProductRecipe(
      user.id,
      user.organizationId,
      productId,
      body.items
    );
    return NextResponse.json({ recipe });
  });
}
