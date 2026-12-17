import {
  Prisma,
  Role,
  OrderStatus,
  PaymentMethod,
  CancelReason,
  DiscountStatus,
  DriverType,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import { assertTenantScope } from "@/lib/auth";
import {
  calculateOrderCogsAndDeductions,
  type OrderBomLine,
} from "@/lib/inventory";
import {
  assertTransition,
  calculateOrderTotals,
  calculatePlatformCommission,
  getStatusTimestampField,
} from "@/lib/orderStateMachine";
import { findOrCreateCustomer, type CustomerInput } from "./customers";

export interface CreateOrderItemInput {
  productId: string;
  quantity: number;
}

export interface CreateOrderInput {
  platformId: string;
  brandId: string;
  externalId?: string | null;
  customer: CustomerInput;
  zoneId?: string | null;
  driverId?: string | null;
  items: CreateOrderItemInput[];
  paymentMethod: PaymentMethod;
  discount?: number;
  discountReason?: string | null;
  notes?: string | null;
}

export interface OrderListFilters {
  status?: OrderStatus;
  brandId?: string;
  platformId?: string;
  date?: string;
  search?: string;
  limit?: number;
  offset?: number;
}

/** Generates clean auto-increment daily order number ORD-YYYYMMDD-XXXX with per-tenant concurrency lock */
async function generateOrderNumber(
  tx: Prisma.TransactionClient,
  organizationId: string
): Promise<string> {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const dateStr = `${year}${month}${day}`;

  // Acquire transaction-scoped advisory lock per tenant + date
  try {
    await tx.$executeRawUnsafe(`SELECT pg_advisory_xact_lock(hashtext('order_seq_${organizationId}_${dateStr}'))`);
  } catch {
    // If raw query fails in an environment without advisory locks, fallback continues safely
  }

  // Find the highest sequence generated today for this tenant
  const latestOrder = await tx.order.findFirst({
    where: {
      organizationId,
      orderNumber: { startsWith: `ORD-${dateStr}-` },
    },
    orderBy: { orderNumber: "desc" },
    select: { orderNumber: true },
  });

  let nextSeq = 1;
  if (latestOrder) {
    const parts = latestOrder.orderNumber.split("-");
    const lastNum = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(lastNum)) {
      nextSeq = lastNum + 1;
    }
  }

  const seq = String(nextSeq).padStart(4, "0");
  return `ORD-${dateStr}-${seq}`;
}

/**
 * Creates an order atomically within a single transaction, taking snapshot prices,
 * calculating financial totals (tax & platform commission), updating customer stats,
 * handling discount rules, and creating an audit log.
 */
export async function createOrder(
  actorUser: { id: string; role: Role; organizationId: string },
  input: CreateOrderInput
) {
  const organizationId = actorUser.organizationId;
  if (!organizationId) {
    throw new Error("FORBIDDEN: Missing organization context");
  }

  if (!input.items || input.items.length === 0) {
    throw new Error("EMPTY_ORDER: Order must have at least one product");
  }

  for (const item of input.items) {
    if (!item.quantity || item.quantity <= 0) {
      throw new Error("INVALID_QUANTITY: Item quantity must be greater than zero");
    }
  }

  const maxAttempts = 3;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const depletedIngredientIds: string[] = [];
      const order = await prisma.$transaction(async (tx) => {
    // 1. Validate Brand, Platform, Settings, and Products within this tenant
    const [brand, platform, storeSettings] = await Promise.all([
      tx.brand.findUnique({ where: { id: input.brandId } }),
      tx.platform.findUnique({ where: { id: input.platformId } }),
      tx.storeSettings.findUnique({ where: { organizationId }, select: { taxRate: true } }),
    ]);

    assertTenantScope(brand?.organizationId, organizationId);
    assertTenantScope(platform?.organizationId, organizationId);

    const productIds = input.items.map((i) => i.productId);
    const uniqueProductIds = Array.from(new Set(productIds));
    const [products, recipeRows] = await Promise.all([
      tx.product.findMany({
        where: { id: { in: uniqueProductIds }, organizationId, isActive: true },
      }),
      tx.recipeItem.findMany({
        where: { organizationId, productId: { in: uniqueProductIds } },
        include: {
          ingredient: {
            select: { id: true, averageCost: true },
          },
        },
      }),
    ]);

    if (products.length !== uniqueProductIds.length) {
      throw new Error("INVALID_PRODUCTS: Some selected products are inactive or not found");
    }

    const productMap = new Map(products.map((p) => [p.id, p]));
    const recipeMap = new Map<string, OrderBomLine[]>();
    for (const ri of recipeRows) {
      const list = recipeMap.get(ri.productId) ?? [];
      list.push({
        ingredientId: ri.ingredientId,
        quantity: ri.quantity,
        averageCost: ri.ingredient.averageCost,
      });
      recipeMap.set(ri.productId, list);
    }

    const cogsResult = calculateOrderCogsAndDeductions(
      input.items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
      recipeMap
    );

    // 2. Fetch driver and zone for delivery fee calculations (tenant-scoped)
    let driverType: DriverType | null = null;
    if (input.driverId) {
      const driver = await tx.deliveryDriver.findUnique({ where: { id: input.driverId } });
      assertTenantScope(driver?.organizationId, organizationId);
      driverType = driver?.type ?? null;
    }

    let deliveryFee = 0;
    if (input.zoneId) {
      const zone = await tx.deliveryZone.findUnique({ where: { id: input.zoneId } });
      assertTenantScope(zone?.organizationId, organizationId);
      deliveryFee = zone ? Number(zone.fee) : 0;
    }

    // 3. Calculate order lines, tax, COGS, and platform commission
    const preparedItems = input.items.map((item) => {
      const product = productMap.get(item.productId)!;
      const unitPrice = Number(product.price);
      const unitCost = cogsResult.itemCosts.get(product.id)?.unitCost ?? 0;
      return {
        productId: product.id,
        quantity: item.quantity,
        unitPrice: new Prisma.Decimal(unitPrice),
        totalPrice: new Prisma.Decimal(unitPrice * item.quantity),
        unitCost: new Prisma.Decimal(unitCost),
        totalCost: new Prisma.Decimal(Math.round(unitCost * item.quantity * 100) / 100),
        priceNum: unitPrice,
      };
    });

    const requestedDiscount = Math.max(0, input.discount ?? 0);
    const taxRate = Number(storeSettings?.taxRate ?? 0);
    const commissionRate = Number(platform?.commissionRate ?? 0);

    const { subtotal, taxAmount, netDeliveryFee, total } = calculateOrderTotals({
      items: preparedItems.map((i) => ({ price: i.priceNum, quantity: i.quantity })),
      discount: requestedDiscount,
      deliveryFee,
      driverType,
      taxRate,
    });

    const platformCommission = calculatePlatformCommission({
      subtotal,
      discount: requestedDiscount,
      commissionRate,
    });

    // 4. Handle Customer (tenant-scoped)
    const customer = await findOrCreateCustomer(tx, organizationId, input.customer);
    await tx.customer.update({
      where: { id: customer.id },
      data: { totalOrders: { increment: 1 }, lastOrderAt: new Date() },
    });

    // 5. Discount Approval State
    let discountStatus: DiscountStatus = DiscountStatus.NONE;
    let discountApprovedBy: string | null = null;
    let discountRequestedBy: string | null = null;

    if (requestedDiscount > 0) {
      if (!input.discountReason || !input.discountReason.trim()) {
        throw new Error("DISCOUNT_REASON_REQUIRED: A discount requires a reason");
      }
      if (actorUser.role === Role.OWNER || actorUser.role === Role.MANAGER) {
        discountStatus = DiscountStatus.APPROVED;
        discountApprovedBy = actorUser.id;
      } else {
        discountStatus = DiscountStatus.PENDING;
        discountRequestedBy = actorUser.id;
      }
    }

    // 6. Create Order record
    const orderNumber = await generateOrderNumber(tx, organizationId);
    const order = await tx.order.create({
      data: {
        organizationId,
        orderNumber,
        externalId: input.externalId?.trim() || null,
        platformId: input.platformId,
        brandId: input.brandId,
        customerId: customer.id,
        zoneId: input.zoneId || null,
        driverId: input.driverId || null,
        cashierId: actorUser.id,
        status: OrderStatus.NEW,
        subtotal: new Prisma.Decimal(subtotal),
        discount: new Prisma.Decimal(requestedDiscount),
        deliveryFee: new Prisma.Decimal(netDeliveryFee),
        taxAmount: new Prisma.Decimal(taxAmount),
        platformCommission: new Prisma.Decimal(platformCommission),
        totalCogs: new Prisma.Decimal(cogsResult.orderTotalCogs),
        discountStatus,
        discountReason: requestedDiscount > 0 ? input.discountReason?.trim() || null : null,
        discountRequestedBy,
        discountApprovedBy,
        paymentMethod: input.paymentMethod,
        notes: input.notes?.trim() || null,
        items: {
          create: preparedItems.map((pi) => ({
            productId: pi.productId,
            quantity: pi.quantity,
            unitPrice: pi.unitPrice,
            totalPrice: pi.totalPrice,
            unitCost: pi.unitCost,
            totalCost: pi.totalCost,
          })),
        },
      },
      include: {
        items: { include: { product: true } },
        customer: true,
        brand: true,
        platform: true,
        zone: true,
        driver: true,
      },
    });

    // 6b. Deduct inventory stock atomically from BOM recipes
    for (const [ingredientId, deduction] of cogsResult.ingredientDeductions.entries()) {
      const updatedIng = await tx.ingredient.update({
        where: { id: ingredientId },
        data: {
          currentStock: {
            decrement: new Prisma.Decimal(deduction.quantity),
          },
        },
        select: {
          currentStock: true,
          averageCost: true,
        },
      });
      const balanceAfter = Number(updatedIng.currentStock);
      if (balanceAfter <= 0) {
        depletedIngredientIds.push(ingredientId);
      }

      await tx.stockMovement.create({
        data: {
          organizationId,
          ingredientId,
          type: "SALE_DEDUCTION",
          quantityDelta: new Prisma.Decimal(-deduction.quantity),
          balanceAfter: new Prisma.Decimal(balanceAfter),
          unitCost: updatedIng.averageCost,
          totalCost: new Prisma.Decimal(deduction.estimatedCost),
          orderId: order.id,
          notes: `Order ${order.orderNumber}`,
          createdBy: actorUser.id,
        },
      });
    }

    // 7. Atomic Audit Log
    await audit(tx, {
      organizationId,
      userId: actorUser.id,
      action: "CREATE",
      entityType: "Order",
      entityId: order.id,
      newValue: {
        orderNumber: order.orderNumber,
        total,
        taxAmount,
        platformCommission,
        totalCogs: cogsResult.orderTotalCogs,
        status: order.status,
        discountStatus,
      },
    });

    return order;
  }, { timeout: 25000, maxWait: 15000 });

      if (depletedIngredientIds.length > 0) {
        try {
          const { evaluateAndTriggerAuto86 } = await import("./inventory");
          await evaluateAndTriggerAuto86(
            actorUser.id,
            organizationId,
            Array.from(new Set(depletedIngredientIds))
          );
        } catch (err) {
          console.error("[orders:create:auto86]", err);
        }
      }

      return order;
    } catch (err: unknown) {
      const errorObj = err as {
        code?: string;
        message?: string;
        meta?: { target?: string[] | string };
      };
      const targetStr = Array.isArray(errorObj?.meta?.target)
        ? errorObj.meta.target.join(",")
        : String(errorObj?.meta?.target ?? "");
      const isExternalIdCollision =
        targetStr.includes("externalId") ||
        Boolean(errorObj?.message?.includes("externalId"));
      const isOrderNumberCollision =
        !isExternalIdCollision &&
        (errorObj?.code === "P2002" ||
          Boolean(errorObj?.message?.includes("orderNumber_key")));

      if (attempt < maxAttempts && isOrderNumberCollision) {
        await new Promise((resolve) => setTimeout(resolve, Math.random() * 50 + 20));
        continue;
      }
      throw err;
    }
  }
  throw new Error("ORDER_CREATION_FAILED: Max retry attempts exceeded");
}

/**
 * Transitions an order status according to the State Machine, updating timestamp
 * and cancel reason if applicable, accompanied by an atomic audit log entry.
 */
export async function transitionOrderStatus(
  userId: string,
  organizationId: string,
  orderId: string,
  toStatus: OrderStatus,
  cancelReason?: CancelReason | null
) {
  const { updated, previousStatus } = await prisma.$transaction(async (tx) => {
    const current = await tx.order.findUnique({ where: { id: orderId } });
    if (!current) throw new Error("NOT_FOUND: Order not found");
    assertTenantScope(current.organizationId, organizationId);

    assertTransition(current.status as OrderStatus, toStatus, cancelReason);

    const timestampField = getStatusTimestampField(toStatus);
    const dataToUpdate: Prisma.OrderUpdateInput = {
      status: toStatus,
      ...(cancelReason ? { cancelReason } : {}),
      ...(timestampField ? { [timestampField]: new Date() } : {}),
    };

    const next = await tx.order.update({
      where: { id: orderId },
      data: dataToUpdate,
      include: {
        items: { include: { product: true } },
        customer: true,
        brand: true,
        platform: true,
      },
    });

    await audit(tx, {
      organizationId,
      userId,
      action: toStatus === OrderStatus.CANCELLED ? "CANCEL" : "STATUS_CHANGE",
      entityType: "Order",
      entityId: orderId,
      oldValue: { status: current.status },
      newValue: { status: toStatus, ...(cancelReason ? { cancelReason } : {}) },
    });

    return { updated: next, previousStatus: current.status as OrderStatus };
  });

  try {
    const { dispatchOrderStatusWebhook } = await import("./webhooks");
    await dispatchOrderStatusWebhook({
      organizationId,
      order: {
        id: updated.id,
        orderNumber: updated.orderNumber,
        externalId: updated.externalId,
        platformId: updated.platformId,
        previousStatus: previousStatus as unknown as import("@/types/enums").OrderStatus,
        status: updated.status as unknown as import("@/types/enums").OrderStatus,
        subtotal: updated.subtotal,
        discount: updated.discount,
        taxAmount: updated.taxAmount,
        deliveryFee: updated.deliveryFee,
        cancelReason: updated.cancelReason,
      },
    });
  } catch (err) {
    console.error("[orders:transition:webhook]", err);
  }

  return updated;
}

/**
 * Decides on a pending discount request (APPROVED or REJECTED) by OWNER or MANAGER.
 */
export async function decideDiscount(
  actorUser: { id: string; role: Role; organizationId: string },
  orderId: string,
  decision: "APPROVED" | "REJECTED"
) {
  if (actorUser.role !== Role.OWNER && actorUser.role !== Role.MANAGER) {
    throw new Error("FORBIDDEN: Only manager or owner can decide discounts");
  }

  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId } });
    if (!order) throw new Error("NOT_FOUND: Order not found");
    assertTenantScope(order.organizationId, actorUser.organizationId);
    if (order.discountStatus !== DiscountStatus.PENDING) {
      throw new Error("INVALID_STATE: Order discount is not in pending state");
    }

    const newStatus = decision === "APPROVED" ? DiscountStatus.APPROVED : DiscountStatus.REJECTED;

    const updated = await tx.order.update({
      where: { id: orderId },
      data: {
        discountStatus: newStatus,
        discountApprovedBy: actorUser.id,
      },
      include: {
        customer: true,
        brand: true,
        platform: true,
        items: true,
      },
    });

    await audit(tx, {
      organizationId: actorUser.organizationId,
      userId: actorUser.id,
      action: decision === "APPROVED" ? "DISCOUNT_APPROVE" : "DISCOUNT_REJECT",
      entityType: "Order",
      entityId: orderId,
      oldValue: { discountStatus: order.discountStatus },
      newValue: { discountStatus: newStatus },
    });

    return updated;
  });
}

/**
 * Requests or directly applies a discount on an active order.
 */
export async function requestDiscount(
  actorUser: { id: string; role: Role; organizationId: string },
  orderId: string,
  amount: number,
  reason: string
) {
  if (!reason || !reason.trim()) {
    throw new Error("DISCOUNT_REASON_REQUIRED: A discount requires a reason");
  }
  if (amount <= 0) {
    throw new Error("INVALID_DISCOUNT: Discount amount must be greater than 0");
  }

  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { platform: { select: { commissionRate: true } } },
    });
    if (!order) throw new Error("NOT_FOUND: Order not found");
    assertTenantScope(order.organizationId, actorUser.organizationId);
    if (order.status === OrderStatus.CANCELLED || order.status === OrderStatus.DELIVERED) {
      throw new Error("TERMINAL_STATUS: Cannot request discount on completed or cancelled order");
    }

    const isDirectApproval = actorUser.role === Role.OWNER || actorUser.role === Role.MANAGER;
    const discountStatus = isDirectApproval ? DiscountStatus.APPROVED : DiscountStatus.PENDING;
    const discountApprovedBy = isDirectApproval ? actorUser.id : null;
    const discountRequestedBy = isDirectApproval ? null : actorUser.id;

    const settings = await tx.storeSettings.findUnique({
      where: { organizationId: actorUser.organizationId },
      select: { taxRate: true },
    });
    const subtotalNum = Number(order.subtotal);
    const taxRate = Number(settings?.taxRate ?? 0);
    const commissionRate = Number(order.platform?.commissionRate ?? 0);
    const { taxAmount } = calculateOrderTotals({
      items: [{ price: subtotalNum, quantity: 1 }],
      discount: amount,
      taxRate,
    });
    const platformCommission = calculatePlatformCommission({
      subtotal: subtotalNum,
      discount: amount,
      commissionRate,
    });

    const updated = await tx.order.update({
      where: { id: orderId },
      data: {
        discount: new Prisma.Decimal(amount),
        taxAmount: new Prisma.Decimal(taxAmount),
        platformCommission: new Prisma.Decimal(platformCommission),
        discountReason: reason.trim(),
        discountStatus,
        discountRequestedBy,
        discountApprovedBy,
      },
      include: {
        customer: true,
        brand: true,
        platform: true,
        items: true,
      },
    });

    await audit(tx, {
      organizationId: actorUser.organizationId,
      userId: actorUser.id,
      action: isDirectApproval ? "DISCOUNT_APPROVE" : "DISCOUNT_REQUEST",
      entityType: "Order",
      entityId: orderId,
      oldValue: { discount: Number(order.discount), discountStatus: order.discountStatus },
      newValue: { discount: amount, discountStatus, discountReason: reason.trim() },
    });

    return updated;
  });
}

/**
 * Lists orders with flexible filtering and pagination.
 */
export async function listOrders(organizationId: string, filters: OrderListFilters = {}) {
  const where: Prisma.OrderWhereInput = { organizationId };
  if (filters.status) where.status = filters.status;
  if (filters.brandId) where.brandId = filters.brandId;
  if (filters.platformId) where.platformId = filters.platformId;

  if (filters.date) {
    const parts = filters.date.split("-").map(Number);
    if (parts.length === 3 && !parts.some(isNaN)) {
      const [year, month, day] = parts;
      const start = new Date(year, month - 1, day, 0, 0, 0, 0);
      const end = new Date(year, month - 1, day + 1, 0, 0, 0, 0);
      where.createdAt = { gte: start, lt: end };
    } else {
      const d = new Date(filters.date);
      const start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
      const end = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 0, 0, 0, 0);
      where.createdAt = { gte: start, lt: end };
    }
  }

  if (filters.search) {
    const term = filters.search.trim();
    if (term.length > 0) {
      where.OR = [
        { orderNumber: { contains: term, mode: "insensitive" } },
        { externalId: { contains: term, mode: "insensitive" } },
        { customer: { phone: { contains: term } } },
        { customer: { name: { contains: term, mode: "insensitive" } } },
      ];
    }
  }

  return prisma.order.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: filters.limit ?? 50,
    skip: filters.offset ?? 0,
    include: {
      brand: { select: { id: true, name: true, hexColor: true, badgeLabel: true } },
      platform: { select: { id: true, name: true, hexColor: true } },
      customer: { select: { id: true, name: true, phone: true, address: true } },
      driver: { select: { id: true, name: true, type: true } },
      zone: { select: { id: true, name: true, fee: true } },
      items: {
        include: { product: { select: { id: true, name: true } } },
      },
    },
  });
}

/**
 * Fetches complete order details including all relational metadata (tenant-scoped).
 */
export async function getOrderById(organizationId: string, orderId: string) {
  return prisma.order.findFirst({
    where: { id: orderId, organizationId },
    include: {
      brand: true,
      platform: true,
      customer: true,
      zone: true,
      driver: true,
      cashier: { select: { id: true, name: true, email: true, role: true } },
      requester: { select: { id: true, name: true, email: true } },
      approver: { select: { id: true, name: true, email: true } },
      items: { include: { product: true } },
    },
  });
}

export interface DashboardOverview {
  activeShift: {
    id: string;
    openedAt: Date;
    cashierName: string;
  } | null;
  shiftSummary: {
    totalOrders: number;
    activeOrders: number;
    deliveredOrders: number;
    cancelledOrders: number;
    totalRevenue: number;
    totalCash: number;
    totalVisa: number;
    totalOnline: number;
    totalExpenses: number;
    netCash: number;
  };
  statusCounts: Record<OrderStatus, number>;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    status: OrderStatus;
    totalPrice: number;
    paymentMethod: PaymentMethod;
    createdAt: Date;
    brand: { id: string; name: string };
    platform: { id: string; name: string };
    customer: { id: string; name: string; phone: string };
    driver?: { id: string; name: string } | null;
  }>;
  brandCounts: Array<{ id: string; name: string; count: number }>;
  platformCounts: Array<{ id: string; name: string; count: number }>;
  ownerInsights?: {
    todayRevenue: number;
    yesterdayRevenue: number;
    todayOrders: number;
    yesterdayOrders: number;
    todayCancelled: number;
    yesterdayCancelled: number;
    todayActiveOrders: number;
    activeUsersCount: number;
    activeDriversCount: number;
  };
}

/**
 * Fetches centralized live operational KPIs and overview metrics for the main dashboard.
 */
export async function getDashboardOverview(
  organizationId: string,
  userId: string,
  role: Role
): Promise<DashboardOverview> {
  // 1. Locate active open shift within organization
  let activeShift = await prisma.shift.findFirst({
    where:
      role === "CASHIER"
        ? { organizationId, cashierId: userId, closedAt: null }
        : { organizationId, closedAt: null },
    orderBy: { openedAt: "desc" },
    include: {
      cashier: { select: { id: true, name: true, role: true } },
    },
  });

  if (!activeShift && role === "CASHIER") {
    activeShift = await prisma.shift.findFirst({
      where: { organizationId, closedAt: null },
      orderBy: { openedAt: "desc" },
      include: {
        cashier: { select: { id: true, name: true, role: true } },
      },
    });
  }

  // 2. Define timeframe: shift window or start of today
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const timeFilter: Prisma.DateTimeFilter = activeShift
    ? { gte: activeShift.openedAt }
    : { gte: todayStart };

  // 3. Parallel fetch of required datasets (strictly tenant-scoped)
  const [
    ordersInPeriod,
    expensesInPeriod,
    recentOrdersRaw,
    brands,
    platforms,
  ] = await Promise.all([
    prisma.order.findMany({
      where: { organizationId, createdAt: timeFilter },
      select: {
        id: true,
        status: true,
        paymentMethod: true,
        subtotal: true,
        discount: true,
        discountStatus: true,
        taxAmount: true,
        deliveryFee: true,
        brandId: true,
        platformId: true,
      },
    }),
    prisma.expense.findMany({
      where: {
        organizationId,
        OR: [
          { createdAt: timeFilter },
          { date: timeFilter },
        ],
      },
      select: {
        value: true,
        quantity: true,
      },
    }),
    prisma.order.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
      take: 10,
      include: {
        brand: { select: { id: true, name: true } },
        platform: { select: { id: true, name: true } },
        customer: { select: { id: true, name: true, phone: true } },
        driver: { select: { id: true, name: true, type: true } },
      },
    }),
    prisma.brand.findMany({
      where: { organizationId, isActive: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.platform.findMany({
      where: { organizationId, isActive: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  let totalCash = 0;
  let totalVisa = 0;
  let totalOnline = 0;
  let totalRevenue = 0;

  const statusCounts: Record<OrderStatus, number> = {
    NEW: 0,
    CONFIRMED: 0,
    PREPARING: 0,
    READY: 0,
    OUT_FOR_DELIVERY: 0,
    DELIVERED: 0,
    CANCELLED: 0,
  };

  const brandCountMap = new Map<string, number>();
  const platformCountMap = new Map<string, number>();

  for (const o of ordersInPeriod) {
    statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
    brandCountMap.set(o.brandId, (brandCountMap.get(o.brandId) || 0) + 1);
    platformCountMap.set(o.platformId, (platformCountMap.get(o.platformId) || 0) + 1);

    if (o.status !== "CANCELLED") {
      const subtotal = Number(o.subtotal);
      const discount = o.discountStatus === "REJECTED" ? 0 : Number(o.discount);
      const taxAmount = Number(o.taxAmount ?? 0);
      const fee = Number(o.deliveryFee);
      const total = Math.max(0, subtotal - discount + taxAmount + fee);

      totalRevenue += total;
      if (o.paymentMethod === "CASH") totalCash += total;
      else if (o.paymentMethod === "VISA") totalVisa += total;
      else if (o.paymentMethod === "ONLINE") totalOnline += total;
    }
  }

  let totalExpenses = 0;
  for (const exp of expensesInPeriod) {
    totalExpenses += Number(exp.value) * (exp.quantity || 1);
  }

  const netCash = totalCash - totalExpenses;

  const activeOrdersCount =
    statusCounts.NEW +
    statusCounts.CONFIRMED +
    statusCounts.PREPARING +
    statusCounts.READY +
    statusCounts.OUT_FOR_DELIVERY;

  const recentOrders = recentOrdersRaw.map((o) => {
    const subtotal = Number(o.subtotal);
    const discount = o.discountStatus === "REJECTED" ? 0 : Number(o.discount);
    const taxAmount = Number(o.taxAmount ?? 0);
    const fee = Number(o.deliveryFee);
    const total = Math.max(0, subtotal - discount + taxAmount + fee);

    return {
      id: o.id,
      orderNumber: o.orderNumber,
      status: o.status,
      paymentMethod: o.paymentMethod,
      totalPrice: total,
      createdAt: o.createdAt,
      brand: o.brand,
      platform: o.platform,
      customer: o.customer,
      driver: o.driver,
    };
  });

  let ownerInsights: DashboardOverview["ownerInsights"] = undefined;

  if (role === "OWNER") {
    const yesterdayStart = new Date(todayStart);
    yesterdayStart.setDate(yesterdayStart.getDate() - 1);
    const yesterdayEnd = new Date(todayStart);

    const [yesterdayOrders, activeUsersCount, activeDriversCount] = await Promise.all([
      prisma.order.findMany({
        where: { organizationId, createdAt: { gte: yesterdayStart, lt: yesterdayEnd } },
        select: {
          status: true,
          subtotal: true,
          discount: true,
          discountStatus: true,
          taxAmount: true,
          deliveryFee: true,
        },
      }),
      prisma.user.count({ where: { organizationId, isActive: true } }),
      prisma.deliveryDriver.count({ where: { organizationId, isActive: true } }),
    ]);

    let yesterdayRevenue = 0;
    let yesterdayCancelled = 0;

    for (const o of yesterdayOrders) {
      if (o.status === "CANCELLED") {
        yesterdayCancelled++;
      } else {
        const subtotal = Number(o.subtotal);
        const discount = o.discountStatus === "REJECTED" ? 0 : Number(o.discount);
        const taxAmount = Number(o.taxAmount ?? 0);
        const fee = Number(o.deliveryFee);
        yesterdayRevenue += Math.max(0, subtotal - discount + taxAmount + fee);
      }
    }

    ownerInsights = {
      todayRevenue: totalRevenue,
      yesterdayRevenue,
      todayOrders: ordersInPeriod.length,
      yesterdayOrders: yesterdayOrders.length,
      todayCancelled: statusCounts.CANCELLED,
      yesterdayCancelled,
      todayActiveOrders: activeOrdersCount,
      activeUsersCount,
      activeDriversCount,
    };
  }

  return {
    activeShift: activeShift
      ? {
          id: activeShift.id,
          openedAt: activeShift.openedAt,
          cashierName: activeShift.cashier.name,
        }
      : null,
    shiftSummary: {
      totalOrders: ordersInPeriod.length,
      activeOrders: activeOrdersCount,
      deliveredOrders: statusCounts.DELIVERED,
      cancelledOrders: statusCounts.CANCELLED,
      totalRevenue,
      totalCash,
      totalVisa,
      totalOnline,
      totalExpenses,
      netCash,
    },
    statusCounts,
    recentOrders,
    brandCounts: brands.map((b) => ({
      id: b.id,
      name: b.name,
      count: brandCountMap.get(b.id) || 0,
    })),
    platformCounts: platforms.map((p) => ({
      id: p.id,
      name: p.name,
      count: platformCountMap.get(p.id) || 0,
    })),
    ownerInsights,
  };
}

export interface KitchenOrderItem {
  id: string;
  quantity: number;
  productName: string;
  productDescription?: string | null;
}

export interface KitchenOrder {
  id: string;
  orderNumber: string;
  externalId?: string | null;
  status: OrderStatus;
  createdAt: Date;
  confirmedAt?: Date | null;
  preparingAt?: Date | null;
  readyAt?: Date | null;
  notes?: string | null;
  brand: {
    id: string;
    name: string;
  };
  platform: {
    id: string;
    name: string;
  };
  customerName: string;
  items: KitchenOrderItem[];
}

/**
 * Lists active kitchen orders with strict zero-financial and zero-contact data sanitization (tenant-scoped).
 */
export async function listKitchenOrders(
  organizationId: string,
  options: {
    brandId?: string;
    includeReady?: boolean;
  } = {}
): Promise<KitchenOrder[]> {
  const where: Prisma.OrderWhereInput = { organizationId };

  if (options.brandId) {
    where.brandId = options.brandId;
  }

  if (options.includeReady) {
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
    where.OR = [
      { status: { in: [OrderStatus.CONFIRMED, OrderStatus.PREPARING] } },
      {
        status: OrderStatus.READY,
        readyAt: { gte: twoHoursAgo },
      },
    ];
  } else {
    where.status = { in: [OrderStatus.CONFIRMED, OrderStatus.PREPARING] };
  }

  const orders = await prisma.order.findMany({
    where,
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      orderNumber: true,
      externalId: true,
      status: true,
      createdAt: true,
      confirmedAt: true,
      preparingAt: true,
      readyAt: true,
      notes: true,
      brand: {
        select: { id: true, name: true },
      },
      platform: {
        select: { id: true, name: true },
      },
      customer: {
        select: { name: true },
      },
      items: {
        select: {
          id: true,
          quantity: true,
          product: {
            select: {
              name: true,
              description: true,
            },
          },
        },
      },
    },
  });

  return orders.map((o) => ({
    id: o.id,
    orderNumber: o.orderNumber,
    externalId: o.externalId,
    status: o.status,
    createdAt: o.createdAt,
    confirmedAt: o.confirmedAt,
    preparingAt: o.preparingAt,
    readyAt: o.readyAt,
    notes: o.notes,
    brand: o.brand,
    platform: o.platform,
    customerName: o.customer.name,
    items: o.items.map((i) => ({
      id: i.id,
      quantity: i.quantity,
      productName: i.product.name,
      productDescription: i.product.description,
    })),
  }));
}
