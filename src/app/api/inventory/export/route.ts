import { NextResponse, type NextRequest } from "next/server";
import { isResponse, requireApiRole, wrapApi } from "@/lib/api";
import { listIngredients } from "@/services/inventory";
import { getStoreSettings } from "@/services/storeSettings";
import { generateInventoryExcelWorkbook } from "@/lib/inventoryExcel";

export async function GET(request: NextRequest) {
  return wrapApi(async () => {
    const user = await requireApiRole("OWNER", "MANAGER");
    if (isResponse(user)) return user;

    const locale = new URL(request.url).searchParams.get("locale") || "ar";
    const [{ ingredients }, settings] = await Promise.all([
      listIngredients(user.organizationId, { includeInactive: false }),
      getStoreSettings(user.organizationId),
    ]);

    const buffer = await generateInventoryExcelWorkbook(ingredients, {
      storeName: settings.storeName,
      currency: settings.currency,
      isAr: locale !== "en",
    });

    const today = new Date().toISOString().slice(0, 10);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="inventory-${today}.xlsx"`,
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });
  });
}
