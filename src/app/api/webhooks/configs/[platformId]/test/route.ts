import { NextResponse, type NextRequest } from "next/server";
import { isResponse, requireApiRole, wrapApi } from "@/lib/api";
import { sendTestOutboundWebhook } from "@/services/webhooks";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ platformId: string }> }
) {
  return wrapApi(async () => {
    const user = await requireApiRole("OWNER", "MANAGER");
    if (isResponse(user)) return user;

    const { platformId } = await params;
    const log = await sendTestOutboundWebhook(user.id, user.organizationId, platformId);
    return NextResponse.json({ log });
  });
}
