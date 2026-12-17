/**
 * Phase 3D TDD Verification Suite:
 * - Regional market pricing tiers (EG / SA / AE)
 * - Kitchen Margin Leakage & Profit Impact Calculator math
 * - Symmetrical i18n keys for the commercial landing page (`landing.*`)
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  MARKET_CONFIGS,
  PRICING_TIERS,
  calculateKitchenMarginImpact,
  type MarketRegion,
} from "../../src/lib/commercial";

describe("Phase 3D: Commercial Calculator & Regional Pricing", () => {
  it("defines EG, SA, and AE market configs with 3 pricing tiers each", () => {
    const regions: MarketRegion[] = ["EG", "SA", "AE"];
    for (const region of regions) {
      const market = MARKET_CONFIGS[region];
      assert.ok(market);
      assert.ok(market.currencyCode.length >= 3);
      assert.ok(market.currencySymbol.length >= 1);

      const tiers = PRICING_TIERS[region];
      assert.equal(tiers.length, 3);
      for (const tier of tiers) {
        assert.ok(tier.monthlyPrice > 0);
        assert.ok(tier.pilotPrice > 0);
        assert.ok(tier.pilotPrice < tier.monthlyPrice);
      }
    }
  });

  it("computes margin leakage, wastage recovery, and annual gain deterministically", () => {
    // 1,000 orders * 250 = 250,000 gross revenue
    // 20% commission = 50,000
    // 32% COGS = 80,000
    // 4% wastage = 10,000
    // Current Net Contribution = 250,000 - 50,000 - 80,000 - 10,000 = 110,000
    // Recoverable savings = 60% wastage (6,000) + 2% BOM optimization of gross (5,000) = 11,000 / mo -> 132,000 / yr
    const res = calculateKitchenMarginImpact({
      monthlyOrders: 1000,
      avgOrderValue: 250,
      commissionRatePct: 20,
      foodCostPct: 32,
      wastagePct: 4,
    });

    assert.equal(res.grossRevenue, 250000);
    assert.equal(res.commissionCost, 50000);
    assert.equal(res.foodCogs, 80000);
    assert.equal(res.wastageCost, 10000);
    assert.equal(res.currentNetContribution, 110000);
    assert.equal(res.recoverableMonthlySavings, 11000);
    assert.equal(res.projectedNetContribution, 121000);
    assert.equal(res.estimatedAnnualGain, 132000);
  });

  it("clamps negative inputs safely to zero", () => {
    const res = calculateKitchenMarginImpact({
      monthlyOrders: -50,
      avgOrderValue: -100,
      commissionRatePct: -5,
      foodCostPct: 200,
      wastagePct: -2,
    });
    assert.equal(res.grossRevenue, 0);
    assert.equal(res.recoverableMonthlySavings, 0);
    assert.equal(res.estimatedAnnualGain, 0);
  });

  it("maintains symmetrical landing translation keys in ar.json and en.json", () => {
    const ar = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), "src/messages/ar.json"), "utf8")
    ) as Record<string, unknown>;
    const en = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), "src/messages/en.json"), "utf8")
    ) as Record<string, unknown>;

    function collectKeys(obj: unknown, prefix = ""): string[] {
      if (!obj || typeof obj !== "object" || Array.isArray(obj)) return [prefix];
      return Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) =>
        collectKeys(v, prefix ? `${prefix}.${k}` : k)
      );
    }

    assert.ok(ar.landing, "ar.json must contain landing namespace");
    assert.ok(en.landing, "en.json must contain landing namespace");

    const arKeys = new Set(collectKeys(ar.landing, "landing"));
    const enKeys = new Set(collectKeys(en.landing, "landing"));

    for (const key of arKeys) {
      assert.ok(enKeys.has(key), `Missing key in en.json: ${key}`);
    }
    for (const key of enKeys) {
      assert.ok(arKeys.has(key), `Missing key in ar.json: ${key}`);
    }
  });
});
