// Single Source of Truth لإعدادات المتجر وهوية النظام (Directives §2)
// الكتابة على StoreSettings تمر حصريًا من هنا مع تسجيل التدقيق الذري (Audit)

import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import type { Prisma } from "@prisma/client";

export interface StoreSettingsData {
  id: string;
  storeName: string;
  logoUrl: string | null;
  phone: string | null;
  address: string | null;
  taxNumber: string | null;
  receiptHeader: string | null;
  receiptFooter: string | null;
  currency: string;
  allowTakeaway: boolean;
  soundAlerts: boolean;
  updatedAt: Date;
}

export interface UpdateStoreSettingsInput {
  storeName?: string;
  logoUrl?: string | null;
  phone?: string | null;
  address?: string | null;
  taxNumber?: string | null;
  receiptHeader?: string | null;
  receiptFooter?: string | null;
  currency?: string;
  allowTakeaway?: boolean;
  soundAlerts?: boolean;
}

const DEFAULT_SETTINGS_ID = "default";

const DEFAULT_INITIAL_VALUES = {
  id: DEFAULT_SETTINGS_ID,
  storeName: "Order Control System",
  logoUrl: null,
  phone: null,
  address: null,
  taxNumber: null,
  receiptHeader: null,
  receiptFooter: "شكراً لتعاملكم معنا",
  currency: "ج.م",
  allowTakeaway: true,
  soundAlerts: true,
};

/**
 * جلب إعدادات المتجر الحالية مع إنشاء السجل الافتراضي تلقائيًا في حال عدم وجوده مسبقًا
 */
export async function getStoreSettings(): Promise<StoreSettingsData> {
  let settings = await prisma.storeSettings.findUnique({
    where: { id: DEFAULT_SETTINGS_ID },
  });

  if (!settings) {
    settings = await prisma.storeSettings.create({
      data: DEFAULT_INITIAL_VALUES,
    });
  }

  return settings;
}

/**
 * تحديث إعدادات المتجر داخل معاملة ذرية (Transaction) مع توثيق التغييرات في سجل التدقيق
 */
export async function updateStoreSettings(
  userId: string,
  input: UpdateStoreSettingsInput
): Promise<StoreSettingsData> {
  return prisma.$transaction(async (tx) => {
    // 1. قراءة الحالة السابقة للمقارنة
    const oldSettings = await tx.storeSettings.findUnique({
      where: { id: DEFAULT_SETTINGS_ID },
    });

    const previousValue = oldSettings ?? DEFAULT_INITIAL_VALUES;

    // 2. تحديث السجل أو إنشاؤه في حال لم يكن موجوداً
    const updated = await tx.storeSettings.upsert({
      where: { id: DEFAULT_SETTINGS_ID },
      create: {
        ...DEFAULT_INITIAL_VALUES,
        ...input,
        id: DEFAULT_SETTINGS_ID,
      },
      update: {
        ...(input.storeName !== undefined && { storeName: input.storeName.trim() }),
        ...(input.logoUrl !== undefined && { logoUrl: input.logoUrl?.trim() || null }),
        ...(input.phone !== undefined && { phone: input.phone?.trim() || null }),
        ...(input.address !== undefined && { address: input.address?.trim() || null }),
        ...(input.taxNumber !== undefined && { taxNumber: input.taxNumber?.trim() || null }),
        ...(input.receiptHeader !== undefined && { receiptHeader: input.receiptHeader?.trim() || null }),
        ...(input.receiptFooter !== undefined && { receiptFooter: input.receiptFooter?.trim() || null }),
        ...(input.currency !== undefined && { currency: input.currency.trim() }),
        ...(input.allowTakeaway !== undefined && { allowTakeaway: input.allowTakeaway }),
        ...(input.soundAlerts !== undefined && { soundAlerts: input.soundAlerts }),
      },
    });

    // 3. توثيق التغيير في سجل التدقيق
    await audit(tx, {
      userId,
      action: "UPDATE",
      entityType: "StoreSettings",
      entityId: updated.id,
      oldValue: previousValue as unknown as Prisma.InputJsonValue,
      newValue: updated as unknown as Prisma.InputJsonValue,
    });

    return updated;
  });
}
