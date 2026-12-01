import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import type { OrganizationPlan } from "@/types/enums";

export const DEFAULT_ORGANIZATION_ID = "00000000-0000-0000-0000-000000000001";
export const DEFAULT_ORGANIZATION_SLUG = "default";

type DbClient = Prisma.TransactionClient | typeof prisma;

export interface OrganizationSummary {
  id: string;
  name: string;
  slug: string;
  plan: OrganizationPlan;
  isActive: boolean;
  createdAt: Date;
}

export interface RegisterOrganizationInput {
  organizationName: string;
  ownerEmail: string;
  ownerName?: string;
  currency?: string;
  currencyCode?: string;
  taxRate?: number;
  industryPreset?: string;
  defaultBrandName?: string;
}

function slugifyOrgName(name: string): string {
  const base = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return base || "workspace";
}

/**
 * Resolves the primary/default organization or creates it idempotently if empty.
 * Used during initial owner bootstrap and verification scripts.
 */
export async function ensureDefaultOrganization(tx: DbClient = prisma): Promise<OrganizationSummary> {
  const existing =
    (await tx.organization.findUnique({ where: { id: DEFAULT_ORGANIZATION_ID } })) ??
    (await tx.organization.findFirst({ orderBy: { createdAt: "asc" } }));

  if (existing) {
    return existing;
  }

  return tx.organization.create({
    data: {
      id: DEFAULT_ORGANIZATION_ID,
      name: "Order Control System",
      slug: DEFAULT_ORGANIZATION_SLUG,
      plan: "FREE",
      isActive: true,
      storeSettings: {
        create: {
          storeName: "Order Control System",
          currency: "ج.م",
          currencyCode: "EGP",
          defaultLocale: "ar",
          industryPreset: "general",
        },
      },
    },
  });
}

export async function getOrganizationById(organizationId: string): Promise<OrganizationSummary | null> {
  return prisma.organization.findUnique({
    where: { id: organizationId },
    select: {
      id: true,
      name: true,
      slug: true,
      plan: true,
      isActive: true,
      createdAt: true,
    },
  });
}

/**
 * Provisions a brand-new isolated Tenant Workspace (Organization + StoreSettings + Starter Brand/Channel + Owner User).
 */
export async function registerOrganization(input: RegisterOrganizationInput) {
  const orgName = input.organizationName?.trim();
  const ownerEmail = input.ownerEmail?.trim().toLowerCase();
  const ownerName = input.ownerName?.trim() || ownerEmail.split("@")[0] || "Owner";

  if (!orgName || !ownerEmail) {
    throw new Error("INVALID_INPUT: Organization name and owner email are required");
  }

  const existingUser = await prisma.user.findUnique({ where: { email: ownerEmail } });
  if (existingUser) {
    throw new Error("EMAIL_EXISTS: Owner email is already registered in a workspace");
  }

  const baseSlug = slugifyOrgName(orgName);
  const suffix = Math.random().toString(36).slice(2, 6);
  const existingSlug = await prisma.organization.findUnique({ where: { slug: baseSlug } });
  const slug = existingSlug ? `${baseSlug}-${suffix}` : baseSlug;

  return prisma.$transaction(async (tx) => {
    const org = await tx.organization.create({
      data: {
        name: orgName,
        slug,
        plan: "FREE",
        isActive: true,
      },
    });

    const settings = await tx.storeSettings.create({
      data: {
        organizationId: org.id,
        storeName: orgName,
        currency: input.currency?.trim() || "ج.م",
        currencyCode: input.currencyCode?.trim() || "EGP",
        taxRate: input.taxRate ?? 0,
        industryPreset: input.industryPreset?.trim() || "general",
      },
    });

    const owner = await tx.user.create({
      data: {
        organizationId: org.id,
        email: ownerEmail,
        name: ownerName,
        role: "OWNER",
        isActive: true,
      },
    });

    const brand = await tx.brand.create({
      data: {
        organizationId: org.id,
        name: input.defaultBrandName?.trim() || orgName,
        hexColor: "#2563eb",
        badgeLabel: orgName.slice(0, 2).toUpperCase(),
        isDefault: true,
        isActive: true,
      },
    });

    await tx.platform.createMany({
      data: [
        {
          organizationId: org.id,
          name: "Direct Phone",
          key: "phone",
          hexColor: "#0284c7",
          commissionRate: 0,
          isDirect: true,
          isActive: true,
        },
        {
          organizationId: org.id,
          name: "Talabat",
          key: "talabat",
          hexColor: "#ff5a00",
          commissionRate: 0,
          isDirect: false,
          isActive: true,
        },
      ],
    });

    await audit(tx, {
      organizationId: org.id,
      userId: owner.id,
      action: "CREATE",
      entityType: "Organization",
      entityId: org.id,
      newValue: { name: org.name, slug: org.slug, ownerEmail: owner.email },
    });

    return { organization: org, owner, settings, defaultBrand: brand };
  });
}

export async function updateOrganizationName(
  organizationId: string,
  actorUserId: string,
  name: string
): Promise<OrganizationSummary> {
  const trimmed = name?.trim();
  if (!trimmed) {
    throw new Error("INVALID_INPUT: Organization name is required");
  }

  const existing = await prisma.organization.findUnique({ where: { id: organizationId } });
  if (!existing) {
    throw new Error("NOT_FOUND: Organization not found");
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.organization.update({
      where: { id: organizationId },
      data: { name: trimmed },
    });

    await audit(tx, {
      organizationId,
      userId: actorUserId,
      action: "UPDATE",
      entityType: "Organization",
      entityId: organizationId,
      oldValue: { name: existing.name },
      newValue: { name: updated.name },
    });

    return updated;
  });
}
