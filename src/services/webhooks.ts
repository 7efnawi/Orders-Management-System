import crypto from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import { assertTenantScope } from "@/lib/auth";
import {
  OrderStatus,
  Role,
  WebhookDirection,
  WebhookStatus,
} from "@/types/enums";
import {
  computeHmacSignature,
  generateApiKey,
  generateWebhookSecret,
  hashApiKey,
  hashPayload,
  sanitizeHeaders,
  verifyHmacSignature,
} from "@/lib/webhooks/crypto";
import { parseInboundOrderPayload } from "@/lib/webhooks/mapper";
import {
  WEBHOOK_EVENT_TYPES,
  buildItemAvailabilityWebhookPayload,
  buildOrderStatusWebhookPayload,
  isSafeOutboundUrl,
} from "@/lib/webhooks/outbound";
import { listPlatforms } from "./lookups";
import { createOrder, transitionOrderStatus } from "./orders";

export type FetchLike = typeof fetch;

export interface ChannelWebhookConfigView {
  id: string | null;
  platformId: string;
  platformName: string;
  platformKey: string | null;
  platformActive: boolean;
  isConfigured: boolean;
  isEnabled: boolean;
  apiKeyPrefix: string | null;
  hasWebhookSecret: boolean;
  defaultBrandId: string | null;
  defaultBrandName: string | null;
  outboundUrl: string | null;
  outboundEvents: string[];
  autoConfirmInbound: boolean;
  updatedAt: string | null;
}

export interface UpsertChannelWebhookConfigInput {
  isEnabled?: boolean;
  defaultBrandId?: string | null;
  outboundUrl?: string | null;
  outboundEvents?: string[];
  autoConfirmInbound?: boolean;
}

export interface ProductChannelMappingView {
  id: string;
  platformId: string;
  platformName: string;
  platformKey: string | null;
  productId: string;
  productName: string;
  productPrice: number;
  productActive: boolean;
  externalSku: string;
  externalName: string | null;
  isActive: boolean;
  updatedAt: string;
}

export interface WebhookLogView {
  id: string;
  platformId: string | null;
  platformName: string | null;
  direction: WebhookDirection;
  eventType: string;
  channelKey: string | null;
  externalOrderId: string | null;
  idempotencyKey: string | null;
  endpointUrl: string | null;
  requestHeaders: Record<string, unknown> | null;
  payload: unknown;
  responseBody: unknown;
  httpStatus: number | null;
  status: WebhookStatus;
  errorCode: string | null;
  errorMessage: string | null;
  orderId: string | null;
  orderNumber: string | null;
  attemptCount: number;
  lastAttemptAt: string;
  replayedAt: string | null;
  createdAt: string;
}

export interface WebhookLogFilters {
  direction?: WebhookDirection;
  status?: WebhookStatus;
  platformId?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

function serializeWebhookLog(row: {
  id: string;
  platformId: string | null;
  direction: string;
  eventType: string;
  channelKey: string | null;
  externalOrderId: string | null;
  idempotencyKey: string | null;
  endpointUrl: string | null;
  requestHeaders: Prisma.JsonValue | null;
  payload: Prisma.JsonValue;
  responseBody: Prisma.JsonValue | null;
  httpStatus: number | null;
  status: string;
  errorCode: string | null;
  errorMessage: string | null;
  orderId: string | null;
  attemptCount: number;
  lastAttemptAt: Date;
  replayedAt: Date | null;
  createdAt: Date;
  platform?: { name: string } | null;
  order?: { orderNumber: string } | null;
}): WebhookLogView {
  return {
    id: row.id,
    platformId: row.platformId,
    platformName: row.platform?.name ?? null,
    direction: row.direction as WebhookDirection,
    eventType: row.eventType,
    channelKey: row.channelKey,
    externalOrderId: row.externalOrderId,
    idempotencyKey: row.idempotencyKey,
    endpointUrl: row.endpointUrl,
    requestHeaders:
      row.requestHeaders && typeof row.requestHeaders === "object" && !Array.isArray(row.requestHeaders)
        ? (row.requestHeaders as Record<string, unknown>)
        : null,
    payload: row.payload,
    responseBody: row.responseBody,
    httpStatus: row.httpStatus,
    status: row.status as WebhookStatus,
    errorCode: row.errorCode,
    errorMessage: row.errorMessage,
    orderId: row.orderId,
    orderNumber: row.order?.orderNumber ?? null,
    attemptCount: row.attemptCount,
    lastAttemptAt: row.lastAttemptAt.toISOString(),
    replayedAt: row.replayedAt ? row.replayedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

function toJsonInput(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value ?? null)) as Prisma.InputJsonValue;
}

/** Lists all platforms for the organization paired with their webhook gateway settings. */
export async function listChannelWebhookConfigs(
  organizationId: string
): Promise<ChannelWebhookConfigView[]> {
  const platforms = await listPlatforms(organizationId, true);
  const configs = await prisma.channelWebhookConfig.findMany({
    where: { organizationId },
    include: {
      defaultBrand: { select: { id: true, name: true } },
    },
  });

  const configByPlatform = new Map(configs.map((c) => [c.platformId, c]));

  return platforms.map((p) => {
    const cfg = configByPlatform.get(p.id);
    return {
      id: cfg?.id ?? null,
      platformId: p.id,
      platformName: p.name,
      platformKey: p.key,
      platformActive: p.isActive,
      isConfigured: Boolean(cfg),
      isEnabled: cfg?.isEnabled ?? false,
      apiKeyPrefix: cfg?.apiKeyPrefix ?? null,
      hasWebhookSecret: Boolean(cfg?.webhookSecret),
      defaultBrandId: cfg?.defaultBrandId ?? null,
      defaultBrandName: cfg?.defaultBrand?.name ?? null,
      outboundUrl: cfg?.outboundUrl ?? null,
      outboundEvents: cfg?.outboundEvents ?? [...WEBHOOK_EVENT_TYPES],
      autoConfirmInbound: cfg?.autoConfirmInbound ?? false,
      updatedAt: cfg ? cfg.updatedAt.toISOString() : null,
    };
  });
}

/** Creates or updates webhook config for a platform; returns generated plaintext credentials once on initial creation. */
export async function upsertChannelWebhookConfig(
  userId: string,
  organizationId: string,
  platformId: string,
  input: UpsertChannelWebhookConfigInput
): Promise<{
  config: ChannelWebhookConfigView;
  issuedApiKey?: string;
  issuedWebhookSecret?: string;
}> {
  const platform = await prisma.platform.findUnique({ where: { id: platformId } });
  assertTenantScope(platform?.organizationId, organizationId);
  if (!platform) throw new Error("NOT_FOUND: Platform not found");

  if (input.defaultBrandId) {
    const brand = await prisma.brand.findUnique({ where: { id: input.defaultBrandId } });
    assertTenantScope(brand?.organizationId, organizationId);
  }

  const trimmedUrl = input.outboundUrl?.trim() || null;
  if (trimmedUrl && !isSafeOutboundUrl(trimmedUrl)) {
    throw new Error("INVALID_URL: Outbound callback URL is invalid or disallowed");
  }

  const validEvents = input.outboundEvents
    ? input.outboundEvents.filter((ev) =>
        (WEBHOOK_EVENT_TYPES as readonly string[]).includes(ev)
      )
    : undefined;

  const existing = await prisma.channelWebhookConfig.findUnique({
    where: { platformId },
  });

  if (!existing) {
    const generatedKey = generateApiKey();
    const webhookSecret = generateWebhookSecret();

    const created = await prisma.$transaction(async (tx) => {
      const row = await tx.channelWebhookConfig.create({
        data: {
          organizationId,
          platformId,
          isEnabled: input.isEnabled ?? true,
          webhookSecret,
          apiKeyHash: generatedKey.hash,
          apiKeyPrefix: generatedKey.prefix,
          defaultBrandId: input.defaultBrandId ?? null,
          outboundUrl: trimmedUrl,
          outboundEvents: validEvents ?? [...WEBHOOK_EVENT_TYPES],
          autoConfirmInbound: input.autoConfirmInbound ?? false,
        },
        include: {
          defaultBrand: { select: { id: true, name: true } },
        },
      });

      await audit(tx, {
        organizationId,
        userId,
        action: "CREATE",
        entityType: "ChannelWebhookConfig",
        entityId: row.id,
        newValue: {
          platformId,
          isEnabled: row.isEnabled,
          outboundUrl: row.outboundUrl,
          autoConfirmInbound: row.autoConfirmInbound,
        },
      });
      return row;
    });

    return {
      config: {
        id: created.id,
        platformId: platform.id,
        platformName: platform.name,
        platformKey: platform.key,
        platformActive: platform.isActive,
        isConfigured: true,
        isEnabled: created.isEnabled,
        apiKeyPrefix: created.apiKeyPrefix,
        hasWebhookSecret: true,
        defaultBrandId: created.defaultBrandId,
        defaultBrandName: created.defaultBrand?.name ?? null,
        outboundUrl: created.outboundUrl,
        outboundEvents: created.outboundEvents,
        autoConfirmInbound: created.autoConfirmInbound,
        updatedAt: created.updatedAt.toISOString(),
      },
      issuedApiKey: generatedKey.rawKey,
      issuedWebhookSecret: webhookSecret,
    };
  }

  assertTenantScope(existing.organizationId, organizationId);

  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.channelWebhookConfig.update({
      where: { platformId },
      data: {
        ...(input.isEnabled !== undefined ? { isEnabled: input.isEnabled } : {}),
        ...(input.defaultBrandId !== undefined
          ? { defaultBrandId: input.defaultBrandId || null }
          : {}),
        ...(input.outboundUrl !== undefined ? { outboundUrl: trimmedUrl } : {}),
        ...(validEvents !== undefined ? { outboundEvents: validEvents } : {}),
        ...(input.autoConfirmInbound !== undefined
          ? { autoConfirmInbound: input.autoConfirmInbound }
          : {}),
      },
      include: {
        defaultBrand: { select: { id: true, name: true } },
      },
    });

    await audit(tx, {
      organizationId,
      userId,
      action: "UPDATE",
      entityType: "ChannelWebhookConfig",
      entityId: row.id,
      oldValue: {
        isEnabled: existing.isEnabled,
        outboundUrl: existing.outboundUrl,
        autoConfirmInbound: existing.autoConfirmInbound,
      },
      newValue: {
        isEnabled: row.isEnabled,
        outboundUrl: row.outboundUrl,
        autoConfirmInbound: row.autoConfirmInbound,
      },
    });
    return row;
  });

  return {
    config: {
      id: updated.id,
      platformId: platform.id,
      platformName: platform.name,
      platformKey: platform.key,
      platformActive: platform.isActive,
      isConfigured: true,
      isEnabled: updated.isEnabled,
      apiKeyPrefix: updated.apiKeyPrefix,
      hasWebhookSecret: true,
      defaultBrandId: updated.defaultBrandId,
      defaultBrandName: updated.defaultBrand?.name ?? null,
      outboundUrl: updated.outboundUrl,
      outboundEvents: updated.outboundEvents,
      autoConfirmInbound: updated.autoConfirmInbound,
      updatedAt: updated.updatedAt.toISOString(),
    },
  };
}

/** Rotates API Key and/or HMAC webhook secret for a configured channel, returning plaintext values once. */
export async function rotateChannelWebhookCredentials(
  userId: string,
  organizationId: string,
  platformId: string,
  target: "apiKey" | "secret" | "both" = "both"
): Promise<{
  apiKeyPrefix: string;
  issuedApiKey?: string;
  issuedWebhookSecret?: string;
}> {
  const existing = await prisma.channelWebhookConfig.findUnique({
    where: { platformId },
  });
  assertTenantScope(existing?.organizationId, organizationId);
  if (!existing) throw new Error("NOT_FOUND: Webhook configuration not found");

  const nextKey = target === "apiKey" || target === "both" ? generateApiKey() : null;
  const nextSecret =
    target === "secret" || target === "both" ? generateWebhookSecret() : null;

  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.channelWebhookConfig.update({
      where: { id: existing.id },
      data: {
        ...(nextKey
          ? { apiKeyHash: nextKey.hash, apiKeyPrefix: nextKey.prefix }
          : {}),
        ...(nextSecret ? { webhookSecret: nextSecret } : {}),
      },
    });

    await audit(tx, {
      organizationId,
      userId,
      action: "UPDATE",
      entityType: "ChannelWebhookConfig",
      entityId: existing.id,
      newValue: { rotated: target, apiKeyPrefix: row.apiKeyPrefix },
    });
    return row;
  });

  return {
    apiKeyPrefix: updated.apiKeyPrefix,
    ...(nextKey ? { issuedApiKey: nextKey.rawKey } : {}),
    ...(nextSecret ? { issuedWebhookSecret: nextSecret } : {}),
  };
}

/** Lists external SKU mappings for products across channels in the organization. */
export async function listProductMappings(
  organizationId: string,
  filters: { platformId?: string; search?: string; includeInactive?: boolean } = {}
): Promise<ProductChannelMappingView[]> {
  const where: Prisma.ProductChannelMappingWhereInput = {
    organizationId,
    ...(filters.includeInactive ? {} : { isActive: true }),
    ...(filters.platformId ? { platformId: filters.platformId } : {}),
    ...(filters.search && filters.search.trim()
      ? {
          OR: [
            { externalSku: { contains: filters.search.trim(), mode: "insensitive" } },
            { externalName: { contains: filters.search.trim(), mode: "insensitive" } },
            { product: { name: { contains: filters.search.trim(), mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const rows = await prisma.productChannelMapping.findMany({
    where,
    orderBy: [{ updatedAt: "desc" }],
    include: {
      platform: { select: { id: true, name: true, key: true } },
      product: { select: { id: true, name: true, price: true, isActive: true } },
    },
  });

  return rows.map((r) => ({
    id: r.id,
    platformId: r.platformId,
    platformName: r.platform.name,
    platformKey: r.platform.key,
    productId: r.productId,
    productName: r.product.name,
    productPrice: Number(r.product.price),
    productActive: r.product.isActive,
    externalSku: r.externalSku,
    externalName: r.externalName,
    isActive: r.isActive,
    updatedAt: r.updatedAt.toISOString(),
  }));
}

/** Creates or reactivates a mapping between an external channel SKU and an internal Product. */
export async function upsertProductMapping(
  userId: string,
  organizationId: string,
  input: {
    platformId: string;
    productId: string;
    externalSku: string;
    externalName?: string | null;
  }
): Promise<ProductChannelMappingView> {
  const externalSku = input.externalSku?.trim();
  if (!externalSku) {
    throw new Error("INVALID_SKU: externalSku is required");
  }

  const [platform, product] = await Promise.all([
    prisma.platform.findUnique({ where: { id: input.platformId } }),
    prisma.product.findUnique({ where: { id: input.productId } }),
  ]);
  assertTenantScope(platform?.organizationId, organizationId);
  assertTenantScope(product?.organizationId, organizationId);

  const row = await prisma.$transaction(async (tx) => {
    const upserted = await tx.productChannelMapping.upsert({
      where: {
        organizationId_platformId_externalSku: {
          organizationId,
          platformId: input.platformId,
          externalSku,
        },
      },
      create: {
        organizationId,
        platformId: input.platformId,
        productId: input.productId,
        externalSku,
        externalName: input.externalName?.trim() || null,
        isActive: true,
      },
      update: {
        productId: input.productId,
        externalName: input.externalName?.trim() || null,
        isActive: true,
      },
      include: {
        platform: { select: { id: true, name: true, key: true } },
        product: { select: { id: true, name: true, price: true, isActive: true } },
      },
    });

    await audit(tx, {
      organizationId,
      userId,
      action: "UPDATE",
      entityType: "ProductChannelMapping",
      entityId: upserted.id,
      newValue: {
        platformId: upserted.platformId,
        productId: upserted.productId,
        externalSku: upserted.externalSku,
      },
    });

    return upserted;
  });

  return {
    id: row.id,
    platformId: row.platformId,
    platformName: row.platform.name,
    platformKey: row.platform.key,
    productId: row.productId,
    productName: row.product.name,
    productPrice: Number(row.product.price),
    productActive: row.product.isActive,
    externalSku: row.externalSku,
    externalName: row.externalName,
    isActive: row.isActive,
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** Soft-deactivates a SKU mapping within the actor's tenant. */
export async function deactivateProductMapping(
  userId: string,
  organizationId: string,
  mappingId: string
): Promise<void> {
  const existing = await prisma.productChannelMapping.findUnique({
    where: { id: mappingId },
  });
  assertTenantScope(existing?.organizationId, organizationId);
  if (!existing) throw new Error("NOT_FOUND: Mapping not found");

  await prisma.$transaction(async (tx) => {
    await tx.productChannelMapping.update({
      where: { id: mappingId },
      data: { isActive: false },
    });
    await audit(tx, {
      organizationId,
      userId,
      action: "UPDATE",
      entityType: "ProductChannelMapping",
      entityId: mappingId,
      oldValue: { isActive: existing.isActive },
      newValue: { isActive: false },
    });
  });
}

/** Returns paginated webhook logs and executive summary counts for the tenant. */
export async function listWebhookLogs(
  organizationId: string,
  filters: WebhookLogFilters = {}
): Promise<{
  logs: WebhookLogView[];
  pagination: { page: number; pageSize: number; totalItems: number; totalPages: number };
  stats: { total: number; processed: number; failed: number; duplicate: number };
}> {
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, filters.pageSize ?? 25));
  const skip = (page - 1) * pageSize;

  const where: Prisma.WebhookLogWhereInput = {
    organizationId,
    ...(filters.direction ? { direction: filters.direction } : {}),
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.platformId ? { platformId: filters.platformId } : {}),
    ...(filters.search && filters.search.trim()
      ? {
          OR: [
            { externalOrderId: { contains: filters.search.trim(), mode: "insensitive" } },
            { eventType: { contains: filters.search.trim(), mode: "insensitive" } },
            { errorCode: { contains: filters.search.trim(), mode: "insensitive" } },
            { errorMessage: { contains: filters.search.trim(), mode: "insensitive" } },
            { order: { orderNumber: { contains: filters.search.trim(), mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const [rows, totalItems, totalAll, processedCount, failedCount, duplicateCount] =
    await Promise.all([
      prisma.webhookLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: pageSize,
        include: {
          platform: { select: { name: true } },
          order: { select: { orderNumber: true } },
        },
      }),
      prisma.webhookLog.count({ where }),
      prisma.webhookLog.count({ where: { organizationId } }),
      prisma.webhookLog.count({
        where: { organizationId, status: WebhookStatus.PROCESSED },
      }),
      prisma.webhookLog.count({
        where: { organizationId, status: WebhookStatus.FAILED },
      }),
      prisma.webhookLog.count({
        where: { organizationId, status: WebhookStatus.DUPLICATE },
      }),
    ]);

  return {
    logs: rows.map(serializeWebhookLog),
    pagination: {
      page,
      pageSize,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / pageSize)),
    },
    stats: {
      total: totalAll,
      processed: processedCount,
      failed: failedCount,
      duplicate: duplicateCount,
    },
  };
}

async function resolveBrandForWebhook(
  organizationId: string,
  preferredBrandName?: string,
  configDefaultBrandId?: string | null
): Promise<string | null> {
  if (preferredBrandName) {
    const matched = await prisma.brand.findFirst({
      where: {
        organizationId,
        isActive: true,
        name: { equals: preferredBrandName, mode: "insensitive" },
      },
      select: { id: true },
    });
    if (matched) return matched.id;
  }

  if (configDefaultBrandId) {
    const defBrand = await prisma.brand.findFirst({
      where: { id: configDefaultBrandId, organizationId, isActive: true },
      select: { id: true },
    });
    if (defBrand) return defBrand.id;
  }

  const fallback = await prisma.brand.findFirst({
    where: { organizationId, isActive: true },
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
    select: { id: true },
  });
  return fallback?.id ?? null;
}

async function resolveActiveActor(organizationId: string) {
  return prisma.user.findFirst({
    where: {
      organizationId,
      isActive: true,
      role: { in: [Role.OWNER, Role.MANAGER] },
    },
    orderBy: [{ role: "asc" }, { createdAt: "asc" }],
    select: { id: true, role: true, organizationId: true },
  });
}

async function resolveOrderItemsForWebhook(
  organizationId: string,
  platformId: string,
  items: Array<{ sku?: string; productId?: string; quantity: number }>
): Promise<
  | { ok: true; resolvedItems: Array<{ productId: string; quantity: number }> }
  | { ok: false; unmappedSkus: string[] }
> {
  const skus = Array.from(
    new Set(items.map((i) => i.sku?.trim()).filter((s): s is string => Boolean(s)))
  );
  const directIds = Array.from(
    new Set(items.map((i) => i.productId?.trim()).filter((s): s is string => Boolean(s)))
  );

  const [mappings, directProducts] = await Promise.all([
    skus.length > 0
      ? prisma.productChannelMapping.findMany({
          where: {
            organizationId,
            platformId,
            isActive: true,
          },
          include: {
            product: { select: { id: true, isActive: true } },
          },
        })
      : Promise.resolve([]),
    directIds.length > 0
      ? prisma.product.findMany({
          where: { organizationId, id: { in: directIds }, isActive: true },
          select: { id: true },
        })
      : Promise.resolve([]),
  ]);

  const mappingByLowerSku = new Map<string, string>();
  for (const m of mappings) {
    if (m.product.isActive) {
      mappingByLowerSku.set(m.externalSku.trim().toLowerCase(), m.productId);
    }
  }
  const activeProductIdSet = new Set(directProducts.map((p) => p.id));

  const unmappedSkus: string[] = [];
  const resolvedItems: Array<{ productId: string; quantity: number }> = [];

  for (const item of items) {
    const sku = item.sku?.trim();
    const mappedId = sku ? mappingByLowerSku.get(sku.toLowerCase()) : undefined;
    const directId =
      item.productId && activeProductIdSet.has(item.productId) ? item.productId : undefined;
    const finalProductId = mappedId ?? directId;

    if (!finalProductId) {
      unmappedSkus.push(sku || item.productId || "UNKNOWN_ITEM");
    } else {
      resolvedItems.push({ productId: finalProductId, quantity: item.quantity });
    }
  }

  if (unmappedSkus.length > 0) {
    return { ok: false, unmappedSkus: Array.from(new Set(unmappedSkus)) };
  }
  return { ok: true, resolvedItems };
}

async function processInboundOrderCandidate(params: {
  organizationId: string;
  platformId: string;
  channelKey: string;
  defaultBrandId: string | null;
  autoConfirmInbound: boolean;
  rawPayload: unknown;
  rawBodyForHash: string;
}): Promise<{
  httpStatus: number;
  status: WebhookStatus;
  externalOrderId?: string;
  idempotencyKey?: string;
  requestHash: string;
  orderId?: string;
  orderNumber?: string;
  errorCode?: string;
  errorMessage?: string;
  responseBody: Record<string, unknown>;
}> {
  const requestHash = hashPayload(params.rawBodyForHash);
  const parsed = parseInboundOrderPayload(params.rawPayload);

  if (!parsed.ok) {
    const body = {
      code: parsed.code,
      message: parsed.message,
      ...(parsed.details ? { details: parsed.details } : {}),
    };
    return {
      httpStatus: 422,
      status: WebhookStatus.FAILED,
      requestHash,
      errorCode: parsed.code,
      errorMessage: parsed.message,
      responseBody: body,
    };
  }

  const orderData = parsed.data;
  const idempotencyKey = `${params.platformId}:${orderData.externalOrderId}`;

  // 1. Atomic/first-line idempotency check by unique (organizationId, platformId, externalId)
  const existingOrder = await prisma.order.findUnique({
    where: {
      organizationId_platformId_externalId: {
        organizationId: params.organizationId,
        platformId: params.platformId,
        externalId: orderData.externalOrderId,
      },
    },
    select: { id: true, orderNumber: true, status: true },
  });

  if (existingOrder) {
    const prevLog = await prisma.webhookLog.findFirst({
      where: {
        organizationId: params.organizationId,
        idempotencyKey,
        status: WebhookStatus.PROCESSED,
      },
      orderBy: { createdAt: "desc" },
      select: { requestHash: true },
    });

    if (prevLog?.requestHash && prevLog.requestHash !== requestHash) {
      const msg = "Idempotency key reused with a different payload";
      return {
        httpStatus: 422,
        status: WebhookStatus.FAILED,
        externalOrderId: orderData.externalOrderId,
        idempotencyKey,
        requestHash,
        orderId: existingOrder.id,
        errorCode: "IDEMPOTENCY_KEY_REUSED",
        errorMessage: msg,
        responseBody: { code: "IDEMPOTENCY_KEY_REUSED", message: msg },
      };
    }

    return {
      httpStatus: 200,
      status: WebhookStatus.DUPLICATE,
      externalOrderId: orderData.externalOrderId,
      idempotencyKey,
      requestHash,
      orderId: existingOrder.id,
      orderNumber: existingOrder.orderNumber,
      responseBody: {
        duplicate: true,
        orderId: existingOrder.id,
        orderNumber: existingOrder.orderNumber,
        status: existingOrder.status,
      },
    };
  }

  // 2. Resolve actor, brand, and SKUs
  const [actor, brandId, itemResolution] = await Promise.all([
    resolveActiveActor(params.organizationId),
    resolveBrandForWebhook(
      params.organizationId,
      orderData.brandName,
      params.defaultBrandId
    ),
    resolveOrderItemsForWebhook(
      params.organizationId,
      params.platformId,
      orderData.items
    ),
  ]);

  if (!actor) {
    const msg = "No active Owner or Manager user exists in this workspace";
    return {
      httpStatus: 500,
      status: WebhookStatus.FAILED,
      externalOrderId: orderData.externalOrderId,
      idempotencyKey,
      requestHash,
      errorCode: "NO_ACTIVE_ACTOR",
      errorMessage: msg,
      responseBody: { code: "NO_ACTIVE_ACTOR", message: msg },
    };
  }

  if (!brandId) {
    const msg = "No active Brand configured for this workspace";
    return {
      httpStatus: 422,
      status: WebhookStatus.FAILED,
      externalOrderId: orderData.externalOrderId,
      idempotencyKey,
      requestHash,
      errorCode: "NO_ACTIVE_BRAND",
      errorMessage: msg,
      responseBody: { code: "NO_ACTIVE_BRAND", message: msg },
    };
  }

  if (!itemResolution.ok) {
    const msg = `Unmapped external SKUs: ${itemResolution.unmappedSkus.join(", ")}`;
    return {
      httpStatus: 422,
      status: WebhookStatus.FAILED,
      externalOrderId: orderData.externalOrderId,
      idempotencyKey,
      requestHash,
      errorCode: "UNMAPPED_SKU",
      errorMessage: msg,
      responseBody: {
        code: "UNMAPPED_SKU",
        message: msg,
        unmappedSkus: itemResolution.unmappedSkus,
      },
    };
  }

  // 3. Create Order inside transactional Order Service (or catch race duplicate cleanly)
  try {
    const created = await createOrder(actor, {
      platformId: params.platformId,
      brandId,
      externalId: orderData.externalOrderId,
      customer: {
        name: orderData.customer.name,
        phone: orderData.customer.phone,
        address: orderData.customer.address ?? null,
        notes: orderData.customer.notes ?? null,
      },
      items: itemResolution.resolvedItems,
      paymentMethod: orderData.paymentMethod,
      discount: orderData.discount,
      discountReason:
        orderData.discount > 0
          ? orderData.discountReason || "Channel promotion"
          : null,
      notes: orderData.notes ?? null,
    });

    let finalStatus: OrderStatus = created.status as OrderStatus;
    if (params.autoConfirmInbound) {
      try {
        const confirmed = await transitionOrderStatus(
          actor.id,
          params.organizationId,
          created.id,
          OrderStatus.CONFIRMED
        );
        finalStatus = confirmed.status as OrderStatus;
      } catch {
        // Keep created order in NEW if auto-confirm transition encounters unexpected error
      }
    }

    return {
      httpStatus: 201,
      status: WebhookStatus.PROCESSED,
      externalOrderId: orderData.externalOrderId,
      idempotencyKey,
      requestHash,
      orderId: created.id,
      orderNumber: created.orderNumber,
      responseBody: {
        orderId: created.id,
        orderNumber: created.orderNumber,
        status: finalStatus,
      },
    };
  } catch (err: unknown) {
    const prismaErr = err as { code?: string; message?: string };
    if (prismaErr?.code === "P2002") {
      const racedOrder = await prisma.order.findUnique({
        where: {
          organizationId_platformId_externalId: {
            organizationId: params.organizationId,
            platformId: params.platformId,
            externalId: orderData.externalOrderId,
          },
        },
        select: { id: true, orderNumber: true, status: true },
      });
      if (racedOrder) {
        return {
          httpStatus: 200,
          status: WebhookStatus.DUPLICATE,
          externalOrderId: orderData.externalOrderId,
          idempotencyKey,
          requestHash,
          orderId: racedOrder.id,
          orderNumber: racedOrder.orderNumber,
          responseBody: {
            duplicate: true,
            orderId: racedOrder.id,
            orderNumber: racedOrder.orderNumber,
            status: racedOrder.status,
          },
        };
      }
    }

    const message = prismaErr?.message || "Order creation failed";
    return {
      httpStatus: 422,
      status: WebhookStatus.FAILED,
      externalOrderId: orderData.externalOrderId,
      idempotencyKey,
      requestHash,
      errorCode: "ORDER_CREATE_ERROR",
      errorMessage: message,
      responseBody: { code: "ORDER_CREATE_ERROR", message },
    };
  }
}

/**
 * Public Inbound Order Webhook Gateway.
 * Resolves tenant strictly from `X-API-Key` (or `org` slug + HMAC signature),
 * verifies HMAC when supplied, enforces idempotency, creates the order, and writes an audit/log entry.
 */
export async function ingestInboundOrderWebhook(input: {
  channelKey: string;
  rawBody: string;
  headers: Record<string, string>;
  orgSlug?: string | null;
}): Promise<{ httpStatus: number; body: Record<string, unknown> }> {
  const normalizedChannelKey = input.channelKey.trim().toLowerCase();
  const normalizedHeaders: Record<string, string> = {};
  for (const [k, v] of Object.entries(input.headers)) {
    normalizedHeaders[k.toLowerCase()] = v;
  }

  const rawApiKey = normalizedHeaders["x-api-key"]?.trim();
  const signatureHeader =
    normalizedHeaders["x-webhook-signature"] ??
    normalizedHeaders["x-hub-signature-256"];

  type ResolvedConfig = Awaited<
    ReturnType<typeof prisma.channelWebhookConfig.findUnique>
  > & {
    organization: { id: string; slug: string; isActive: boolean };
    platform: { id: string; key: string | null; isActive: boolean };
  };

  let config: ResolvedConfig | null = null;

  if (rawApiKey) {
    config = (await prisma.channelWebhookConfig.findUnique({
      where: { apiKeyHash: hashApiKey(rawApiKey) },
      include: {
        organization: { select: { id: true, slug: true, isActive: true } },
        platform: { select: { id: true, key: true, isActive: true } },
      },
    })) as ResolvedConfig | null;
  } else if (input.orgSlug && signatureHeader) {
    const org = await prisma.organization.findUnique({
      where: { slug: input.orgSlug.trim().toLowerCase() },
      select: { id: true },
    });
    if (org) {
      const platform = await prisma.platform.findUnique({
        where: {
          organizationId_key: {
            organizationId: org.id,
            key: normalizedChannelKey,
          },
        },
        select: { id: true },
      });
      if (platform) {
        config = (await prisma.channelWebhookConfig.findUnique({
          where: { platformId: platform.id },
          include: {
            organization: { select: { id: true, slug: true, isActive: true } },
            platform: { select: { id: true, key: true, isActive: true } },
          },
        })) as ResolvedConfig | null;
      }
    }
  }

  if (!config) {
    return {
      httpStatus: 401,
      body: {
        code: "UNAUTHORIZED_WEBHOOK",
        message: "Valid X-API-Key or signed organization channel credentials required",
      },
    };
  }

  if (!config.organization.isActive || !config.platform.isActive || !config.isEnabled) {
    return {
      httpStatus: 403,
      body: {
        code: "CHANNEL_WEBHOOK_DISABLED",
        message: "This webhook channel or workspace is disabled",
      },
    };
  }

  if (
    !config.platform.key ||
    config.platform.key.toLowerCase() !== normalizedChannelKey
  ) {
    return {
      httpStatus: 404,
      body: {
        code: "CHANNEL_KEY_MISMATCH",
        message: "Channel key does not match the provided credentials",
      },
    };
  }

  // Enforce HMAC signature whenever supplied OR when authenticating via orgSlug without X-API-Key
  if (signatureHeader || !rawApiKey) {
    const validSig = verifyHmacSignature(
      input.rawBody,
      config.webhookSecret,
      signatureHeader
    );
    if (!validSig) {
      return {
        httpStatus: 401,
        body: {
          code: "INVALID_SIGNATURE",
          message: "Invalid or missing X-Webhook-Signature header",
        },
      };
    }
  }

  const sanitizedHeaders = sanitizeHeaders(normalizedHeaders);
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(input.rawBody);
  } catch {
    const log = await prisma.webhookLog.create({
      data: {
        organizationId: config.organizationId,
        platformId: config.platformId,
        direction: WebhookDirection.INBOUND,
        eventType: "ORDER_INBOUND",
        channelKey: normalizedChannelKey,
        requestHash: hashPayload(input.rawBody),
        requestHeaders: toJsonInput(sanitizedHeaders),
        payload: toJsonInput({ rawBodyPreview: input.rawBody.slice(0, 2000) }),
        responseBody: toJsonInput({
          code: "INVALID_JSON",
          message: "Request body is not valid JSON",
        }),
        httpStatus: 400,
        status: WebhookStatus.FAILED,
        errorCode: "INVALID_JSON",
        errorMessage: "Request body is not valid JSON",
      },
      select: { id: true },
    });
    return {
      httpStatus: 400,
      body: {
        code: "INVALID_JSON",
        message: "Request body is not valid JSON",
        logId: log.id,
      },
    };
  }

  const outcome = await processInboundOrderCandidate({
    organizationId: config.organizationId,
    platformId: config.platformId,
    channelKey: normalizedChannelKey,
    defaultBrandId: config.defaultBrandId,
    autoConfirmInbound: config.autoConfirmInbound,
    rawPayload: parsedJson,
    rawBodyForHash: input.rawBody,
  });

  const log = await prisma.webhookLog.create({
    data: {
      organizationId: config.organizationId,
      platformId: config.platformId,
      direction: WebhookDirection.INBOUND,
      eventType: "ORDER_INBOUND",
      channelKey: normalizedChannelKey,
      externalOrderId: outcome.externalOrderId ?? null,
      idempotencyKey: outcome.idempotencyKey ?? null,
      requestHash: outcome.requestHash,
      requestHeaders: toJsonInput(sanitizedHeaders),
      payload: toJsonInput(parsedJson),
      responseBody: toJsonInput(outcome.responseBody),
      httpStatus: outcome.httpStatus,
      status: outcome.status,
      errorCode: outcome.errorCode ?? null,
      errorMessage: outcome.errorMessage ?? null,
      orderId: outcome.orderId ?? null,
    },
    select: { id: true },
  });

  return {
    httpStatus: outcome.httpStatus,
    body: {
      ...outcome.responseBody,
      logId: log.id,
    },
  };
}

/** Sends a signed outbound POST webhook with 1 automatic retry on network error or 5xx. Never throws. */
export async function sendSignedOutboundRequest(params: {
  endpointUrl: string;
  webhookSecret: string;
  eventType: string;
  eventId: string;
  payload: unknown;
  fetchFn?: FetchLike;
  retryDelayMs?: number;
}): Promise<{
  ok: boolean;
  httpStatus: number | null;
  responseBody: unknown;
  errorCode: string | null;
  errorMessage: string | null;
  attemptCount: number;
}> {
  if (!isSafeOutboundUrl(params.endpointUrl)) {
    return {
      ok: false,
      httpStatus: null,
      responseBody: null,
      errorCode: "UNSAFE_OUTBOUND_URL",
      errorMessage: "Outbound webhook URL blocked by security policy",
      attemptCount: 0,
    };
  }

  const fetchImpl = params.fetchFn ?? fetch;
  const retryDelay = params.retryDelayMs ?? 350;
  const bodyStr = JSON.stringify(params.payload);
  const signature = computeHmacSignature(bodyStr, params.webhookSecret);

  let attemptCount = 0;
  let lastHttpStatus: number | null = null;
  let lastResponseBody: unknown = null;
  let lastErrorMsg: string | null = null;

  for (let attempt = 1; attempt <= 2; attempt++) {
    attemptCount = attempt;
    try {
      const res = await fetchImpl(params.endpointUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Webhook-Signature": signature,
          "X-Webhook-Event": params.eventType,
          "X-Webhook-Id": params.eventId,
        },
        body: bodyStr,
        signal: AbortSignal.timeout(4000),
      });

      lastHttpStatus = res.status;
      const text = await res.text().catch(() => "");
      try {
        lastResponseBody = text ? JSON.parse(text) : null;
      } catch {
        lastResponseBody = text.slice(0, 1000);
      }

      if (res.ok) {
        return {
          ok: true,
          httpStatus: res.status,
          responseBody: lastResponseBody,
          errorCode: null,
          errorMessage: null,
          attemptCount,
        };
      }

      lastErrorMsg = `HTTP ${res.status}`;
      if (res.status < 500 || attempt === 2) {
        return {
          ok: false,
          httpStatus: res.status,
          responseBody: lastResponseBody,
          errorCode: "OUTBOUND_HTTP_ERROR",
          errorMessage: lastErrorMsg,
          attemptCount,
        };
      }
    } catch (err: unknown) {
      lastErrorMsg = err instanceof Error ? err.message : "Network error";
      if (attempt === 2) {
        return {
          ok: false,
          httpStatus: lastHttpStatus,
          responseBody: lastResponseBody,
          errorCode: "OUTBOUND_NETWORK_ERROR",
          errorMessage: lastErrorMsg,
          attemptCount,
        };
      }
    }

    if (retryDelay > 0) {
      await new Promise((resolve) => setTimeout(resolve, retryDelay));
    }
  }

  return {
    ok: false,
    httpStatus: lastHttpStatus,
    responseBody: lastResponseBody,
    errorCode: "OUTBOUND_FAILED",
    errorMessage: lastErrorMsg ?? "Outbound dispatch failed",
    attemptCount,
  };
}

/** Dispatches and records an outbound ORDER_STATUS_CHANGED callback if configured on the order's channel. */
export async function dispatchOrderStatusWebhook(
  params: {
    organizationId: string;
    order: {
      id: string;
      orderNumber: string;
      externalId: string | null;
      platformId: string;
      previousStatus: OrderStatus;
      status: OrderStatus;
      subtotal: number | Prisma.Decimal;
      discount: number | Prisma.Decimal;
      taxAmount: number | Prisma.Decimal;
      deliveryFee: number | Prisma.Decimal;
      cancelReason?: string | null;
    };
  },
  fetchFn?: FetchLike
): Promise<void> {
  try {
    const config = await prisma.channelWebhookConfig.findUnique({
      where: { platformId: params.order.platformId },
      include: { platform: { select: { key: true } } },
    });
    if (
      !config ||
      config.organizationId !== params.organizationId ||
      !config.isEnabled ||
      !config.outboundUrl ||
      !config.outboundEvents.includes("ORDER_STATUS_CHANGED")
    ) {
      return;
    }

    const payload = buildOrderStatusWebhookPayload({
      organizationId: params.organizationId,
      channelKey: config.platform.key,
      order: {
        id: params.order.id,
        orderNumber: params.order.orderNumber,
        externalId: params.order.externalId,
        previousStatus: params.order.previousStatus,
        status: params.order.status,
        subtotal: Number(params.order.subtotal),
        discount: Number(params.order.discount),
        taxAmount: Number(params.order.taxAmount),
        deliveryFee: Number(params.order.deliveryFee),
        cancelReason: params.order.cancelReason,
      },
    });

    const res = await sendSignedOutboundRequest({
      endpointUrl: config.outboundUrl,
      webhookSecret: config.webhookSecret,
      eventType: payload.event,
      eventId: payload.eventId,
      payload,
      fetchFn,
    });

    await prisma.webhookLog.create({
      data: {
        organizationId: params.organizationId,
        platformId: params.order.platformId,
        direction: WebhookDirection.OUTBOUND,
        eventType: payload.event,
        channelKey: config.platform.key,
        externalOrderId: params.order.externalId,
        endpointUrl: config.outboundUrl,
        payload: toJsonInput(payload),
        responseBody: toJsonInput(res.responseBody),
        httpStatus: res.httpStatus,
        status: res.ok ? WebhookStatus.PROCESSED : WebhookStatus.FAILED,
        errorCode: res.errorCode,
        errorMessage: res.errorMessage,
        orderId: params.order.id,
        attemptCount: res.attemptCount,
      },
    });
  } catch (err) {
    console.error("[webhooks:outbound:order_status]", err);
  }
}

/** Dispatches Auto-86ing ITEM_AVAILABILITY_CHANGED webhooks across all mapped channels for a toggled product. */
export async function dispatchProductAvailabilityWebhooks(
  params: {
    organizationId: string;
    productId: string;
    productName: string;
    isActive: boolean;
  },
  fetchFn?: FetchLike
): Promise<void> {
  try {
    const mappings = await prisma.productChannelMapping.findMany({
      where: {
        organizationId: params.organizationId,
        productId: params.productId,
        isActive: true,
      },
      include: {
        platform: {
          select: {
            id: true,
            key: true,
            webhookConfig: true,
          },
        },
      },
    });

    for (const mapping of mappings) {
      const cfg = mapping.platform.webhookConfig;
      if (
        !cfg ||
        !cfg.isEnabled ||
        !cfg.outboundUrl ||
        !cfg.outboundEvents.includes("ITEM_AVAILABILITY_CHANGED")
      ) {
        continue;
      }

      const payload = buildItemAvailabilityWebhookPayload({
        organizationId: params.organizationId,
        channelKey: mapping.platform.key,
        productId: params.productId,
        productName: params.productName,
        externalSku: mapping.externalSku,
        isActive: params.isActive,
      });

      const res = await sendSignedOutboundRequest({
        endpointUrl: cfg.outboundUrl,
        webhookSecret: cfg.webhookSecret,
        eventType: payload.event,
        eventId: payload.eventId,
        payload,
        fetchFn,
      });

      await prisma.webhookLog.create({
        data: {
          organizationId: params.organizationId,
          platformId: mapping.platformId,
          direction: WebhookDirection.OUTBOUND,
          eventType: payload.event,
          channelKey: mapping.platform.key,
          endpointUrl: cfg.outboundUrl,
          payload: toJsonInput(payload),
          responseBody: toJsonInput(res.responseBody),
          httpStatus: res.httpStatus,
          status: res.ok ? WebhookStatus.PROCESSED : WebhookStatus.FAILED,
          errorCode: res.errorCode,
          errorMessage: res.errorMessage,
          attemptCount: res.attemptCount,
        },
      });
    }
  } catch (err) {
    console.error("[webhooks:outbound:item_availability]", err);
  }
}

/** Sends a signed WEBHOOK_TEST ping to a channel's configured outbound callback URL. */
export async function sendTestOutboundWebhook(
  userId: string,
  organizationId: string,
  platformId: string,
  fetchFn?: FetchLike
): Promise<WebhookLogView> {
  const config = await prisma.channelWebhookConfig.findUnique({
    where: { platformId },
    include: { platform: { select: { id: true, name: true, key: true } } },
  });
  assertTenantScope(config?.organizationId, organizationId);
  if (!config) throw new Error("NOT_FOUND: Webhook configuration not found");
  if (!config.outboundUrl) {
    throw new Error("INVALID_URL: No outbound callback URL configured for this channel");
  }

  const eventId = crypto.randomUUID();
  const payload = {
    event: "WEBHOOK_TEST",
    eventId,
    timestamp: new Date().toISOString(),
    organizationId,
    channelKey: config.platform.key,
    data: {
      message: "Test webhook delivery from Order Control System",
      platformName: config.platform.name,
    },
  };

  const res = await sendSignedOutboundRequest({
    endpointUrl: config.outboundUrl,
    webhookSecret: config.webhookSecret,
    eventType: "WEBHOOK_TEST",
    eventId,
    payload,
    fetchFn,
  });

  const log = await prisma.$transaction(async (tx) => {
    const created = await tx.webhookLog.create({
      data: {
        organizationId,
        platformId,
        direction: WebhookDirection.OUTBOUND,
        eventType: "WEBHOOK_TEST",
        channelKey: config.platform.key,
        endpointUrl: config.outboundUrl,
        payload: toJsonInput(payload),
        responseBody: toJsonInput(res.responseBody),
        httpStatus: res.httpStatus,
        status: res.ok ? WebhookStatus.PROCESSED : WebhookStatus.FAILED,
        errorCode: res.errorCode,
        errorMessage: res.errorMessage,
        attemptCount: res.attemptCount,
      },
      include: {
        platform: { select: { name: true } },
        order: { select: { orderNumber: true } },
      },
    });

    await audit(tx, {
      organizationId,
      userId,
      action: "CREATE",
      entityType: "WebhookTest",
      entityId: created.id,
      newValue: {
        platformId,
        httpStatus: res.httpStatus,
        ok: res.ok,
      },
    });

    return created;
  });

  return serializeWebhookLog(log);
}

/** Replays a FAILED inbound or outbound webhook log inside the actor's tenant. */
export async function replayWebhookLog(
  actorUser: { id: string; role: Role; organizationId: string },
  logId: string,
  fetchFn?: FetchLike
): Promise<WebhookLogView> {
  const existing = await prisma.webhookLog.findUnique({
    where: { id: logId },
    include: {
      platform: { select: { id: true, name: true, key: true } },
      order: { select: { orderNumber: true } },
    },
  });
  assertTenantScope(existing?.organizationId, actorUser.organizationId);
  if (!existing) throw new Error("NOT_FOUND: Webhook log not found");

  if (existing.status !== WebhookStatus.FAILED) {
    throw new Error("INVALID_STATE: Only FAILED webhook logs can be replayed");
  }

  if (existing.direction === WebhookDirection.OUTBOUND) {
    if (!existing.endpointUrl || !existing.platformId) {
      throw new Error("INVALID_STATE: Missing outbound endpoint or platform reference");
    }
    const cfg = await prisma.channelWebhookConfig.findUnique({
      where: { platformId: existing.platformId },
      select: { webhookSecret: true },
    });
    if (!cfg) {
      throw new Error("NOT_FOUND: Channel webhook secret not found");
    }

    const res = await sendSignedOutboundRequest({
      endpointUrl: existing.endpointUrl,
      webhookSecret: cfg.webhookSecret,
      eventType: existing.eventType,
      eventId: crypto.randomUUID(),
      payload: existing.payload,
      fetchFn,
    });

    const updated = await prisma.$transaction(async (tx) => {
      const row = await tx.webhookLog.update({
        where: { id: existing.id },
        data: {
          httpStatus: res.httpStatus,
          responseBody: toJsonInput(res.responseBody),
          status: res.ok ? WebhookStatus.PROCESSED : WebhookStatus.FAILED,
          errorCode: res.errorCode,
          errorMessage: res.errorMessage,
          attemptCount: { increment: 1 },
          lastAttemptAt: new Date(),
          replayedAt: new Date(),
        },
        include: {
          platform: { select: { name: true } },
          order: { select: { orderNumber: true } },
        },
      });

      await audit(tx, {
        organizationId: actorUser.organizationId,
        userId: actorUser.id,
        action: "UPDATE",
        entityType: "WebhookLogReplay",
        entityId: existing.id,
        oldValue: { status: existing.status, errorCode: existing.errorCode },
        newValue: { status: row.status, httpStatus: row.httpStatus },
      });

      return row;
    });

    return serializeWebhookLog(updated);
  }

  // INBOUND replay (e.g., after mapping missing SKUs)
  if (!existing.platformId) {
    throw new Error("INVALID_STATE: Missing platform reference on inbound log");
  }

  const cfg = await prisma.channelWebhookConfig.findUnique({
    where: { platformId: existing.platformId },
    select: { defaultBrandId: true, autoConfirmInbound: true },
  });

  const rawBodyForHash = JSON.stringify(existing.payload);
  const outcome = await processInboundOrderCandidate({
    organizationId: actorUser.organizationId,
    platformId: existing.platformId,
    channelKey: existing.channelKey ?? existing.platform?.key ?? "",
    defaultBrandId: cfg?.defaultBrandId ?? null,
    autoConfirmInbound: cfg?.autoConfirmInbound ?? false,
    rawPayload: existing.payload,
    rawBodyForHash,
  });

  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.webhookLog.update({
      where: { id: existing.id },
      data: {
        externalOrderId: outcome.externalOrderId ?? existing.externalOrderId,
        idempotencyKey: outcome.idempotencyKey ?? existing.idempotencyKey,
        httpStatus: outcome.httpStatus,
        responseBody: toJsonInput(outcome.responseBody),
        status: outcome.status,
        errorCode: outcome.errorCode ?? null,
        errorMessage: outcome.errorMessage ?? null,
        orderId: outcome.orderId ?? existing.orderId,
        attemptCount: { increment: 1 },
        lastAttemptAt: new Date(),
        replayedAt: new Date(),
      },
      include: {
        platform: { select: { name: true } },
        order: { select: { orderNumber: true } },
      },
    });

    await audit(tx, {
      organizationId: actorUser.organizationId,
      userId: actorUser.id,
      action: "UPDATE",
      entityType: "WebhookLogReplay",
      entityId: existing.id,
      oldValue: { status: existing.status, errorCode: existing.errorCode },
      newValue: { status: row.status, orderId: row.orderId },
    });

    return row;
  });

  return serializeWebhookLog(updated);
}
