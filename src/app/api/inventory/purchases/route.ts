import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isResponse, requireApiRole, wrapApi } from "@/lib/api";
import {
  listPurchaseInvoices,
  recordPurchaseInvoice,
} from "@/services/inventory";

const createPurchaseSchema = z.object({
  supplierName: z.string().trim().min(1).max(160),
  invoiceNumber: z.string().trim().max(80).nullable().optional(),
  notes: z.string().trim().max(500).nullable().optional(),
  purchasedAt: z.string().optional().nullable(),
  items: z
    .array(
      z.object({
        ingredientId: z.string().uuid(),
        purchaseQuantity: z.number().positive(),
        totalCost: z.number().nonnegative(),
      })
    )
    .min(1),
});

export async function GET() {
  return wrapApi(async () => {
    const user = await requireApiRole("OWNER", "MANAGER");
    if (isResponse(user)) return user;

    const invoices = await listPurchaseInvoices(user.organizationId, 30);
    return NextResponse.json({ invoices });
  });
}

export async function POST(request: NextRequest) {
  return wrapApi(async () => {
    const user = await requireApiRole("OWNER", "MANAGER");
    if (isResponse(user)) return user;

    const body = createPurchaseSchema.parse(await request.json());
    const invoice = await recordPurchaseInvoice(
      user.id,
      user.organizationId,
      body
    );
    return NextResponse.json({ invoice }, { status: 201 });
  });
}
