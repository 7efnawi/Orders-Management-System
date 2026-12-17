/**
 * Phase 3B TDD Verification Suite:
 * - Constant-time HMAC-SHA256 verification, API key generation/hashing, header redaction
 * - Canonical & Deliverect/Grubtech inbound payload normalization
 * - 100% Delivery Dark Kitchen enforcement (rejecting pickup/takeaway/dine-in)
 * - Outbound URL SSRF protection & standardized event payload builders
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  generateApiKey,
  generateWebhookSecret,
  hashApiKey,
  hashPayload,
  computeHmacSignature,
  verifyHmacSignature,
  sanitizeHeaders,
} from "../../src/lib/webhooks/crypto";
import { parseInboundOrderPayload } from "../../src/lib/webhooks/mapper";
import {
  WEBHOOK_EVENT_TYPES,
  isSafeOutboundUrl,
  buildOrderStatusWebhookPayload,
  buildItemAvailabilityWebhookPayload,
} from "../../src/lib/webhooks/outbound";
import { sendSignedOutboundRequest, type FetchLike } from "../../src/services/webhooks";
import { PaymentMethod, OrderStatus } from "../../src/types/enums";

describe("Phase 3B: Webhook Crypto & Sanitization", () => {
  it("generates prefixed API keys and deterministic SHA-256 hashes", () => {
    const { rawKey, hash, prefix } = generateApiKey();
    assert.ok(rawKey.startsWith("ocs_wh_"));
    assert.equal(rawKey.length, 55);
    assert.equal(prefix, rawKey.slice(0, 14));
    assert.equal(hashApiKey(rawKey), hash);

    const secret = generateWebhookSecret();
    assert.ok(secret.startsWith("whsec_"));
    assert.equal(secret.length, 54);
  });

  it("verifies HMAC-SHA256 signatures in constant time and rejects tampered payloads", () => {
    const secret = "whsec_test_secret_key_123456";
    const body = JSON.stringify({ externalOrderId: "EXT-101", total: 250 });
    const sig = computeHmacSignature(body, secret);

    assert.ok(sig.startsWith("sha256="));
    assert.equal(verifyHmacSignature(body, secret, sig), true);
    assert.equal(verifyHmacSignature(body, secret, sig.replace("sha256=", "")), true);
    assert.equal(verifyHmacSignature(body + " ", secret, sig), false);
    assert.equal(verifyHmacSignature(body, secret, "sha256=deadbeef"), false);
    assert.equal(verifyHmacSignature(body, secret, null), false);
    assert.equal(verifyHmacSignature(body, "", sig), false);
  });

  it("redacts sensitive credentials from logged headers", () => {
    const sanitized = sanitizeHeaders({
      "Content-Type": "application/json",
      "X-API-Key": "ocs_wh_supersecret",
      Authorization: "Bearer token123",
      Cookie: "session=abc",
      "x-webhook-secret": "whsec_abc",
      "X-Webhook-Signature": "sha256=abcdef",
    });

    assert.equal(sanitized["content-type"], "application/json");
    assert.equal(sanitized["x-api-key"], "[REDACTED]");
    assert.equal(sanitized["authorization"], "[REDACTED]");
    assert.equal(sanitized["cookie"], "[REDACTED]");
    assert.equal(sanitized["x-webhook-secret"], "[REDACTED]");
    assert.equal(sanitized["x-webhook-signature"], "sha256=abcdef");
  });

  it("hashes payload consistently for idempotency guards", () => {
    assert.equal(hashPayload('{"a":1}'), hashPayload('{"a":1}'));
    assert.notEqual(hashPayload('{"a":1}'), hashPayload('{"a":2}'));
  });
});

describe("Phase 3B: Inbound Payload Mapper & Dark Kitchen Guardrails", () => {
  it("parses canonical n8n/Make order payloads accurately", () => {
    const result = parseInboundOrderPayload({
      externalOrderId: "N8N-9001",
      brandName: "Smash Burger",
      customer: {
        name: "Ahmed Ali",
        phone: "01012345678",
        address: "15 Maadi St, Cairo",
        notes: "Ring doorbell",
      },
      items: [
        { sku: "SMASH-DBL", name: "Double Smash", quantity: 2, unitPrice: 180 },
      ],
      paymentMethod: "CASH",
      discount: 10,
      discountReason: "Promo code",
      notes: "Extra sauce",
    });

    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.data.externalOrderId, "N8N-9001");
      assert.equal(result.data.brandName, "Smash Burger");
      assert.equal(result.data.customer.phone, "01012345678");
      assert.equal(result.data.paymentMethod, PaymentMethod.CASH);
      assert.equal(result.data.items.length, 1);
      assert.equal(result.data.items[0].sku, "SMASH-DBL");
      assert.equal(result.data.items[0].quantity, 2);
      assert.equal(result.data.discount, 10);
    }
  });

  it("normalizes Deliverect / Grubtech aggregator payloads", () => {
    const result = parseInboundOrderPayload({
      channelOrderDisplayId: "DLV-4421",
      brand: "Cloud Wings",
      orderType: "DELIVERY",
      customer: {
        name: "Sara Hassan",
        phoneNumber: "+201099887766",
      },
      deliveryAddress: {
        street: "12 Zamalek Ave",
        city: "Cairo",
        postalCode: "11211",
      },
      items: [
        { plu: "WINGS-6PC", name: "BBQ Wings", quantity: 1, price: 220 },
      ],
      payment: { type: 0 }, // 0 -> ONLINE in Deliverect convention
    });

    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.data.externalOrderId, "DLV-4421");
      assert.equal(result.data.brandName, "Cloud Wings");
      assert.equal(result.data.customer.phone, "+201099887766");
      assert.equal(result.data.customer.address, "12 Zamalek Ave, Cairo, 11211");
      assert.equal(result.data.items[0].sku, "WINGS-6PC");
      assert.equal(result.data.paymentMethod, PaymentMethod.ONLINE);
    }
  });

  it("rejects PICKUP / TAKEAWAY / DINE_IN orders per 100% Delivery Dark Kitchen invariant", () => {
    for (const orderType of ["PICKUP", "takeaway", "DINE_IN", "self_collect"]) {
      const res = parseInboundOrderPayload({
        externalOrderId: `EXT-${orderType}`,
        orderType,
        customer: { name: "Test", phone: "01000000000" },
        items: [{ sku: "ITEM-1", quantity: 1 }],
        paymentMethod: "CASH",
      });
      assert.equal(res.ok, false);
      if (!res.ok) {
        assert.equal(res.code, "UNSUPPORTED_ORDER_TYPE");
      }
    }
  });

  it("returns VALIDATION_ERROR on missing required fields", () => {
    const res = parseInboundOrderPayload({
      externalOrderId: "",
      customer: { name: "", phone: "" },
      items: [],
    });
    assert.equal(res.ok, false);
    if (!res.ok) {
      assert.equal(res.code, "VALIDATION_ERROR");
    }
  });
});

describe("Phase 3B: Outbound Security & Payload Builders", () => {
  it("blocks unsafe metadata / non-HTTP URLs and enforces HTTPS in production", () => {
    assert.equal(isSafeOutboundUrl("https://hooks.example.com/orders", "production"), true);
    assert.equal(isSafeOutboundUrl("http://hooks.example.com/orders", "production"), false);
    assert.equal(isSafeOutboundUrl("http://localhost:5678/webhook", "development"), true);
    assert.equal(isSafeOutboundUrl("http://169.254.169.254/latest/meta-data", "development"), false);
    assert.equal(isSafeOutboundUrl("http://metadata.google.internal/computeMetadata", "development"), false);
    assert.equal(isSafeOutboundUrl("ftp://example.com/hook", "development"), false);
    assert.equal(isSafeOutboundUrl("not-a-url", "development"), false);
  });

  it("builds consistent ORDER_STATUS_CHANGED and ITEM_AVAILABILITY_CHANGED payloads", () => {
    assert.ok(WEBHOOK_EVENT_TYPES.includes("ORDER_STATUS_CHANGED"));
    assert.ok(WEBHOOK_EVENT_TYPES.includes("ITEM_AVAILABILITY_CHANGED"));

    const statusPayload = buildOrderStatusWebhookPayload({
      organizationId: "org-1",
      channelKey: "talabat",
      order: {
        id: "ord-1",
        orderNumber: "ORD-20261217-0001",
        externalId: "TAL-999",
        previousStatus: OrderStatus.NEW,
        status: OrderStatus.CONFIRMED,
        subtotal: 200,
        discount: 0,
        taxAmount: 28,
        deliveryFee: 20,
      },
    });
    assert.equal(statusPayload.event, "ORDER_STATUS_CHANGED");
    assert.equal(statusPayload.channelKey, "talabat");
    assert.equal(statusPayload.data.externalOrderId, "TAL-999");
    assert.equal(statusPayload.data.status, OrderStatus.CONFIRMED);

    const availPayload = buildItemAvailabilityWebhookPayload({
      organizationId: "org-1",
      channelKey: "talabat",
      productId: "prod-1",
      productName: "Crispy Chicken",
      externalSku: "CHK-01",
      isActive: false,
    });
    assert.equal(availPayload.event, "ITEM_AVAILABILITY_CHANGED");
    assert.equal(availPayload.data.externalSku, "CHK-01");
    assert.equal(availPayload.data.available, false);
  });

  it("signs outbound HTTP webhooks with HMAC-SHA256 and retries once on 5xx", async () => {
    const secret = "whsec_outbound_test_999";
    let calls = 0;
    let capturedSignature: string | null = null;
    let capturedBody = "";

    const mockFetch: FetchLike = async (_url, init) => {
      calls += 1;
      const headers = (init?.headers ?? {}) as Record<string, string>;
      capturedSignature = headers["X-Webhook-Signature"] ?? null;
      capturedBody = String(init?.body ?? "");
      if (calls === 1) {
        return new Response(JSON.stringify({ retry: true }), { status: 503 });
      }
      return new Response(JSON.stringify({ received: true }), { status: 200 });
    };

    const res = await sendSignedOutboundRequest({
      endpointUrl: "https://hooks.example.com/callback",
      webhookSecret: secret,
      eventType: "ORDER_STATUS_CHANGED",
      eventId: "evt-123",
      payload: { event: "ORDER_STATUS_CHANGED", orderId: "ord-1" },
      fetchFn: mockFetch,
      retryDelayMs: 1,
    });

    assert.equal(res.ok, true);
    assert.equal(res.attemptCount, 2);
    assert.equal(res.httpStatus, 200);
    assert.ok(capturedSignature);
    assert.equal(verifyHmacSignature(capturedBody, secret, capturedSignature), true);
  });

  it("blocks unsafe outbound SSRF URLs before calling fetch", async () => {
    let called = false;
    const mockFetch: FetchLike = async () => {
      called = true;
      return new Response("ok", { status: 200 });
    };

    const res = await sendSignedOutboundRequest({
      endpointUrl: "http://169.254.169.254/latest/meta-data",
      webhookSecret: "whsec_test",
      eventType: "WEBHOOK_TEST",
      eventId: "evt-ssrf",
      payload: { ping: true },
      fetchFn: mockFetch,
      retryDelayMs: 1,
    });

    assert.equal(called, false);
    assert.equal(res.ok, false);
    assert.equal(res.errorCode, "UNSAFE_OUTBOUND_URL");
  });
});
