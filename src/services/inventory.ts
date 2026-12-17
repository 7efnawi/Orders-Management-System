import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import { assertTenantScope } from "@/lib/auth";
import {
  calculateProductMargin,
  calculateRecipeUnitCost,
  calculateWeightedAverageCost,
  convertPurchaseToConsumption,
  isLowStock,
  isOutOfStock,
} from "@/lib/inventory";
import { StockMovementType } from "@/types/enums";

export interface IngredientView {
  id: string;
  name: string;
  consumptionUnit: string;
  purchaseUnit: string;
  conversionFactor: number;
  currentStock: number;
  reorderLevel: number;
  averageCost: number;
  stockValue: number;
  status: "OK" | "LOW" | "OUT";
  isActive: boolean;
  updatedAt: string;
}

export interface ProductRecipeSummaryView {
  productId: string;
  productName: string;
  brandName: string;
  categoryName: string;
  sellingPrice: number;
  isActive: boolean;
  recipeCost: number;
  unitProfit: number;
  marginPercent: number;
  items: Array<{
    id: string;
    ingredientId: string;
    ingredientName: string;
    consumptionUnit: string;
    quantity: number;
    averageCost: number;
    lineCost: number;
  }>;
}

export interface PurchaseInvoiceView {
  id: string;
  invoiceNumber: string | null;
  supplierName: string;
  totalCost: number;
  notes: string | null;
  purchasedAt: string;
  createdByName: string;
  items: Array<{
    id: string;
    ingredientId: string;
    ingredientName: string;
    purchaseUnit: string;
    consumptionUnit: string;
    purchaseQuantity: number;
    consumptionQty: number;
    unitCost: number;
    totalCost: number;
  }>;
}

export interface StockMovementView {
  id: string;
  ingredientId: string;
  ingredientName: string;
  consumptionUnit: string;
  type: StockMovementType;
  quantityDelta: number;
  balanceAfter: number;
  unitCost: number;
  totalCost: number;
  orderNumber: string | null;
  notes: string | null;
  createdByName: string;
  createdAt: string;
}

function serializeIngredient(row: {
  id: string;
  name: string;
  consumptionUnit: string;
  purchaseUnit: string;
  conversionFactor: Prisma.Decimal | number;
  currentStock: Prisma.Decimal | number;
  reorderLevel: Prisma.Decimal | number;
  averageCost: Prisma.Decimal | number;
  isActive: boolean;
  updatedAt: Date;
}): IngredientView {
  const currentStock = Number(row.currentStock);
  const reorderLevel = Number(row.reorderLevel);
  const averageCost = Number(row.averageCost);
  const stockValue = Math.round(Math.max(0, currentStock) * averageCost * 100) / 100;
  const status: "OK" | "LOW" | "OUT" = isOutOfStock(currentStock)
    ? "OUT"
    : isLowStock(currentStock, reorderLevel)
      ? "LOW"
      : "OK";

  return {
    id: row.id,
    name: row.name,
    consumptionUnit: row.consumptionUnit,
    purchaseUnit: row.purchaseUnit,
    conversionFactor: Number(row.conversionFactor),
    currentStock,
    reorderLevel,
    averageCost,
    stockValue,
    status,
    isActive: row.isActive,
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** Lists all ingredients for a tenant with valuation & low-stock KPI stats. */
export async function listIngredients(
  organizationId: string,
  filters: { search?: string; includeInactive?: boolean } = {}
): Promise<{
  ingredients: IngredientView[];
  stats: {
    totalIngredients: number;
    totalValuation: number;
    lowStockCount: number;
    outOfStockCount: number;
  };
}> {
  const allRows = await prisma.ingredient.findMany({
    where: {
      organizationId,
      ...(filters.includeInactive ? {} : { isActive: true }),
    },
    orderBy: [{ name: "asc" }],
  });

  const allViews = allRows.map(serializeIngredient);
  const activeOnly = allViews.filter((i) => i.isActive);

  const stats = {
    totalIngredients: activeOnly.length,
    totalValuation:
      Math.round(activeOnly.reduce((s, r) => s + r.stockValue, 0) * 100) / 100,
    lowStockCount: activeOnly.filter((r) => r.status === "LOW").length,
    outOfStockCount: activeOnly.filter((r) => r.status === "OUT").length,
  };

  const q = filters.search?.trim().toLowerCase();
  const filtered = q
    ? allViews.filter(
        (i) =>
          i.name.toLowerCase().includes(q) ||
          i.consumptionUnit.toLowerCase().includes(q) ||
          i.purchaseUnit.toLowerCase().includes(q)
      )
    : allViews;

  return { ingredients: filtered, stats };
}

/** Creates a raw ingredient with UOM conversion and reorder settings. */
export async function createIngredient(
  userId: string,
  organizationId: string,
  input: {
    name: string;
    consumptionUnit: string;
    purchaseUnit: string;
    conversionFactor: number;
    currentStock?: number;
    reorderLevel?: number;
    averageCost?: number;
  }
): Promise<IngredientView> {
  const name = input.name?.trim();
  if (!name) throw new Error("INVALID_NAME: Ingredient name is required");
  if (!input.conversionFactor || input.conversionFactor <= 0) {
    throw new Error("INVALID_CONVERSION: conversionFactor must be positive");
  }

  const dup = await prisma.ingredient.findFirst({
    where: { organizationId, name: { equals: name, mode: "insensitive" } },
  });
  if (dup) throw new Error("DUPLICATE_INGREDIENT: Ingredient already exists");

  const created = await prisma.$transaction(async (tx) => {
    const row = await tx.ingredient.create({
      data: {
        organizationId,
        name,
        consumptionUnit: input.consumptionUnit.trim() || "g",
        purchaseUnit: input.purchaseUnit.trim() || "kg",
        conversionFactor: new Prisma.Decimal(input.conversionFactor),
        currentStock: new Prisma.Decimal(input.currentStock ?? 0),
        reorderLevel: new Prisma.Decimal(Math.max(0, input.reorderLevel ?? 0)),
        averageCost: new Prisma.Decimal(Math.max(0, input.averageCost ?? 0)),
        isActive: true,
      },
    });

    if ((input.currentStock ?? 0) !== 0) {
      const qty = Number(input.currentStock ?? 0);
      const unitCost = Math.max(0, Number(input.averageCost ?? 0));
      await tx.stockMovement.create({
        data: {
          organizationId,
          ingredientId: row.id,
          type: StockMovementType.STOCKTAKE_ADJUSTMENT,
          quantityDelta: new Prisma.Decimal(qty),
          balanceAfter: new Prisma.Decimal(qty),
          unitCost: new Prisma.Decimal(unitCost),
          totalCost: new Prisma.Decimal(Math.round(Math.abs(qty) * unitCost * 100) / 100),
          notes: "Initial opening stock",
          createdBy: userId,
        },
      });
    }

    await audit(tx, {
      organizationId,
      userId,
      action: "CREATE",
      entityType: "Ingredient",
      entityId: row.id,
      newValue: {
        name: row.name,
        consumptionUnit: row.consumptionUnit,
        purchaseUnit: row.purchaseUnit,
        conversionFactor: Number(row.conversionFactor),
      },
    });

    return row;
  });

  return serializeIngredient(created);
}

/** Updates ingredient metadata, reorder thresholds, or active status. */
export async function updateIngredient(
  userId: string,
  organizationId: string,
  id: string,
  data: {
    name?: string;
    consumptionUnit?: string;
    purchaseUnit?: string;
    conversionFactor?: number;
    reorderLevel?: number;
    isActive?: boolean;
  }
): Promise<IngredientView> {
  const before = await prisma.ingredient.findUnique({ where: { id } });
  assertTenantScope(before?.organizationId, organizationId);
  if (!before) throw new Error("NOT_FOUND: Ingredient not found");

  if (data.conversionFactor !== undefined && data.conversionFactor <= 0) {
    throw new Error("INVALID_CONVERSION: conversionFactor must be positive");
  }

  const patch: Prisma.IngredientUpdateInput = {};
  if (data.name !== undefined) {
    const trimmed = data.name.trim();
    if (!trimmed) throw new Error("INVALID_NAME: Ingredient name cannot be empty");
    patch.name = trimmed;
  }
  if (data.consumptionUnit !== undefined) {
    patch.consumptionUnit = data.consumptionUnit.trim() || "g";
  }
  if (data.purchaseUnit !== undefined) {
    patch.purchaseUnit = data.purchaseUnit.trim() || "kg";
  }
  if (data.conversionFactor !== undefined) {
    patch.conversionFactor = new Prisma.Decimal(data.conversionFactor);
  }
  if (data.reorderLevel !== undefined) {
    patch.reorderLevel = new Prisma.Decimal(Math.max(0, data.reorderLevel));
  }
  if (data.isActive !== undefined) {
    patch.isActive = data.isActive;
  }

  const updated = await prisma.$transaction(async (tx) => {
    const after = await tx.ingredient.update({ where: { id }, data: patch });
    await audit(tx, {
      organizationId,
      userId,
      action: "UPDATE",
      entityType: "Ingredient",
      entityId: id,
      oldValue: { name: before.name, reorderLevel: Number(before.reorderLevel), isActive: before.isActive },
      newValue: { name: after.name, reorderLevel: Number(after.reorderLevel), isActive: after.isActive },
    });
    return after;
  });

  return serializeIngredient(updated);
}

/** Lists all products paired with their BOM recipes, unit COGS, and profit margin. */
export async function listProductRecipesSummary(
  organizationId: string
): Promise<ProductRecipeSummaryView[]> {
  const products = await prisma.product.findMany({
    where: { organizationId },
    orderBy: [{ name: "asc" }],
    include: {
      category: {
        select: {
          name: true,
          brand: { select: { name: true } },
        },
      },
      recipeItems: {
        include: {
          ingredient: {
            select: {
              id: true,
              name: true,
              consumptionUnit: true,
              averageCost: true,
            },
          },
        },
      },
    },
  });

  return products.map((p) => {
    const sellingPrice = Number(p.price);
    const items = p.recipeItems.map((ri) => {
      const qty = Number(ri.quantity);
      const avgCost = Number(ri.ingredient.averageCost);
      return {
        id: ri.id,
        ingredientId: ri.ingredientId,
        ingredientName: ri.ingredient.name,
        consumptionUnit: ri.ingredient.consumptionUnit,
        quantity: qty,
        averageCost: avgCost,
        lineCost: Math.round(qty * avgCost * 100) / 100,
      };
    });
    const recipeCost = calculateRecipeUnitCost(
      items.map((i) => ({ quantity: i.quantity, averageCost: i.averageCost }))
    );
    const { unitProfit, marginPercent } = calculateProductMargin(sellingPrice, recipeCost);

    return {
      productId: p.id,
      productName: p.name,
      brandName: p.category.brand.name,
      categoryName: p.category.name,
      sellingPrice,
      isActive: p.isActive,
      recipeCost,
      unitProfit,
      marginPercent,
      items,
    };
  });
}

/** Replaces the BOM recipe for a single product atomically within a transaction. */
export async function setProductRecipe(
  userId: string,
  organizationId: string,
  productId: string,
  items: Array<{ ingredientId: string; quantity: number }>
): Promise<ProductRecipeSummaryView> {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  assertTenantScope(product?.organizationId, organizationId);
  if (!product) throw new Error("NOT_FOUND: Product not found");

  for (const line of items) {
    if (!line.quantity || line.quantity <= 0) {
      throw new Error("INVALID_QUANTITY: Recipe ingredient quantity must be positive");
    }
  }

  const ingredientIds = Array.from(new Set(items.map((i) => i.ingredientId)));
  if (ingredientIds.length > 0) {
    const found = await prisma.ingredient.findMany({
      where: { id: { in: ingredientIds }, organizationId },
      select: { id: true },
    });
    if (found.length !== ingredientIds.length) {
      throw new Error("FORBIDDEN: Invalid ingredient selection for organization");
    }
  }

  // Deduplicate ingredient lines if repeated
  const merged = new Map<string, number>();
  for (const line of items) {
    merged.set(line.ingredientId, (merged.get(line.ingredientId) ?? 0) + line.quantity);
  }

  await prisma.$transaction(async (tx) => {
    await tx.recipeItem.deleteMany({
      where: { organizationId, productId },
    });

    if (merged.size > 0) {
      await tx.recipeItem.createMany({
        data: Array.from(merged.entries()).map(([ingredientId, quantity]) => ({
          organizationId,
          productId,
          ingredientId,
          quantity: new Prisma.Decimal(quantity),
        })),
      });
    }

    await audit(tx, {
      organizationId,
      userId,
      action: "UPDATE",
      entityType: "RecipeBOM",
      entityId: productId,
      newValue: {
        ingredientsCount: merged.size,
        lines: Array.from(merged.entries()).map(([ingredientId, quantity]) => ({
          ingredientId,
          quantity,
        })),
      },
    });
  });

  const all = await listProductRecipesSummary(organizationId);
  const updated = all.find((p) => p.productId === productId);
  if (!updated) throw new Error("NOT_FOUND: Product recipe not found");
  return updated;
}

/** Lists recent supplier purchase invoices for the organization. */
export async function listPurchaseInvoices(
  organizationId: string,
  limit = 25
): Promise<PurchaseInvoiceView[]> {
  const rows = await prisma.purchaseInvoice.findMany({
    where: { organizationId },
    orderBy: { purchasedAt: "desc" },
    take: limit,
    include: {
      user: { select: { name: true } },
      items: {
        include: {
          ingredient: {
            select: { name: true, purchaseUnit: true, consumptionUnit: true },
          },
        },
      },
    },
  });

  return rows.map((inv) => ({
    id: inv.id,
    invoiceNumber: inv.invoiceNumber,
    supplierName: inv.supplierName,
    totalCost: Number(inv.totalCost),
    notes: inv.notes,
    purchasedAt: inv.purchasedAt.toISOString(),
    createdByName: inv.user.name,
    items: inv.items.map((it) => ({
      id: it.id,
      ingredientId: it.ingredientId,
      ingredientName: it.ingredient.name,
      purchaseUnit: it.ingredient.purchaseUnit,
      consumptionUnit: it.ingredient.consumptionUnit,
      purchaseQuantity: Number(it.purchaseQuantity),
      consumptionQty: Number(it.consumptionQty),
      unitCost: Number(it.unitCost),
      totalCost: Number(it.totalCost),
    })),
  }));
}

/**
 * Records a supplier purchase invoice atomically, updating each ingredient's stock balance
 * and recalculating moving weighted-average cost in consumption units.
 */
export async function recordPurchaseInvoice(
  userId: string,
  organizationId: string,
  input: {
    supplierName: string;
    invoiceNumber?: string | null;
    notes?: string | null;
    purchasedAt?: string | null;
    items: Array<{
      ingredientId: string;
      purchaseQuantity: number;
      totalCost: number;
    }>;
  }
): Promise<PurchaseInvoiceView> {
  const supplierName = input.supplierName?.trim();
  if (!supplierName) throw new Error("INVALID_SUPPLIER: Supplier name is required");
  if (!input.items || input.items.length === 0) {
    throw new Error("INVALID_ITEMS: At least one purchase item is required");
  }

  for (const item of input.items) {
    if (!item.purchaseQuantity || item.purchaseQuantity <= 0 || item.totalCost < 0) {
      throw new Error("INVALID_ITEM: Purchase quantity must be positive and cost non-negative");
    }
  }

  const created = await prisma.$transaction(async (tx) => {
    const uniqueIds = Array.from(new Set(input.items.map((i) => i.ingredientId)));
    const ingredients = await tx.ingredient.findMany({
      where: { id: { in: uniqueIds }, organizationId },
    });
    if (ingredients.length !== uniqueIds.length) {
      throw new Error("FORBIDDEN: Invalid ingredient in purchase invoice");
    }

    const ingMap = new Map(ingredients.map((i) => [i.id, i]));
    let invoiceTotalCost = 0;

    const preparedLines: Array<{
      ingredientId: string;
      purchaseQuantity: number;
      consumptionQty: number;
      unitCost: number;
      totalCost: number;
    }> = [];

    for (const item of input.items) {
      const ing = ingMap.get(item.ingredientId)!;
      const consumptionQty = convertPurchaseToConsumption(
        item.purchaseQuantity,
        Number(ing.conversionFactor)
      );
      const unitPurchaseCost = Math.round((item.totalCost / item.purchaseQuantity) * 10000) / 10000;
      const lineTotal = Math.round(item.totalCost * 100) / 100;
      invoiceTotalCost += lineTotal;

      preparedLines.push({
        ingredientId: ing.id,
        purchaseQuantity: item.purchaseQuantity,
        consumptionQty,
        unitCost: unitPurchaseCost,
        totalCost: lineTotal,
      });
    }

    const invoice = await tx.purchaseInvoice.create({
      data: {
        organizationId,
        invoiceNumber: input.invoiceNumber?.trim() || null,
        supplierName,
        totalCost: new Prisma.Decimal(Math.round(invoiceTotalCost * 100) / 100),
        notes: input.notes?.trim() || null,
        purchasedAt: input.purchasedAt ? new Date(input.purchasedAt) : new Date(),
        createdBy: userId,
        items: {
          create: preparedLines.map((pl) => ({
            ingredientId: pl.ingredientId,
            purchaseQuantity: new Prisma.Decimal(pl.purchaseQuantity),
            consumptionQty: new Prisma.Decimal(pl.consumptionQty),
            unitCost: new Prisma.Decimal(pl.unitCost),
            totalCost: new Prisma.Decimal(pl.totalCost),
          })),
        },
      },
    });

    for (const pl of preparedLines) {
      const fresh = await tx.ingredient.findUniqueOrThrow({
        where: { id: pl.ingredientId },
      });
      const currentStock = Number(fresh.currentStock);
      const currentAvgCost = Number(fresh.averageCost);
      const nextAvgCost = calculateWeightedAverageCost({
        currentStock,
        currentAvgCost,
        addedConsumptionQty: pl.consumptionQty,
        totalPurchaseCost: pl.totalCost,
      });
      const nextStock = Math.round((currentStock + pl.consumptionQty) * 10000) / 10000;

      await tx.ingredient.update({
        where: { id: pl.ingredientId },
        data: {
          currentStock: new Prisma.Decimal(nextStock),
          averageCost: new Prisma.Decimal(nextAvgCost),
        },
      });

      const intakeUnitCost =
        pl.consumptionQty > 0
          ? Math.round((pl.totalCost / pl.consumptionQty) * 1000000) / 1000000
          : 0;

      await tx.stockMovement.create({
        data: {
          organizationId,
          ingredientId: pl.ingredientId,
          type: StockMovementType.PURCHASE,
          quantityDelta: new Prisma.Decimal(pl.consumptionQty),
          balanceAfter: new Prisma.Decimal(nextStock),
          unitCost: new Prisma.Decimal(intakeUnitCost),
          totalCost: new Prisma.Decimal(pl.totalCost),
          purchaseInvoiceId: invoice.id,
          notes: `Invoice ${invoice.invoiceNumber || invoice.id.slice(0, 8)} — ${supplierName}`,
          createdBy: userId,
        },
      });
    }

    await audit(tx, {
      organizationId,
      userId,
      action: "CREATE",
      entityType: "PurchaseInvoice",
      entityId: invoice.id,
      newValue: {
        supplierName,
        invoiceNumber: invoice.invoiceNumber,
        totalCost: Number(invoice.totalCost),
        linesCount: preparedLines.length,
      },
    });

    return invoice.id;
  });

  const list = await listPurchaseInvoices(organizationId, 20);
  return list.find((i) => i.id === created)!;
}

/** Lists immutable stock movements for audit, wastage tracking, and order deductions. */
export async function listStockMovements(
  organizationId: string,
  filters: { ingredientId?: string; type?: StockMovementType; limit?: number } = {}
): Promise<StockMovementView[]> {
  const rows = await prisma.stockMovement.findMany({
    where: {
      organizationId,
      ...(filters.ingredientId ? { ingredientId: filters.ingredientId } : {}),
      ...(filters.type ? { type: filters.type } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: filters.limit ?? 50,
    include: {
      ingredient: { select: { name: true, consumptionUnit: true } },
      order: { select: { orderNumber: true } },
      user: { select: { name: true } },
    },
  });

  return rows.map((r) => ({
    id: r.id,
    ingredientId: r.ingredientId,
    ingredientName: r.ingredient.name,
    consumptionUnit: r.ingredient.consumptionUnit,
    type: r.type as StockMovementType,
    quantityDelta: Number(r.quantityDelta),
    balanceAfter: Number(r.balanceAfter),
    unitCost: Number(r.unitCost),
    totalCost: Number(r.totalCost),
    orderNumber: r.order?.orderNumber ?? null,
    notes: r.notes,
    createdByName: r.user.name,
    createdAt: r.createdAt.toISOString(),
  }));
}

/** Records manual Wastage, Stocktake Adjustment, or Return Restock and evaluates Auto-86ing. */
export async function recordStockAdjustment(
  userId: string,
  organizationId: string,
  input: {
    ingredientId: string;
    type: "WASTAGE" | "STOCKTAKE_ADJUSTMENT" | "RETURN_RESTOCK";
    quantity: number;
    direction?: "IN" | "OUT";
    notes: string;
  }
): Promise<StockMovementView> {
  if (!input.quantity || input.quantity <= 0) {
    throw new Error("INVALID_QUANTITY: Adjustment quantity must be positive");
  }
  if (!input.notes?.trim()) {
    throw new Error("INVALID_NOTES: Reason notes are required for stock adjustments");
  }

  let delta = input.quantity;
  if (input.type === "WASTAGE") {
    delta = -Math.abs(input.quantity);
  } else if (input.type === "RETURN_RESTOCK") {
    delta = Math.abs(input.quantity);
  } else {
    delta =
      input.direction === "OUT"
        ? -Math.abs(input.quantity)
        : Math.abs(input.quantity);
  }

  let depleted = false;

  const movement = await prisma.$transaction(async (tx) => {
    const ing = await tx.ingredient.findUnique({ where: { id: input.ingredientId } });
    assertTenantScope(ing?.organizationId, organizationId);
    if (!ing) throw new Error("NOT_FOUND: Ingredient not found");

    const nextBalance =
      Math.round((Number(ing.currentStock) + delta) * 10000) / 10000;
    const unitCost = Number(ing.averageCost);
    const totalCost = Math.round(Math.abs(delta) * unitCost * 100) / 100;

    await tx.ingredient.update({
      where: { id: ing.id },
      data: { currentStock: new Prisma.Decimal(nextBalance) },
    });

    if (nextBalance <= 0) {
      depleted = true;
    }

    const row = await tx.stockMovement.create({
      data: {
        organizationId,
        ingredientId: ing.id,
        type: input.type,
        quantityDelta: new Prisma.Decimal(delta),
        balanceAfter: new Prisma.Decimal(nextBalance),
        unitCost: new Prisma.Decimal(unitCost),
        totalCost: new Prisma.Decimal(totalCost),
        notes: input.notes.trim(),
        createdBy: userId,
      },
      include: {
        ingredient: { select: { name: true, consumptionUnit: true } },
        order: { select: { orderNumber: true } },
        user: { select: { name: true } },
      },
    });

    await audit(tx, {
      organizationId,
      userId,
      action: "UPDATE",
      entityType: "StockAdjustment",
      entityId: ing.id,
      oldValue: { currentStock: Number(ing.currentStock) },
      newValue: {
        type: input.type,
        quantityDelta: delta,
        balanceAfter: nextBalance,
        notes: input.notes.trim(),
      },
    });

    return row;
  });

  if (depleted) {
    await evaluateAndTriggerAuto86(userId, organizationId, [input.ingredientId]);
  }

  return {
    id: movement.id,
    ingredientId: movement.ingredientId,
    ingredientName: movement.ingredient.name,
    consumptionUnit: movement.ingredient.consumptionUnit,
    type: movement.type as StockMovementType,
    quantityDelta: Number(movement.quantityDelta),
    balanceAfter: Number(movement.balanceAfter),
    unitCost: Number(movement.unitCost),
    totalCost: Number(movement.totalCost),
    orderNumber: movement.order?.orderNumber ?? null,
    notes: movement.notes,
    createdByName: movement.user.name,
    createdAt: movement.createdAt.toISOString(),
  };
}

/**
 * Evaluates depleted ingredients and automatically marks dependent active products out-of-stock
 * (Auto-86ing), firing outbound channel availability webhooks without throwing.
 */
export async function evaluateAndTriggerAuto86(
  userId: string,
  organizationId: string,
  depletedIngredientIds: string[]
): Promise<string[]> {
  if (!depletedIngredientIds || depletedIngredientIds.length === 0) return [];

  try {
    const affectedRecipes = await prisma.recipeItem.findMany({
      where: {
        organizationId,
        ingredientId: { in: depletedIngredientIds },
        product: { isActive: true },
      },
      select: {
        productId: true,
        product: { select: { id: true, name: true } },
      },
    });

    const uniqueProducts = new Map<string, string>();
    for (const r of affectedRecipes) {
      uniqueProducts.set(r.product.id, r.product.name);
    }

    if (uniqueProducts.size === 0) return [];

    const disabledIds = Array.from(uniqueProducts.keys());

    await prisma.$transaction(async (tx) => {
      await tx.product.updateMany({
        where: { id: { in: disabledIds }, organizationId, isActive: true },
        data: { isActive: false },
      });

      for (const [productId, productName] of uniqueProducts.entries()) {
        await audit(tx, {
          organizationId,
          userId,
          action: "UPDATE",
          entityType: "Product",
          entityId: productId,
          oldValue: { isActive: true },
          newValue: {
            isActive: false,
            productName,
            reason: "AUTO_86_DEPLETED_STOCK",
          },
        });
      }
    });

    const { dispatchProductAvailabilityWebhooks } = await import("./webhooks");
    for (const [productId, productName] of uniqueProducts.entries()) {
      await dispatchProductAvailabilityWebhooks({
        organizationId,
        productId,
        productName,
        isActive: false,
      });
    }

    return disabledIds;
  } catch (err) {
    console.error("[inventory:auto86]", err);
    return [];
  }
}
