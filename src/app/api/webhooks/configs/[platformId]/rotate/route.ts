import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isResponse, requireApiRole, wrapApi } from "@/lib/api";
import { rotateChannelWebhookCredentials } from "@/services/webhooks";

const rotateSchema = z.object({
  target: z.enum(["apiKey", "secret", "both"]).default("both"),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ platformId: string }> }
) {
  return wrapApi(async () => {
    const user = await requireApiRole("OWNER", "MANAGER");
    if (isResponse(user)) return user;

    const { platformId } = await params;
    const raw = await request.json().catch(() => ({}));
    const { target } = rotateSchema.parse(raw);

    const result = await rotateChannelWebhookCredentials(
      user.id,
      user.organizationId,
      platformId,
      target
    );
    return NextResponse.json(result);
  });
}
