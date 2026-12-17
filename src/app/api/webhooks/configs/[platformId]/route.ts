import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isResponse, requireApiRole, wrapApi } from "@/lib/api";
import { WEBHOOK_EVENT_TYPES } from "@/lib/webhooks/outbound";
import { upsertChannelWebhookConfig } from "@/services/webhooks";

const upsertSchema = z.object({
  isEnabled: z.boolean().optional(),
  defaultBrandId: z.string().uuid().nullable().optional(),
  outboundUrl: z.string().trim().max(500).nullable().optional(),
  outboundEvents: z.array(z.enum(WEBHOOK_EVENT_TYPES)).optional(),
  autoConfirmInbound: z.boolean().optional(),
});

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ platformId: string }> }
) {
  return wrapApi(async () => {
    const user = await requireApiRole("OWNER", "MANAGER");
    if (isResponse(user)) return user;

    const { platformId } = await params;
    const body = upsertSchema.parse(await request.json());
    const result = await upsertChannelWebhookConfig(
      user.id,
      user.organizationId,
      platformId,
      body
    );
    return NextResponse.json(result);
  });
}
