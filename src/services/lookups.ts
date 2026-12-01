import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import { assertTenantScope } from "@/lib/auth";

export interface PlatformLookup {
  id: string;
  name: string;
  key: string | null;
  hexColor: string | null;
  commissionRate: number;
  isDirect: boolean;
  isActive: boolean;
}

export interface DeliveryZoneLookup {
  id: string;
  name: string;
  fee: number;
  isActive: boolean;
}

export interface DeliveryDriverLookup {
  id: string;
  name: string;
  type: string;
  isActive: boolean;
}

export const STARTER_PLATFORMS = [
  { name: "Direct Phone", key: "phone", hexColor: "#0284c7", commissionRate: 0, isDirect: true },
  { name: "Talabat", key: "talabat", hexColor: "#ff5a00", commissionRate: 20, isDirect: false },
  { name: "WhatsApp", key: "whatsapp", hexColor: "#16a34a", commissionRate: 0, isDirect: true },
] as const;

function serializePlatform(p: {
  id: string;
  name: string;
  key: string | null;
  hexColor: string | null;
  commissionRate: Prisma.Decimal | number;
  isDirect: boolean;
  isActive: boolean;
}): PlatformLookup {
  return {
    id: p.id,
    name: p.name,
    key: p.key,
    hexColor: p.hexColor,
    commissionRate: Number(p.commissionRate ?? 0),
    isDirect: p.isDirect,
    isActive: p.isActive,
  };
}

function normalizePlatformKey(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

/**
 * Lists sales channels / platforms for an organization.
 * Seeds starter channels ONLY when an organization has zero platforms; custom channels are preserved.
 */
export async function listPlatforms(
  organizationId: string,
  includeInactive = false
): Promise<PlatformLookup[]> {
  const existingCount = await prisma.platform.count({
    where: { organizationId },
  });

  if (existingCount === 0) {
    await prisma.platform.createMany({
      data: STARTER_PLATFORMS.map((p) => ({
        organizationId,
        name: p.name,
        key: p.key,
        hexColor: p.hexColor,
        commissionRate: new Prisma.Decimal(p.commissionRate),
        isDirect: p.isDirect,
        isActive: true,
      })),
      skipDuplicates: true,
    });
  }

  const rows = await prisma.platform.findMany({
    where: {
      organizationId,
      ...(includeInactive ? {} : { isActive: true }),
    },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      name: true,
      key: true,
      hexColor: true,
      commissionRate: true,
      isDirect: true,
      isActive: true,
    },
  });

  return rows.map(serializePlatform);
}

export interface PlatformInput {
  name: string;
  key?: string | null;
  hexColor?: string | null;
  commissionRate?: number;
  isDirect?: boolean;
}

export async function createPlatform(
  userId: string,
  organizationId: string,
  input: PlatformInput
): Promise<PlatformLookup> {
  const name = input.name?.trim();
  if (!name) throw new Error("INVALID_NAME: Platform name is required");

  const commissionRate = input.commissionRate ?? 0;
  if (isNaN(commissionRate) || commissionRate < 0 || commissionRate > 100) {
    throw new Error("INVALID_COMMISSION: Commission rate must be between 0 and 100");
  }

  const key = input.key?.trim() ? normalizePlatformKey(input.key) : normalizePlatformKey(name) || null;

  const existing = await prisma.platform.findFirst({
    where: {
      organizationId,
      OR: [
        { name: { equals: name, mode: "insensitive" } },
        ...(key ? [{ key }] : []),
      ],
    },
  });
  if (existing) {
    throw new Error("DUPLICATE_PLATFORM: Platform name or key already exists");
  }

  const created = await prisma.$transaction(async (tx) => {
    const p = await tx.platform.create({
      data: {
        organizationId,
        name,
        key,
        hexColor: input.hexColor?.trim() || null,
        commissionRate: new Prisma.Decimal(commissionRate),
        isDirect: Boolean(input.isDirect),
        isActive: true,
      },
    });
    await audit(tx, {
      organizationId,
      userId,
      action: "CREATE",
      entityType: "Platform",
      entityId: p.id,
      newValue: {
        name: p.name,
        key: p.key,
        commissionRate: Number(p.commissionRate),
        isDirect: p.isDirect,
      },
    });
    return p;
  });

  return serializePlatform(created);
}

export async function updatePlatform(
  userId: string,
  organizationId: string,
  platformId: string,
  data: Partial<PlatformInput> & { isActive?: boolean }
): Promise<PlatformLookup> {
  const before = await prisma.platform.findUnique({ where: { id: platformId } });
  assertTenantScope(before?.organizationId, organizationId);
  if (!before) throw new Error("NOT_FOUND: Platform not found");

  if (data.commissionRate !== undefined && (isNaN(data.commissionRate) || data.commissionRate < 0 || data.commissionRate > 100)) {
    throw new Error("INVALID_COMMISSION: Commission rate must be between 0 and 100");
  }

  const patch: Prisma.PlatformUpdateInput = {};
  if (data.name !== undefined) {
    const trimmed = data.name.trim();
    if (!trimmed) throw new Error("INVALID_NAME: Platform name cannot be empty");
    patch.name = trimmed;
  }
  if (data.key !== undefined) {
    patch.key = data.key ? normalizePlatformKey(data.key) || null : null;
  }
  if (data.hexColor !== undefined) {
    patch.hexColor = data.hexColor?.trim() || null;
  }
  if (data.commissionRate !== undefined) {
    patch.commissionRate = new Prisma.Decimal(data.commissionRate);
  }
  if (data.isDirect !== undefined) {
    patch.isDirect = data.isDirect;
  }
  if (data.isActive !== undefined) {
    patch.isActive = data.isActive;
  }

  const updated = await prisma.$transaction(async (tx) => {
    const after = await tx.platform.update({
      where: { id: platformId },
      data: patch,
    });
    await audit(tx, {
      organizationId,
      userId,
      action: "UPDATE",
      entityType: "Platform",
      entityId: platformId,
      oldValue: {
        name: before.name,
        commissionRate: Number(before.commissionRate),
        hexColor: before.hexColor,
        isActive: before.isActive,
      },
      newValue: {
        name: after.name,
        commissionRate: Number(after.commissionRate),
        hexColor: after.hexColor,
        isActive: after.isActive,
      },
    });
    return after;
  });

  return serializePlatform(updated);
}

export async function listDeliveryZones(organizationId: string): Promise<DeliveryZoneLookup[]> {
  const zones = await prisma.deliveryZone.findMany({
    where: { organizationId, isActive: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true, fee: true, isActive: true },
  });

  return zones.map((z) => ({
    id: z.id,
    name: z.name,
    fee: Number(z.fee),
    isActive: z.isActive,
  }));
}

export async function listDeliveryDrivers(organizationId: string): Promise<DeliveryDriverLookup[]> {
  return prisma.deliveryDriver.findMany({
    where: { organizationId, isActive: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true, type: true, isActive: true },
  });
}
