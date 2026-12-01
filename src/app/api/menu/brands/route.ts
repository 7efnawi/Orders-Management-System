import { NextResponse } from "next/server";
import { z } from "zod";
import { isResponse, requireApiRole, wrapApi } from "@/lib/api";
import { createBrand, listBrands } from "@/services/menu";

export async function GET(request: Request) {
  return wrapApi(async () => {
    const user = await requireApiRole("OWNER", "MANAGER", "CASHIER");
    if (isResponse(user)) return user;
    const includeInactive =
      new URL(request.url).searchParams.get("includeInactive") === "true";
    return NextResponse.json({
      brands: await listBrands(user.organizationId, includeInactive),
    });
  });
}

const createBrandSchema = z.object({
  name: z.string().trim().min(1).max(100),
  hexColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).nullable().optional(),
  badgeLabel: z.string().trim().max(12).nullable().optional(),
  isDefault: z.boolean().optional(),
});

export async function POST(request: Request) {
  return wrapApi(async () => {
    const user = await requireApiRole("OWNER", "MANAGER");
    if (isResponse(user)) return user;

    const body = createBrandSchema.parse(await request.json());
    const brand = await createBrand(user.id, user.organizationId, body);
    return NextResponse.json(brand, { status: 201 });
  });
}
