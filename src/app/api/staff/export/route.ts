import { NextResponse, type NextRequest } from "next/server";
import { isResponse, requireApiRole, wrapApi } from "@/lib/api";
import { listStaffOverview } from "@/services/staff";
import { getStoreSettings } from "@/services/storeSettings";
import { generatePayrollExcelWorkbook } from "@/lib/payrollExcel";

export async function GET(request: NextRequest) {
  return wrapApi(async () => {
    const user = await requireApiRole("OWNER", "MANAGER");
    if (isResponse(user)) return user;

    const { searchParams } = new URL(request.url);
    const month = searchParams.get("month") || undefined;
    const locale = searchParams.get("locale") || "ar";

    const [overview, settings] = await Promise.all([
      listStaffOverview(user.organizationId, month),
      getStoreSettings(user.organizationId),
    ]);

    const buffer = await generatePayrollExcelWorkbook(overview.staff, {
      monthLabel: overview.monthLabel,
      storeName: settings.storeName,
      currency: settings.currency,
      isAr: locale !== "en",
    });

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="payroll-${overview.monthLabel}.xlsx"`,
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });
  });
}
