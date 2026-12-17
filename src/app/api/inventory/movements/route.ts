import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isResponse, requireApiRole, wrapApi } from "@/lib/api";
import { StockMovementType } from "@/types/enums";
import {
  listStockMovements,
  recordStockAdjustment,
} from "@/services/inventory";

const adjustmentSchema = z.object({
  ingredientId: z.string().uuid(),
  type: z.enum(["WASTAGE", "STOCKTAKE_ADJUSTMENT", "RETURN_RESTOCK"]),
  quantity: z.number().positive(),
  direction: z.enum(["IN", "OUT"]).optional(),
  notes: z.string().trim().min(1).max(300),
});

export async function GET(request: NextRequest) {
  return wrapApi(async () => {
    const user = await requireApiRole("OWNER", "MANAGER");
    if (isResponse(user)) return user;

    const { searchParams } = new URL(request.url);
    const typeParam = searchParams.get("type");
    const type =
      typeParam &&
      Object.values(StockMovementType).includes(typeParam as StockMovementType)
        ? (typeParam as StockMovementType)
        : undefined;

    const movements = await listStockMovements(user.organizationId, {
      ingredientId: searchParams.get("ingredientId") || undefined,
      type,
      limit: Number(searchParams.get("limit")) || 60,
    });

    return NextResponse.json({ movements });
  });
}

export async function POST(request: NextRequest) {
  return wrapApi(async () => {
    const user = await requireApiRole("OWNER", "MANAGER");
    if (isResponse(user)) return user;

    const body = adjustmentSchema.parse(await request.json());
    const movement = await recordStockAdjustment(
      user.id,
      user.organizationId,
      body
    );
    return NextResponse.json({ movement }, { status: 201 });
  });
}
