/**
 * Phase 3C TDD Verification Suite:
 * - UOM conversions & weighted-average cost recalculation under inflation
 * - Recipe BOM unit cost, profit margin & order-level COGS / ingredient deductions
 * - Low stock & out-of-stock predicates
 * - Granular staff permissions, clock-in/out minutes & monthly net payroll
 * - Reports SalesSummary grossProfit & netProfit with COGS
 * - Native RTL .xlsx workbook exports via exceljs for Inventory & Payroll
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  convertPurchaseToConsumption,
  calculateWeightedAverageCost,
  calculateRecipeUnitCost,
  calculateProductMargin,
  calculateOrderCogsAndDeductions,
  isLowStock,
  isOutOfStock,
} from "../../src/lib/inventory";
import {
  STAFF_PERMISSIONS,
  hasPermission,
  calculateWorkedMinutes,
  calculateStaffPayrollSummary,
} from "../../src/lib/payroll";
import { calculateSalesSummary } from "../../src/lib/reports";
import { generateInventoryExcelWorkbook } from "../../src/lib/inventoryExcel";
import { generatePayrollExcelWorkbook } from "../../src/lib/payrollExcel";
import {
  OrderStatus,
  PaymentMethod,
  Role,
  StaffAdjustmentType,
} from "../../src/types/enums";

describe("Phase 3C: Inventory & Recipe BOM Cost Math", () => {
  it("converts purchase units to consumption units and computes weighted-average cost", () => {
    // 10 boxes * 1000g/box = 10,000g
    const addedQty = convertPurchaseToConsumption(10, 1000);
    assert.equal(addedQty, 10000);

    // Existing stock: 2,000g @ 0.20 EGP/g (= 400 EGP)
    // New inflation batch: 10,000g for 3,200 EGP (0.32 EGP/g)
    // Weighted avg = (400 + 3200) / 12000 = 0.30 EGP/g
    const avg = calculateWeightedAverageCost({
      currentStock: 2000,
      currentAvgCost: 0.2,
      addedConsumptionQty: addedQty,
      totalPurchaseCost: 3200,
    });
    assert.equal(avg, 0.3);

    // When current stock is <= 0, cost resets cleanly to incoming batch cost
    const resetAvg = calculateWeightedAverageCost({
      currentStock: -50,
      currentAvgCost: 0.1,
      addedConsumptionQty: 5000,
      totalPurchaseCost: 1500,
    });
    assert.equal(resetAvg, 0.3);
  });

  it("calculates recipe unit cost, product margin, and aggregated order deductions", () => {
    const unitCost = calculateRecipeUnitCost([
      { quantity: 150, averageCost: 0.3 }, // 45.00 EGP beef
      { quantity: 1, averageCost: 8 }, // 8.00 EGP bun
      { quantity: 30, averageCost: 0.1 }, // 3.00 EGP sauce
    ]);
    assert.equal(unitCost, 56);

    const margin = calculateProductMargin(140, unitCost);
    assert.equal(margin.unitProfit, 84);
    assert.equal(margin.marginPercent, 60);

    const recipeMap = new Map([
      [
        "prod-burger",
        [
          { ingredientId: "ing-beef", quantity: 150, averageCost: 0.3 },
          { ingredientId: "ing-bun", quantity: 1, averageCost: 8 },
        ],
      ],
      [
        "prod-double",
        [
          { ingredientId: "ing-beef", quantity: 300, averageCost: 0.3 },
          { ingredientId: "ing-bun", quantity: 1, averageCost: 8 },
        ],
      ],
    ]);

    const cogs = calculateOrderCogsAndDeductions(
      [
        { productId: "prod-burger", quantity: 2 }, // unitCost = 53, total = 106
        { productId: "prod-double", quantity: 1 }, // unitCost = 98, total = 98
      ],
      recipeMap
    );

    assert.equal(cogs.orderTotalCogs, 204);
    assert.deepEqual(cogs.itemCosts.get("prod-burger"), {
      unitCost: 53,
      totalCost: 106,
    });
    assert.equal(cogs.ingredientDeductions.get("ing-beef")?.quantity, 600);
    assert.equal(cogs.ingredientDeductions.get("ing-bun")?.quantity, 3);
  });

  it("evaluates low-stock and out-of-stock thresholds accurately", () => {
    assert.equal(isLowStock(500, 500), true);
    assert.equal(isLowStock(499, 500), true);
    assert.equal(isLowStock(501, 500), false);
    assert.equal(isLowStock(0, 0), true);
    assert.equal(isOutOfStock(0), true);
    assert.equal(isOutOfStock(-10), true);
    assert.equal(isOutOfStock(1), false);
  });
});

describe("Phase 3C: Staff Permissions, Payroll & COGS Reporting", () => {
  it("evaluates OWNER bypass and explicit custom permissions accurately", () => {
    assert.ok(STAFF_PERMISSIONS.includes("MANAGE_INVENTORY"));
    assert.ok(STAFF_PERMISSIONS.includes("MANAGE_STAFF"));

    assert.equal(
      hasPermission({ role: Role.OWNER, permissions: [] }, "MANAGE_INVENTORY"),
      true
    );
    assert.equal(
      hasPermission({ role: Role.MANAGER, permissions: [] }, "MANAGE_INVENTORY"),
      true
    );
    assert.equal(
      hasPermission(
        { role: Role.CASHIER, permissions: ["MANAGE_INVENTORY"] },
        "MANAGE_INVENTORY"
      ),
      true
    );
    assert.equal(
      hasPermission({ role: Role.CASHIER, permissions: [] }, "MANAGE_INVENTORY"),
      false
    );
  });

  it("calculates worked minutes and monthly net payroll accurately", () => {
    const t0 = new Date("2026-12-17T09:00:00Z");
    const t1 = new Date("2026-12-17T17:30:00Z");
    assert.equal(calculateWorkedMinutes(t0, t1), 510);

    // base 6000 + (510 / 60 = 8.5 hrs * 40 = 340) + bonus 500 - advance 300 - deduction 100 = 6440
    const payroll = calculateStaffPayrollSummary({
      baseSalary: 6000,
      hourlyRate: 40,
      attendances: [{ workedMinutes: 510 }],
      adjustments: [
        { type: StaffAdjustmentType.BONUS, amount: 500 },
        { type: StaffAdjustmentType.ADVANCE, amount: 300 },
        { type: StaffAdjustmentType.DEDUCTION, amount: 100 },
      ],
      ordersHandled: 42,
    });

    assert.equal(payroll.totalShifts, 1);
    assert.equal(payroll.totalHours, 8.5);
    assert.equal(payroll.hourlyEarnings, 340);
    assert.equal(payroll.bonuses, 500);
    assert.equal(payroll.advances, 300);
    assert.equal(payroll.deductions, 100);
    assert.equal(payroll.netPay, 6440);
    assert.equal(payroll.ordersHandled, 42);
  });

  it("deducts totalCogs in calculateSalesSummary grossProfit and netProfit", () => {
    const summary = calculateSalesSummary(
      [
        {
          id: "ord-cogs-1",
          createdAt: new Date("2026-12-17T10:00:00Z"),
          status: OrderStatus.DELIVERED,
          paymentMethod: PaymentMethod.ONLINE,
          subtotal: 1000,
          discount: 0,
          deliveryFee: 0,
          taxAmount: 140,
          platformCommission: 200,
          totalCogs: 350,
        },
      ],
      [{ quantity: 1, value: 150, date: new Date("2026-12-17T10:00:00Z") }]
    );

    assert.equal(summary.netRevenue, 1140); // 1000 + 140
    assert.equal(summary.totalCogs, 350);
    assert.equal(summary.grossProfit, 790); // 1140 - 350
    // Net Profit = 1140 - 350 (COGS) - 200 (Commission) - 150 (Expenses) = 440
    assert.equal(summary.netProfit, 440);
  });

  it("generates valid native .xlsx buffers for Inventory and Payroll exports", async () => {
    const invBuf = await generateInventoryExcelWorkbook(
      [
        {
          name: "Beef Patty Mix",
          consumptionUnit: "g",
          purchaseUnit: "kg",
          conversionFactor: 1000,
          currentStock: 5000,
          reorderLevel: 1000,
          averageCost: 0.35,
          stockValue: 1750,
          status: "OK",
        },
      ],
      {
        storeName: "Test Kitchen",
        currency: "EGP",
        isAr: true,
      }
    );
    assert.ok(Buffer.isBuffer(invBuf));
    assert.ok(invBuf.byteLength > 2000);
    // XLSX is a ZIP archive starting with 'PK' (0x50, 0x4b)
    assert.equal(invBuf[0], 0x50);
    assert.equal(invBuf[1], 0x4b);

    const payBuf = await generatePayrollExcelWorkbook(
      [
        {
          name: "Omar Cashier",
          role: Role.CASHIER,
          totalShifts: 20,
          totalHours: 160,
          baseSalary: 5000,
          hourlyEarnings: 0,
          bonuses: 500,
          advances: 200,
          deductions: 0,
          netPay: 5300,
          ordersHandled: 180,
        },
      ],
      {
        monthLabel: "2026-12",
        storeName: "Test Kitchen",
        currency: "EGP",
        isAr: false,
      }
    );
    assert.ok(Buffer.isBuffer(payBuf));
    assert.ok(payBuf.byteLength > 2000);
    assert.equal(payBuf[0], 0x50);
    assert.equal(payBuf[1], 0x4b);
  });
});
