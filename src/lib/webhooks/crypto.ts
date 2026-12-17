import crypto from "node:crypto";

const SENSITIVE_HEADER_KEYS = new Set([
  "x-api-key",
  "authorization",
  "cookie",
  "set-cookie",
  "x-webhook-secret",
]);

/** Generates a prefixed API key (`ocs_wh_...`) along with its SHA-256 hash and safe display prefix. */
export function generateApiKey(): { rawKey: string; hash: string; prefix: string } {
  const rawKey = `ocs_wh_${crypto.randomBytes(24).toString("hex")}`;
  return {
    rawKey,
    hash: hashApiKey(rawKey),
    prefix: rawKey.slice(0, 14),
  };
}

/** Generates a prefixed HMAC signing secret (`whsec_...`). */
export function generateWebhookSecret(): string {
  return `whsec_${crypto.randomBytes(24).toString("hex")}`;
}

/** Computes deterministic SHA-256 hex digest for API key lookup without storing plaintext keys. */
export function hashApiKey(rawKey: string): string {
  return crypto.createHash("sha256").update(rawKey.trim()).digest("hex");
}

/** Computes deterministic SHA-256 hex digest of a raw webhook request body for idempotency checks. */
export function hashPayload(rawBody: string): string {
  return crypto.createHash("sha256").update(rawBody).digest("hex");
}

/** Computes an HMAC-SHA256 signature formatted as `sha256=<hex>`. */
export function computeHmacSignature(rawBody: string, secret: string): string {
  const digest = crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  return `sha256=${digest}`;
}

/**
 * Verifies an incoming HMAC-SHA256 signature using constant-time comparison.
 * Accepts either `sha256=<hex>` or raw `<hex>`. Never throws on malformed input.
 */
export function verifyHmacSignature(
  rawBody: string,
  secret: string,
  headerValue: string | null | undefined
): boolean {
  if (!secret || !headerValue) return false;
  const normalized = headerValue.trim().replace(/^sha256=/i, "");
  if (!normalized || !/^[0-9a-fA-F]+$/.test(normalized)) return false;

  const expectedHex = crypto
    .createHmac("sha256", secret)
    .update(rawBody, "utf8")
    .digest("hex");

  const actualBuf = Buffer.from(normalized.toLowerCase(), "hex");
  const expectedBuf = Buffer.from(expectedHex, "hex");
  if (actualBuf.length === 0 || actualBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

/** Redacts authentication credentials before persisting incoming HTTP headers into WebhookLog. */
export function sanitizeHeaders(headers: Record<string, string>): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, val] of Object.entries(headers)) {
    const lower = key.toLowerCase();
    result[lower] = SENSITIVE_HEADER_KEYS.has(lower) ? "[REDACTED]" : val;
  }
  return result;
}
