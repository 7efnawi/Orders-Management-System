import { NextResponse } from "next/server";
import { isResponse, requireApiRole, wrapApi } from "@/lib/api";
import { listChannelWebhookConfigs } from "@/services/webhooks";

export async function GET() {
  return wrapApi(async () => {
    const user = await requireApiRole("OWNER", "MANAGER");
    if (isResponse(user)) return user;

    const configs = await listChannelWebhookConfigs(user.organizationId);
    return NextResponse.json({ configs });
  });
}
