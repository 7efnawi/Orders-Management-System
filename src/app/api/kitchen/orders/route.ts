import { NextResponse, type NextRequest } from "next/server";
import { requireApiRole, isResponse, wrapApi } from "@/lib/api";
import { listKitchenOrders } from "@/services/orders";

export async function GET(req: NextRequest) {
  return wrapApi(async () => {
    const user = await requireApiRole("OWNER", "MANAGER", "KITCHEN");
    if (isResponse(user)) return user;

    const { searchParams } = new URL(req.url);
    const brandId = searchParams.get("brandId") || undefined;
    const includeReady = searchParams.get("includeReady") === "true";

    const orders = await listKitchenOrders(user.organizationId, {
      brandId,
      includeReady,
    });

    return NextResponse.json(orders);
  });
}
