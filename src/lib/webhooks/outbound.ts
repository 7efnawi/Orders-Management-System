import crypto from "node:crypto";
import type { OrderStatus } from "@/types/enums";

export const WEBHOOK_EVENT_TYPES = [
  "ORDER_STATUS_CHANGED",
  "ITEM_AVAILABILITY_CHANGED",
] as const;

export type WebhookEventType = (typeof WEBHOOK_EVENT_TYPES)[number];

const BLOCKED_HOSTNAMES = new Set([
  "169.254.169.254",
  "metadata.google.internal",
  "0.0.0.0",
]);

/** Validates outbound callback URLs against SSRF targets and enforces HTTPS in production. */
export function isSafeOutboundUrl(
  rawUrl: string,
  nodeEnv: string | undefined = process.env.NODE_ENV
): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return false;
    }
    if (nodeEnv === "production" && parsed.protocol !== "https:") {
      return false;
    }
    const hostname = parsed.hostname.toLowerCase();
    if (!hostname || BLOCKED_HOSTNAMES.has(hostname)) {
      return false;
    }
    if (hostname.startsWith("169.254.")) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export interface OrderStatusWebhookPayload {
  event: "ORDER_STATUS_CHANGED";
  eventId: string;
  timestamp: string;
  organizationId: string;
  channelKey: string | null;
  data: {
    orderId: string;
    orderNumber: string;
    externalOrderId: string | null;
    previousStatus: OrderStatus;
    status: OrderStatus;
    subtotal: number;
    discount: number;
    taxAmount: number;
    deliveryFee: number;
    cancelReason?: string | null;
  };
}

/** Builds a standardized ORDER_STATUS_CHANGED callback payload. */
export function buildOrderStatusWebhookPayload(params: {
  organizationId: string;
  channelKey: string | null;
  order: {
    id: string;
    orderNumber: string;
    externalId: string | null;
    previousStatus: OrderStatus;
    status: OrderStatus;
    subtotal: number;
    discount: number;
    taxAmount: number;
    deliveryFee: number;
    cancelReason?: string | null;
  };
}): OrderStatusWebhookPayload {
  return {
    event: "ORDER_STATUS_CHANGED",
    eventId: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    organizationId: params.organizationId,
    channelKey: params.channelKey,
    data: {
      orderId: params.order.id,
      orderNumber: params.order.orderNumber,
      externalOrderId: params.order.externalId,
      previousStatus: params.order.previousStatus,
      status: params.order.status,
      subtotal: params.order.subtotal,
      discount: params.order.discount,
      taxAmount: params.order.taxAmount,
      deliveryFee: params.order.deliveryFee,
      ...(params.order.cancelReason ? { cancelReason: params.order.cancelReason } : {}),
    },
  };
}

export interface ItemAvailabilityWebhookPayload {
  event: "ITEM_AVAILABILITY_CHANGED";
  eventId: string;
  timestamp: string;
  organizationId: string;
  channelKey: string | null;
  data: {
    productId: string;
    productName: string;
    externalSku: string;
    available: boolean;
  };
}

/** Builds a standardized Auto-86ing ITEM_AVAILABILITY_CHANGED callback payload. */
export function buildItemAvailabilityWebhookPayload(params: {
  organizationId: string;
  channelKey: string | null;
  productId: string;
  productName: string;
  externalSku: string;
  isActive: boolean;
}): ItemAvailabilityWebhookPayload {
  return {
    event: "ITEM_AVAILABILITY_CHANGED",
    eventId: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    organizationId: params.organizationId,
    channelKey: params.channelKey,
    data: {
      productId: params.productId,
      productName: params.productName,
      externalSku: params.externalSku,
      available: params.isActive,
    },
  };
}
