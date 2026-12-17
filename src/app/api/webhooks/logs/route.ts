import { NextResponse, type NextRequest } from "next/server";
import { isResponse, requireApiRole, wrapApi } from "@/lib/api";
import { WebhookDirection, WebhookStatus } from "@/types/enums";
import { listWebhookLogs } from "@/services/webhooks";

export async function GET(request: NextRequest) {
  return wrapApi(async () => {
    const user = await requireApiRole("OWNER", "MANAGER");
    if (isResponse(user)) return user;

    const { searchParams } = new URL(request.url);
    const directionParam = searchParams.get("direction");
    const statusParam = searchParams.get("status");

    const direction =
      directionParam && Object.values(WebhookDirection).includes(directionParam as WebhookDirection)
        ? (directionParam as WebhookDirection)
        : undefined;
    const status =
      statusParam && Object.values(WebhookStatus).includes(statusParam as WebhookStatus)
        ? (statusParam as WebhookStatus)
        : undefined;

    const result = await listWebhookLogs(user.organizationId, {
      direction,
      status,
      platformId: searchParams.get("platformId") || undefined,
      search: searchParams.get("search") || undefined,
      page: Number(searchParams.get("page")) || 1,
      pageSize: Number(searchParams.get("pageSize")) || 25,
    });

    return NextResponse.json(result);
  });
}
