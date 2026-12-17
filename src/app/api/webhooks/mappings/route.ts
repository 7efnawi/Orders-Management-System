import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isResponse, requireApiRole, wrapApi } from "@/lib/api";
import { listProductMappings, upsertProductMapping } from "@/services/webhooks";

const upsertMappingSchema = z.object({
  platformId: z.string().uuid(),
  productId: z.string().uuid(),
  externalSku: z.string().trim().min(1).max(120),
  externalName: z.string().trim().max(200).nullable().optional(),
});

export async function GET(request: NextRequest) {
  return wrapApi(async () => {
    const user = await requireApiRole("OWNER", "MANAGER");
    if (isResponse(user)) return user;

    const { searchParams } = new URL(request.url);
    const mappings = await listProductMappings(user.organizationId, {
      platformId: searchParams.get("platformId") || undefined,
      search: searchParams.get("search") || undefined,
      includeInactive: searchParams.get("includeInactive") === "true",
    });

    return NextResponse.json({ mappings });
  });
}

export async function POST(request: NextRequest) {
  return wrapApi(async () => {
    const user = await requireApiRole("OWNER", "MANAGER");
    if (isResponse(user)) return user;

    const body = upsertMappingSchema.parse(await request.json());
    const mapping = await upsertProductMapping(user.id, user.organizationId, body);
    return NextResponse.json({ mapping }, { status: 201 });
  });
}
