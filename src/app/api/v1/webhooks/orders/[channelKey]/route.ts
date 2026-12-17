import { NextResponse, type NextRequest } from "next/server";
import { apiError } from "@/lib/api";
import { ingestInboundOrderWebhook } from "@/services/webhooks";

/**
 * Public Inbound Order Webhook Gateway.
 * Authenticates tenant via `X-API-Key` (or `org` slug + HMAC-SHA256 `X-Webhook-Signature`).
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ channelKey: string }> }
) {
  try {
    const { channelKey } = await params;
    const rawBody = await request.text();
    const headers: Record<string, string> = {};
    request.headers.forEach((value, key) => {
      headers[key] = value;
    });

    const orgSlug = new URL(request.url).searchParams.get("org");
    const result = await ingestInboundOrderWebhook({
      channelKey,
      rawBody,
      headers,
      orgSlug,
    });

    return NextResponse.json(result.body, { status: result.httpStatus });
  } catch (err) {
    console.error("[api:v1:webhooks:orders]", err);
    return apiError("INTERNAL", "Unexpected error processing inbound webhook", 500);
  }
}
