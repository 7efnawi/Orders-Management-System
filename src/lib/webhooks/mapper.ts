import { z } from "zod";
import { PaymentMethod } from "@/types/enums";

export interface CanonicalInboundItem {
  sku?: string;
  productId?: string;
  name?: string;
  quantity: number;
  unitPrice?: number;
}

export interface CanonicalInboundOrder {
  externalOrderId: string;
  brandName?: string;
  customer: {
    name: string;
    phone: string;
    address?: string;
    notes?: string;
  };
  items: CanonicalInboundItem[];
  paymentMethod: PaymentMethod;
  discount: number;
  discountReason?: string;
  notes?: string;
}

export type ParseInboundResult =
  | { ok: true; data: CanonicalInboundOrder }
  | {
      ok: false;
      code: "VALIDATION_ERROR" | "UNSUPPORTED_ORDER_TYPE";
      message: string;
      details?: unknown;
    };

const UNSUPPORTED_FULFILLMENT_TYPES = new Set([
  "PICKUP",
  "TAKEAWAY",
  "DINE_IN",
  "DINEIN",
  "SELF_COLLECT",
  "CURBSIDE",
]);

const CanonicalSchema = z.object({
  externalOrderId: z.string().trim().min(1, "externalOrderId is required"),
  brandName: z.string().trim().min(1).optional(),
  customer: z.object({
    name: z.string().trim().min(1, "customer.name is required"),
    phone: z.string().trim().min(3, "customer.phone is required"),
    address: z.string().trim().optional(),
    notes: z.string().trim().optional(),
  }),
  items: z
    .array(
      z
        .object({
          sku: z.string().trim().min(1).optional(),
          productId: z.string().trim().min(1).optional(),
          name: z.string().trim().optional(),
          quantity: z.number().int().positive(),
          unitPrice: z.number().nonnegative().optional(),
        })
        .refine((item) => Boolean(item.sku || item.productId), {
          message: "Each item must provide sku or productId",
        })
    )
    .min(1, "Order must contain at least one item"),
  paymentMethod: z.enum([PaymentMethod.CASH, PaymentMethod.VISA, PaymentMethod.ONLINE]),
  discount: z.number().nonnegative().default(0),
  discountReason: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

function asRecord(val: unknown): Record<string, unknown> | null {
  return val && typeof val === "object" && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;
}

function asNonEmptyString(val: unknown): string | undefined {
  if (typeof val !== "string") return undefined;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function normalizePaymentMethod(raw: Record<string, unknown>): PaymentMethod {
  const direct = asNonEmptyString(raw.paymentMethod)?.toUpperCase();
  if (direct === PaymentMethod.CASH || direct === "COD") return PaymentMethod.CASH;
  if (direct === PaymentMethod.VISA || direct === "CARD") return PaymentMethod.VISA;
  if (direct === PaymentMethod.ONLINE || direct === "PREPAID" || direct === "PAID") {
    return PaymentMethod.ONLINE;
  }

  const paymentObj = asRecord(raw.payment);
  const paymentType = paymentObj?.type ?? raw.paymentType;
  if (typeof paymentType === "number") {
    if (paymentType === 1) return PaymentMethod.CASH;
    if (paymentType === 2) return PaymentMethod.VISA;
    return PaymentMethod.ONLINE;
  }
  if (typeof paymentType === "string") {
    const upper = paymentType.trim().toUpperCase();
    if (upper === "CASH" || upper === "COD") return PaymentMethod.CASH;
    if (upper === "VISA" || upper === "CARD") return PaymentMethod.VISA;
  }
  if (raw.channelOrderDisplayId || raw.channelOrderId || paymentObj) {
    return PaymentMethod.ONLINE;
  }
  return PaymentMethod.CASH;
}

function extractAddress(raw: Record<string, unknown>, customerObj: Record<string, unknown> | null): string | undefined {
  const direct =
    asNonEmptyString(customerObj?.address) ?? asNonEmptyString(raw.address);
  if (direct) return direct;

  const addrObj = asRecord(raw.deliveryAddress) ?? asRecord(customerObj?.deliveryAddress);
  if (!addrObj) return undefined;

  const parts = [
    asNonEmptyString(addrObj.street),
    asNonEmptyString(addrObj.streetNumber),
    asNonEmptyString(addrObj.city),
    asNonEmptyString(addrObj.postalCode),
  ].filter((p): p is string => Boolean(p));

  return parts.length > 0 ? parts.join(", ") : undefined;
}

/**
 * Validates and normalizes incoming webhook payloads (Canonical/n8n/Make or Deliverect/Grubtech aliases)
 * while enforcing the 100% Delivery Dark Kitchen invariant (no pickup/dine-in).
 */
export function parseInboundOrderPayload(rawInput: unknown): ParseInboundResult {
  const raw = asRecord(rawInput);
  if (!raw) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Webhook payload must be a JSON object",
    };
  }

  const rawFulfillment =
    asNonEmptyString(raw.orderType) ??
    asNonEmptyString(raw.fulfillmentType) ??
    asNonEmptyString(raw.serviceType);
  if (rawFulfillment) {
    const normalizedType = rawFulfillment.toUpperCase().replace(/[\s-]+/g, "_");
    if (UNSUPPORTED_FULFILLMENT_TYPES.has(normalizedType)) {
      return {
        ok: false,
        code: "UNSUPPORTED_ORDER_TYPE",
        message: `Unsupported orderType "${rawFulfillment}": system operates 100% delivery only`,
      };
    }
  }

  const customerObj = asRecord(raw.customer);
  const rawItems = Array.isArray(raw.items) ? raw.items : [];

  const normalized = {
    externalOrderId:
      asNonEmptyString(raw.externalOrderId) ??
      asNonEmptyString(raw.channelOrderDisplayId) ??
      asNonEmptyString(raw.channelOrderId) ??
      asNonEmptyString(raw.orderId) ??
      "",
    brandName:
      asNonEmptyString(raw.brandName) ??
      asNonEmptyString(raw.brand) ??
      asNonEmptyString(raw.storeName),
    customer: {
      name: asNonEmptyString(customerObj?.name) ?? "",
      phone:
        asNonEmptyString(customerObj?.phone) ??
        asNonEmptyString(customerObj?.phoneNumber) ??
        "",
      address: extractAddress(raw, customerObj),
      notes:
        asNonEmptyString(customerObj?.notes) ??
        asNonEmptyString(customerObj?.note),
    },
    items: rawItems.map((entry) => {
      const item = asRecord(entry) ?? {};
      const sku =
        asNonEmptyString(item.sku) ??
        asNonEmptyString(item.externalSku) ??
        asNonEmptyString(item.plu);
      const productId = asNonEmptyString(item.productId);
      const name = asNonEmptyString(item.name);
      const quantity = Number(item.quantity ?? 0);
      const priceCandidate = item.unitPrice ?? item.price;
      const unitPrice =
        typeof priceCandidate === "number" && Number.isFinite(priceCandidate)
          ? priceCandidate
          : undefined;
      return {
        ...(sku ? { sku } : {}),
        ...(productId ? { productId } : {}),
        ...(name ? { name } : {}),
        quantity,
        ...(unitPrice !== undefined ? { unitPrice } : {}),
      };
    }),
    paymentMethod: normalizePaymentMethod(raw),
    discount:
      typeof raw.discount === "number" && Number.isFinite(raw.discount)
        ? raw.discount
        : 0,
    discountReason: asNonEmptyString(raw.discountReason),
    notes: asNonEmptyString(raw.notes) ?? asNonEmptyString(raw.note),
  };

  const parsed = CanonicalSchema.safeParse(normalized);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Invalid inbound webhook order payload",
      details: parsed.error.flatten(),
    };
  }

  return { ok: true, data: parsed.data };
}
