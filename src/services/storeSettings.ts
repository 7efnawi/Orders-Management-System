// Single Source of Truth لإعدادات المتجر وهوية النظام (Directives §2)
// الكتابة على StoreSettings تمر حصريًا من هنا مع تسجيل التدقيق الذري (Audit)

import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import { Prisma } from "@prisma/client";
import { DEFAULT_ORGANIZATION_ID } from "./organization";

export interface StoreSettingsData {
  id: string;
  organizationId: string;
  storeName: string;
  logoUrl: string | null;
  phone: string | null;
  address: string | null;
  taxNumber: string | null;
  taxRate: number;
  receiptHeader: string | null;
  receiptFooter: string | null;
  currency: string;
  currencyCode: string;
  defaultLocale: string;
  industryPreset: string;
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
  taxRate?: number;
  receiptHeader?: string | null;
  receiptFooter?: string | null;
  currency?: string;
  currencyCode?: string;
  defaultLocale?: string;
  industryPreset?: string;
  allowTakeaway?: boolean;
  soundAlerts?: boolean;
}

function buildDefaultSettingsValues(organizationId: string) {
  return {
    organizationId,
    storeName: "Order Control System",
    logoUrl: null,
    phone: null,
    address: null,
    taxNumber: null,
    taxRate: new Prisma.Decimal(0),
    receiptHeader: null,
    receiptFooter: "شكراً لتعاملكم معنا",
    currency: "ج.م",
    currencyCode: "EGP",
    defaultLocale: "ar",
    industryPreset: "general",
    allowTakeaway: true,
    soundAlerts: true,
  };
}

function serializeStoreSettings(raw: {
  id: string;
  organizationId: string;
  storeName: string;
  logoUrl: string | null;
  phone: string | null;
  address: string | null;
  taxNumber: string | null;
  taxRate: Prisma.Decimal | number;
  receiptHeader: string | null;
  receiptFooter: string | null;
  currency: string;
  currencyCode: string;
  defaultLocale: string;
  industryPreset: string;
  allowTakeaway: boolean;
  soundAlerts: boolean;
  updatedAt: Date;
}): StoreSettingsData {
  return {
    ...raw,
    taxRate: Number(raw.taxRate ?? 0),
  };
}

/**
 * جلب إعدادات المتجر الحالية لمساحة عمل محددة مع إنشائها تلقائياً إن لم توجد
 */
export async function getStoreSettings(
  organizationId: string = DEFAULT_ORGANIZATION_ID
): Promise<StoreSettingsData> {
  let settings = await prisma.storeSettings.findUnique({
    where: { organizationId },
  });

  if (!settings) {
    settings = await prisma.storeSettings.create({
      data: buildDefaultSettingsValues(organizationId),
    });
  }

  return serializeStoreSettings(settings);
}

/**
 * تحديث إعدادات المتجر داخل معاملة ذرية (Transaction) مع توثيق التغييرات في سجل التدقيق
 */
export async function updateStoreSettings(
  userId: string,
  organizationId: string,
  input: UpdateStoreSettingsInput
): Promise<StoreSettingsData> {
  if (input.taxRate !== undefined && (isNaN(input.taxRate) || input.taxRate < 0 || input.taxRate > 100)) {
    throw new Error("INVALID_TAX_RATE: Tax rate must be between 0 and 100");
  }

  return prisma.$transaction(async (tx) => {
    const oldSettings = await tx.storeSettings.findUnique({
      where: { organizationId },
    });

    const defaults = buildDefaultSettingsValues(organizationId);
    const previousValue = oldSettings ?? defaults;

    const updated = await tx.storeSettings.upsert({
      where: { organizationId },
      create: {
        ...defaults,
        ...(input.storeName !== undefined && { storeName: input.storeName.trim() }),
        ...(input.logoUrl !== undefined && { logoUrl: input.logoUrl?.trim() || null }),
        ...(input.phone !== undefined && { phone: input.phone?.trim() || null }),
        ...(input.address !== undefined && { address: input.address?.trim() || null }),
        ...(input.taxNumber !== undefined && { taxNumber: input.taxNumber?.trim() || null }),
        ...(input.taxRate !== undefined && { taxRate: new Prisma.Decimal(input.taxRate) }),
        ...(input.receiptHeader !== undefined && { receiptHeader: input.receiptHeader?.trim() || null }),
        ...(input.receiptFooter !== undefined && { receiptFooter: input.receiptFooter?.trim() || null }),
        ...(input.currency !== undefined && { currency: input.currency.trim() }),
        ...(input.currencyCode !== undefined && { currencyCode: input.currencyCode.trim().toUpperCase() }),
        ...(input.defaultLocale !== undefined && { defaultLocale: input.defaultLocale.trim() }),
        ...(input.industryPreset !== undefined && { industryPreset: input.industryPreset.trim() }),
        ...(input.allowTakeaway !== undefined && { allowTakeaway: input.allowTakeaway }),
        ...(input.soundAlerts !== undefined && { soundAlerts: input.soundAlerts }),
      },
      update: {
        ...(input.storeName !== undefined && { storeName: input.storeName.trim() }),
        ...(input.logoUrl !== undefined && { logoUrl: input.logoUrl?.trim() || null }),
        ...(input.phone !== undefined && { phone: input.phone?.trim() || null }),
        ...(input.address !== undefined && { address: input.address?.trim() || null }),
        ...(input.taxNumber !== undefined && { taxNumber: input.taxNumber?.trim() || null }),
        ...(input.taxRate !== undefined && { taxRate: new Prisma.Decimal(input.taxRate) }),
        ...(input.receiptHeader !== undefined && { receiptHeader: input.receiptHeader?.trim() || null }),
        ...(input.receiptFooter !== undefined && { receiptFooter: input.receiptFooter?.trim() || null }),
        ...(input.currency !== undefined && { currency: input.currency.trim() }),
        ...(input.currencyCode !== undefined && { currencyCode: input.currencyCode.trim().toUpperCase() }),
        ...(input.defaultLocale !== undefined && { defaultLocale: input.defaultLocale.trim() }),
        ...(input.industryPreset !== undefined && { industryPreset: input.industryPreset.trim() }),
        ...(input.allowTakeaway !== undefined && { allowTakeaway: input.allowTakeaway }),
        ...(input.soundAlerts !== undefined && { soundAlerts: input.soundAlerts }),
      },
    });

    await audit(tx, {
      organizationId,
      userId,
      action: "UPDATE",
      entityType: "StoreSettings",
      entityId: updated.id,
      oldValue: previousValue as unknown as Prisma.InputJsonValue,
      newValue: updated as unknown as Prisma.InputJsonValue,
    });

    return serializeStoreSettings(updated);
  });
}
