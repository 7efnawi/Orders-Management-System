import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isResponse, requireApiRole, wrapApi } from "@/lib/api";
import { createPlatform, listPlatforms } from "@/services/lookups";

const createPlatformSchema = z.object({
  name: z.string().trim().min(1).max(100),
  key: z.string().trim().max(60).nullable().optional(),
  hexColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).nullable().optional(),
  commissionRate: z.number().min(0).max(100).optional(),
  isDirect: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  return wrapApi(async () => {
    const user = await requireApiRole("OWNER", "MANAGER", "CASHIER");
    if (isResponse(user)) return user;

    const includeInactive =
      new URL(request.url).searchParams.get("includeInactive") === "true";
    const platforms = await listPlatforms(user.organizationId, includeInactive);
    return NextResponse.json({ platforms });
  });
}

export async function POST(request: NextRequest) {
  return wrapApi(async () => {
    const user = await requireApiRole("OWNER", "MANAGER");
    if (isResponse(user)) return user;

    const body = createPlatformSchema.parse(await request.json());
    const platform = await createPlatform(user.id, user.organizationId, body);
    return NextResponse.json({ platform }, { status: 201 });
  });
}
