import { type DecimalLike, roundCurrency, toNumber } from "./closing";

function roundQty(value: number): number {
  return Math.round(value * 10000) / 10000;
}

function roundCost(value: number): number {
  return Math.round(value * 1000000) / 1000000;
}

/** Converts a purchase-unit quantity (e.g. kg or box) into consumption units (e.g. g or ml). */
export function convertPurchaseToConsumption(
  purchaseQty: DecimalLike,
  conversionFactor: DecimalLike
): number {
  const qty = Math.max(0, toNumber(purchaseQty));
  const factor = Math.max(0, toNumber(conversionFactor));
  return roundQty(qty * factor);
}

/**
 * Recalculates moving weighted-average unit cost per consumption unit upon stock intake.
 * Resets cleanly to incoming unit cost when current stock is zero or negative.
 */
export function calculateWeightedAverageCost(params: {
  currentStock: DecimalLike;
  currentAvgCost: DecimalLike;
  addedConsumptionQty: DecimalLike;
  totalPurchaseCost: DecimalLike;
}): number {
  const currentStock = toNumber(params.currentStock);
  const currentAvgCost = Math.max(0, toNumber(params.currentAvgCost));
  const addedQty = Math.max(0, toNumber(params.addedConsumptionQty));
  const totalPurchaseCost = Math.max(0, toNumber(params.totalPurchaseCost));

  if (addedQty <= 0) {
    return roundCost(currentAvgCost);
  }

  if (currentStock <= 0) {
    return roundCost(totalPurchaseCost / addedQty);
  }

  const existingValue = currentStock * currentAvgCost;
  const totalQty = currentStock + addedQty;
  return roundCost((existingValue + totalPurchaseCost) / totalQty);
}

export interface RecipeCostItemInput {
  quantity: DecimalLike;
  averageCost: DecimalLike;
}

/** Calculates exact unit COGS for a single dish/product from its BOM recipe lines. */
export function calculateRecipeUnitCost(items: RecipeCostItemInput[]): number {
  let total = 0;
  for (const item of items) {
    const qty = Math.max(0, toNumber(item.quantity));
    const cost = Math.max(0, toNumber(item.averageCost));
    total += qty * cost;
  }
  return roundCurrency(total);
}

/** Calculates unit gross profit and gross margin percentage from selling price and recipe COGS. */
export function calculateProductMargin(
  sellingPrice: DecimalLike,
  unitCost: DecimalLike
): { unitProfit: number; marginPercent: number } {
  const price = Math.max(0, toNumber(sellingPrice));
  const cost = Math.max(0, toNumber(unitCost));
  const unitProfit = roundCurrency(price - cost);
  const marginPercent = price > 0 ? roundCurrency((unitProfit / price) * 100) : 0;
  return { unitProfit, marginPercent };
}

export interface OrderBomLine {
  ingredientId: string;
  quantity: DecimalLike;
  averageCost: DecimalLike;
}

export interface OrderCogsResult {
  itemCosts: Map<string, { unitCost: number; totalCost: number }>;
  orderTotalCogs: number;
  ingredientDeductions: Map<string, { quantity: number; estimatedCost: number }>;
}

/**
 * Aggregates per-item COGS snapshots and total ingredient deductions for an order.
 * Pure calculation used atomically inside `createOrder`.
 */
export function calculateOrderCogsAndDeductions(
  orderItems: Array<{ productId: string; quantity: number }>,
  recipeByProductId: Map<string, OrderBomLine[]>
): OrderCogsResult {
  const itemCosts = new Map<string, { unitCost: number; totalCost: number }>();
  const ingredientDeductions = new Map<
    string,
    { quantity: number; estimatedCost: number }
  >();
  let orderTotalCogs = 0;

  for (const line of orderItems) {
    const recipe = recipeByProductId.get(line.productId) ?? [];
    const unitCost = calculateRecipeUnitCost(recipe);
    const totalCost = roundCurrency(unitCost * line.quantity);
    orderTotalCogs += totalCost;

    const existingProductSnapshot = itemCosts.get(line.productId);
    if (existingProductSnapshot) {
      itemCosts.set(line.productId, {
        unitCost,
        totalCost: roundCurrency(existingProductSnapshot.totalCost + totalCost),
      });
    } else {
      itemCosts.set(line.productId, { unitCost, totalCost });
    }

    for (const bom of recipe) {
      const deductQty = Math.max(0, toNumber(bom.quantity)) * line.quantity;
      if (deductQty <= 0) continue;
      const lineCost = deductQty * Math.max(0, toNumber(bom.averageCost));
      const prev = ingredientDeductions.get(bom.ingredientId);
      if (prev) {
        ingredientDeductions.set(bom.ingredientId, {
          quantity: roundQty(prev.quantity + deductQty),
          estimatedCost: roundCurrency(prev.estimatedCost + lineCost),
        });
      } else {
        ingredientDeductions.set(bom.ingredientId, {
          quantity: roundQty(deductQty),
          estimatedCost: roundCurrency(lineCost),
        });
      }
    }
  }

  return {
    itemCosts,
    orderTotalCogs: roundCurrency(orderTotalCogs),
    ingredientDeductions,
  };
}

export function isLowStock(
  currentStock: DecimalLike,
  reorderLevel: DecimalLike
): boolean {
  return toNumber(currentStock) <= toNumber(reorderLevel);
}

export function isOutOfStock(currentStock: DecimalLike): boolean {
  return toNumber(currentStock) <= 0;
}
