export type MarketRegion = "EG" | "SA" | "AE";

export interface MarketConfig {
  region: MarketRegion;
  currencyCode: string;
  currencySymbol: string;
  defaultAvgOrder: number;
  defaultMonthlyOrders: number;
  defaultCommissionPct: number;
  defaultFoodCostPct: number;
  defaultWastagePct: number;
}

export const MARKET_CONFIGS: Record<MarketRegion, MarketConfig> = {
  EG: {
    region: "EG",
    currencyCode: "EGP",
    currencySymbol: "ج.م",
    defaultAvgOrder: 280,
    defaultMonthlyOrders: 1200,
    defaultCommissionPct: 20,
    defaultFoodCostPct: 34,
    defaultWastagePct: 4.5,
  },
  SA: {
    region: "SA",
    currencyCode: "SAR",
    currencySymbol: "ر.س",
    defaultAvgOrder: 58,
    defaultMonthlyOrders: 1600,
    defaultCommissionPct: 22,
    defaultFoodCostPct: 30,
    defaultWastagePct: 4,
  },
  AE: {
    region: "AE",
    currencyCode: "AED",
    currencySymbol: "د.إ",
    defaultAvgOrder: 68,
    defaultMonthlyOrders: 1400,
    defaultCommissionPct: 23,
    defaultFoodCostPct: 29,
    defaultWastagePct: 4,
  },
};

export interface PricingTierConfig {
  key: "starter" | "growth" | "enterprise";
  monthlyPrice: number;
  pilotPrice: number;
  brandsLimit: string;
  highlighted?: boolean;
}

export const PRICING_TIERS: Record<MarketRegion, PricingTierConfig[]> = {
  EG: [
    {
      key: "starter",
      monthlyPrice: 1490,
      pilotPrice: 890,
      brandsLimit: "1-2",
    },
    {
      key: "growth",
      monthlyPrice: 2490,
      pilotPrice: 1490,
      brandsLimit: "5",
      highlighted: true,
    },
    {
      key: "enterprise",
      monthlyPrice: 4490,
      pilotPrice: 2990,
      brandsLimit: "Unlimited",
    },
  ],
  SA: [
    {
      key: "starter",
      monthlyPrice: 299,
      pilotPrice: 199,
      brandsLimit: "1-2",
    },
    {
      key: "growth",
      monthlyPrice: 549,
      pilotPrice: 349,
      brandsLimit: "6",
      highlighted: true,
    },
    {
      key: "enterprise",
      monthlyPrice: 999,
      pilotPrice: 699,
      brandsLimit: "Unlimited",
    },
  ],
  AE: [
    {
      key: "starter",
      monthlyPrice: 299,
      pilotPrice: 199,
      brandsLimit: "1-2",
    },
    {
      key: "growth",
      monthlyPrice: 549,
      pilotPrice: 349,
      brandsLimit: "6",
      highlighted: true,
    },
    {
      key: "enterprise",
      monthlyPrice: 999,
      pilotPrice: 699,
      brandsLimit: "Unlimited",
    },
  ],
};

export interface MarginCalculatorInput {
  monthlyOrders: number;
  avgOrderValue: number;
  commissionRatePct: number;
  foodCostPct: number;
  wastagePct: number;
}

export interface MarginCalculatorResult {
  grossRevenue: number;
  commissionCost: number;
  foodCogs: number;
  wastageCost: number;
  currentNetContribution: number;
  recoverableMonthlySavings: number;
  projectedNetContribution: number;
  estimatedAnnualGain: number;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Pure margin leakage & ROI impact calculator for restaurant & cloud kitchen prospects.
 * Projects conservative recovery of 60% of shrinkage/wastage plus 2% BOM & pricing optimization.
 */
export function calculateKitchenMarginImpact(
  input: MarginCalculatorInput
): MarginCalculatorResult {
  const orders = Math.max(0, Number.isFinite(input.monthlyOrders) ? input.monthlyOrders : 0);
  const aov = Math.max(0, Number.isFinite(input.avgOrderValue) ? input.avgOrderValue : 0);
  const commPct = Math.min(100, Math.max(0, Number.isFinite(input.commissionRatePct) ? input.commissionRatePct : 0));
  const cogsPct = Math.min(100, Math.max(0, Number.isFinite(input.foodCostPct) ? input.foodCostPct : 0));
  const wastePct = Math.min(100, Math.max(0, Number.isFinite(input.wastagePct) ? input.wastagePct : 0));

  const grossRevenue = round2(orders * aov);
  const commissionCost = round2(grossRevenue * (commPct / 100));
  const foodCogs = round2(grossRevenue * (cogsPct / 100));
  const wastageCost = round2(grossRevenue * (wastePct / 100));
  const currentNetContribution = round2(
    grossRevenue - commissionCost - foodCogs - wastageCost
  );

  // Conservative commercial model: 60% wastage reduction via BOM + Auto-86 + 2% margin optimization
  const wastageRecovery = wastageCost * 0.6;
  const bomOptimization = grossRevenue * 0.02;
  const recoverableMonthlySavings = round2(wastageRecovery + bomOptimization);
  const projectedNetContribution = round2(
    currentNetContribution + recoverableMonthlySavings
  );
  const estimatedAnnualGain = round2(recoverableMonthlySavings * 12);

  return {
    grossRevenue,
    commissionCost,
    foodCogs,
    wastageCost,
    currentNetContribution,
    recoverableMonthlySavings,
    projectedNetContribution,
    estimatedAnnualGain,
  };
}
