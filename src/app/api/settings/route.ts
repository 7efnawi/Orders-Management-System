import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isResponse, requireApiRole, wrapApi } from "@/lib/api";
import { getStoreSettings, updateStoreSettings } from "@/services/storeSettings";

export const updateStoreSettingsSchema = z.object({
  storeName: z.string().min(1, "اسم المطعم مطلوب").max(100).optional(),
  logoUrl: z.string().url("رابط الشعار غير صالح").or(z.literal("")).nullable().optional(),
  phone: z.string().max(50).nullable().optional(),
  address: z.string().max(255).nullable().optional(),
  taxNumber: z.string().max(50).nullable().optional(),
  receiptHeader: z.string().max(500).nullable().optional(),
  receiptFooter: z.string().max(500).nullable().optional(),
  currency: z.string().min(1).max(10).optional(),
  allowTakeaway: z.boolean().optional(),
  soundAlerts: z.boolean().optional(),
});

export async function GET() {
  return wrapApi(async () => {
    const user = await requireApiRole("OWNER", "MANAGER", "CASHIER");
    if (isResponse(user)) return user;

    const settings = await getStoreSettings();
    return NextResponse.json({ success: true, settings });
  });
}

export async function PATCH(request: NextRequest) {
  return wrapApi(async () => {
    const user = await requireApiRole("OWNER", "MANAGER");
    if (isResponse(user)) return user;

    const body = updateStoreSettingsSchema.parse(await request.json());
    const updated = await updateStoreSettings(user.id, body);
    return NextResponse.json({ success: true, settings: updated });
  });
}
