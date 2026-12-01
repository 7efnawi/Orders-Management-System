import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireApiRole, isResponse, wrapApi } from "@/lib/api";
import { transitionOrderStatus } from "@/services/orders";
import { OrderStatus, CancelReason } from "@prisma/client";

export const transitionSchema = z.object({
  status: z.nativeEnum(OrderStatus),
  cancelReason: z.nativeEnum(CancelReason).optional().nullable(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return wrapApi(async () => {
    const user = await requireApiRole("OWNER", "MANAGER", "CASHIER", "KITCHEN");
    if (isResponse(user)) return user;

    const { id } = await params;
    const body = await req.json();
    const { status, cancelReason } = transitionSchema.parse(body);

    // التحقق من صلاحيات دور المطبخ: يُسمح له فقط ببدء التحضير والتجهيز
    if (user.role === "KITCHEN") {
      if (status !== OrderStatus.PREPARING && status !== OrderStatus.READY) {
        return NextResponse.json(
          {
            code: "FORBIDDEN",
            message: "Kitchen staff can only advance orders to PREPARING or READY",
          },
          { status: 403 }
        );
      }
    }

    const updated = await transitionOrderStatus(
      user.id,
      user.organizationId,
      id,
      status,
      cancelReason
    );
    return NextResponse.json(updated);
  });
}
