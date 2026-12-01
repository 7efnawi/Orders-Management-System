/**
 * Phase 3A TDD Verification Suite:
 * - Multi-tenant isolation & tenant scope guards
 * - Dynamic visual tokens & non-sushi defaults
 * - Tax rate & platform commission profit calculations
 * - Custom platform & brand reporting without sushi-only exclusions
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

// Note: Imports below test the Phase 3A contracts (Red -> Green)
import { assertTenantScope } from "../../src/lib/auth";
import {
  calculateOrderTotals,
  calculatePlatformCommission,
} from "../../src/lib/orderStateMachine";
import {
  calculateSalesSummary,
  groupSalesByPlatformBrand,
} from "../../src/lib/reports";
import {
  getBrandToken,
  getPlatformToken,
  getLoyaltyTier,
  DEFAULT_BRAND_TOKEN,
} from "../../src/lib/visualTokens";
import { OrganizationPlan, DriverType, OrderStatus, PaymentMethod } from "../../src/types/enums";

describe("Phase 3A: Multi-Tenant & Commercial Contracts", () => {
  it("defines OrganizationPlan enum cleanly for client + server", () => {
    assert.equal(OrganizationPlan.FREE, "FREE");
    assert.equal(OrganizationPlan.PRO, "PRO");
    assert.equal(OrganizationPlan.ENTERPRISE, "ENTERPRISE");
  });

  it("enforces fail-closed cross-tenant access via assertTenantScope", () => {
    assert.doesNotThrow(() => assertTenantScope("org-1", "org-1"));
    assert.throws(
      () => assertTenantScope("org-2", "org-1"),
      (err: Error) => err.message.includes("FORBIDDEN")
    );
    assert.throws(
      () => assertTenantScope(null, "org-1"),
      (err: Error) => err.message.includes("NOT_FOUND")
    );
  });

  it("calculates dynamic tax and platform commission without affecting cash drawer on commission", () => {
    // Subtotal = 200, discount = 20 -> net taxable base = 180
    // Tax 14% = 25.20, deliveryFee (OWN driver) = 30 -> total = 235.20
    const totals = calculateOrderTotals({
      items: [{ price: 100, quantity: 2 }],
      discount: 20,
      deliveryFee: 30,
      driverType: DriverType.OWN,
      taxRate: 14,
    });

    assert.equal(totals.subtotal, 200);
    assert.equal(totals.taxAmount, 25.2);
    assert.equal(totals.netDeliveryFee, 30);
    assert.equal(totals.total, 235.2);

    // 20% aggregator commission on net items (200 - 20 = 180) = 36.00
    const commission = calculatePlatformCommission({
      subtotal: 200,
      discount: 20,
      commissionRate: 20,
    });
    assert.equal(commission, 36);
  });

  it("computes true Net Profit after platform commissions and taxes in calculateSalesSummary", () => {
    const summary = calculateSalesSummary(
      [
        {
          id: "ord-1",
          createdAt: new Date("2026-12-01T10:00:00Z"),
          status: OrderStatus.DELIVERED,
          paymentMethod: PaymentMethod.ONLINE,
          subtotal: 500,
          discount: 0,
          deliveryFee: 0,
          taxAmount: 75, // 15% VAT
          platformCommission: 100, // 20% commission
          platformName: "HungerStation",
          brandName: "Smash Burger",
        },
        {
          id: "ord-2",
          createdAt: new Date("2026-12-01T11:00:00Z"),
          status: OrderStatus.CANCELLED,
          paymentMethod: PaymentMethod.CASH,
          subtotal: 999,
          discount: 0,
          deliveryFee: 0,
          taxAmount: 100,
          platformCommission: 200,
          platformName: "HungerStation",
          brandName: "Smash Burger",
        },
      ],
      [{ quantity: 1, value: 150, date: new Date("2026-12-01T10:00:00Z") }]
    );

    assert.equal(summary.activeOrders, 1);
    assert.equal(summary.netRevenue, 575); // 500 + 75 tax
    assert.equal(summary.totalTax, 75);
    assert.equal(summary.totalCommissions, 100);
    assert.equal(summary.totalExpenses, 150);
    // Net Profit = 575 (netRevenue) - 100 (commissions) - 150 (expenses) = 325
    assert.equal(summary.netProfit, 325);
  });

  it("includes arbitrary custom brands and platforms in groupSalesByPlatformBrand", () => {
    const rows = groupSalesByPlatformBrand([
      {
        id: "ord-3",
        createdAt: new Date("2026-12-01T12:00:00Z"),
        status: OrderStatus.DELIVERED,
        paymentMethod: PaymentMethod.CASH,
        subtotal: 300,
        platformName: "Jahez",
        brandName: "Smash Burger",
      },
      {
        id: "ord-4",
        createdAt: new Date("2026-12-01T13:00:00Z"),
        status: OrderStatus.DELIVERED,
        paymentMethod: PaymentMethod.VISA,
        subtotal: 200,
        platformName: "HungerStation",
        brandName: "Roast Coffee",
      },
    ]);

    assert.equal(rows.length, 2);
    assert.equal(rows[0].brandName, "Smash Burger");
    assert.equal(rows[0].platformName, "Jahez");
  });

  it("resolves dynamic DB-stored brand/platform colors & removes sushi-only defaults", () => {
    assert.ok(!DEFAULT_BRAND_TOKEN.name.toLowerCase().includes("sushi"));
    assert.ok(!DEFAULT_BRAND_TOKEN.labelEn.toLowerCase().includes("sushi"));

    const regularTier = getLoyaltyTier(3);
    assert.ok(!regularTier.labelAr.includes("🍣"));
    assert.ok(!regularTier.labelEn.includes("🍣"));

    const customBrand = getBrandToken("Smash Burger", {
      hexColor: "#dc2626",
      badgeLabel: "SB",
    });
    assert.equal(customBrand.hex, "#dc2626");
    assert.equal(customBrand.kanji, "SB");
    assert.equal(customBrand.name, "Smash Burger");

    const customPlatform = getPlatformToken("Jahez", {
      hexColor: "#e11d48",
    });
    assert.equal(customPlatform.hex, "#e11d48");
    assert.equal(customPlatform.name, "Jahez");
  });
});
