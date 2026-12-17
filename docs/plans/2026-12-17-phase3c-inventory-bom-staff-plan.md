# Phase 3C Implementation Plan — Inventory, Recipe BOM, Real-Time COGS & Staff Ops

> **Created:** 2026-12-17  
> **Parent Roadmap:** `docs/plans/2026-12-01-commercial-saas-master-plan.md`  
> **Status:** In Execution  

---

## 1. Skills Applied
- **Installed skills used:**
  - `writing-plans` — ordered bite-sized execution plan before touching code
  - `domain-modeling` — raw ingredient ledger, consumption-unit normalization, weighted-average cost, immutable stock movements
  - `tdd` — vertical Red → Green slices across pure COGS/payroll/Excel libraries
  - `api-and-interface-design` — contract-first API schemas, consistent `{ code, message }` errors, Zod boundary validation
  - `multi-tenant-architecture` — strict `organizationId` isolation across inventory, recipes, purchases, attendance, and payroll
  - `e2e-testing-patterns` — full suite regression verification

---

## 2. Domain Model & Schema (`prisma/schema.prisma`)
- **Enums (mirrored browser-safely in `src/types/enums.ts`):**
  - `StockMovementType`: `PURCHASE`, `SALE_DEDUCTION`, `WASTAGE`, `STOCKTAKE_ADJUSTMENT`, `RETURN_RESTOCK`
  - `StaffAdjustmentType`: `BONUS`, `ADVANCE`, `DEDUCTION`
- **Extended Existing Models:**
  - `User`: `permissions String[] @default([])`, `baseSalary Decimal @default(0) @db.Decimal(10,2)`, `hourlyRate Decimal @default(0) @db.Decimal(10,2)`
  - `Order`: `totalCogs Decimal @default(0) @db.Decimal(10,2)`
  - `OrderItem`: `unitCost Decimal @default(0) @db.Decimal(10,2)`, `totalCost Decimal @default(0) @db.Decimal(10,2)`
- **New Tenant-Scoped Tables (all protected with Postgres RLS + REVOKE):**
  - `Ingredient`: Raw material tracked in consumption units (`g`, `ml`, `pcs`), with purchase unit metadata (`purchaseUnit`, `conversionFactor`), `currentStock`, `reorderLevel`, and weighted-average `averageCost`.
  - `RecipeItem`: Bill of Materials (`Product` → `Ingredient` + `quantity` in consumption unit), unique per `(organizationId, productId, ingredientId)`.
  - `PurchaseInvoice` & `PurchaseInvoiceItem`: Supplier purchase invoice header & lines that automatically convert purchase quantities to consumption units and recalculate weighted-average cost.
  - `StockMovement`: Immutable stock audit trail capturing `type`, positive/negative `quantityDelta`, `balanceAfter`, `unitCost`, `totalCost`, optional `orderId` / `purchaseInvoiceId`, and `notes`.
  - `StaffAttendance`: Shift-linked clock-in / clock-out ledger computing `workedMinutes`.
  - `StaffAdjustment`: Monthly payroll adjustments (`BONUS`, `ADVANCE`, `DEDUCTION`).

---

## 3. Core Formulas & Automation Hooks
1. **Weighted-Average Cost (`src/lib/inventory.ts`):**
   - `addedConsumptionQty = purchaseQty × conversionFactor`
   - If `currentStock <= 0`: `nextAvgCost = totalPurchaseCost / addedConsumptionQty`
   - Else: `nextAvgCost = ((currentStock × currentAvgCost) + totalPurchaseCost) / (currentStock + addedConsumptionQty)`
2. **Real-Time Order BOM Deduction & COGS (`src/services/orders.ts`):**
   - Inside `createOrder` transaction: snapshots `unitCost` and `totalCost` onto `OrderItem` and `totalCogs` onto `Order`, decrements `Ingredient.currentStock`, writes `StockMovement` (`SALE_DEDUCTION`), and collects depleted ingredients (`balanceAfter <= 0`).
   - Post-commit non-throwing hook (`evaluateAndTriggerAuto86`): disables affected products (`isActive = false`) and fires Phase 3B `ITEM_AVAILABILITY_CHANGED` outbound webhooks.
3. **True Profit in Reports (`src/lib/reports.ts`):**
   - Adds `totalCogs` & `grossProfit = netRevenue - totalCogs` and calculates `netProfit = netRevenue - totalCogs - totalCommissions - totalExpenses`.
4. **Payroll & Granular Permissions (`src/lib/payroll.ts`):**
   - `netPay = baseSalary + (totalMinutes / 60) * hourlyRate + bonuses - advances - deductions`.
   - `STAFF_PERMISSIONS` matrix evaluated via `hasPermission(user, perm)` (`OWNER` always authorized).

---

## 4. API & UI Deliverables
- **12 API Routes:** `/api/inventory/ingredients`, `/api/inventory/ingredients/[id]`, `/api/inventory/recipes/[productId]`, `/api/inventory/purchases`, `/api/inventory/movements`, `/api/inventory/export`, `/api/staff`, `/api/staff/[userId]`, `/api/staff/attendance/clock-in`, `/api/staff/attendance/[id]/clock-out`, `/api/staff/adjustments`, `/api/staff/export`.
- **Dashboard Screens (`max-w-[1536px]`, `h-10`, `>=44px` touch targets, `table-fixed w-full`, `font-mono tabular-nums`, native `.xlsx` via `exceljs`):**
  - `/inventory` (KPI cards + Ingredients, Recipes BOM, Purchases, Stock Movements & Wastage tabs + Excel export).
  - `/staff` (KPI cards + Payroll & Permissions Matrix, Clock-In/Out Attendance, Adjustments tabs + Excel export).
- **Symmetrical Translations:** `nav.inventory`, `nav.staff`, `inventory.*`, `staff.*` in `ar.json` & `en.json`.
