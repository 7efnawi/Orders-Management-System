-- Phase 3C: Inventory, Recipe BOM, Real-Time COGS & Staff Operations

DO $$ BEGIN
    CREATE TYPE "StockMovementType" AS ENUM ('PURCHASE', 'SALE_DEDUCTION', 'WASTAGE', 'STOCKTAKE_ADJUSTMENT', 'RETURN_RESTOCK');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "StaffAdjustmentType" AS ENUM ('BONUS', 'ADVANCE', 'DEDUCTION');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Additive columns on User, Order, OrderItem
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "permissions" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "baseSalary" DECIMAL(10,2) NOT NULL DEFAULT 0;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "hourlyRate" DECIMAL(10,2) NOT NULL DEFAULT 0;

ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "totalCogs" DECIMAL(10,2) NOT NULL DEFAULT 0;

ALTER TABLE "OrderItem" ADD COLUMN IF NOT EXISTS "unitCost" DECIMAL(10,2) NOT NULL DEFAULT 0;
ALTER TABLE "OrderItem" ADD COLUMN IF NOT EXISTS "totalCost" DECIMAL(10,2) NOT NULL DEFAULT 0;

-- Inventory & Recipe BOM Tables
CREATE TABLE IF NOT EXISTS "Ingredient" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "consumptionUnit" TEXT NOT NULL DEFAULT 'g',
    "purchaseUnit" TEXT NOT NULL DEFAULT 'kg',
    "conversionFactor" DECIMAL(12,4) NOT NULL DEFAULT 1000,
    "currentStock" DECIMAL(14,4) NOT NULL DEFAULT 0,
    "reorderLevel" DECIMAL(14,4) NOT NULL DEFAULT 0,
    "averageCost" DECIMAL(14,6) NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Ingredient_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "RecipeItem" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "ingredientId" TEXT NOT NULL,
    "quantity" DECIMAL(14,4) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RecipeItem_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "PurchaseInvoice" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "invoiceNumber" TEXT,
    "supplierName" TEXT NOT NULL,
    "totalCost" DECIMAL(12,2) NOT NULL,
    "notes" TEXT,
    "purchasedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PurchaseInvoice_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "PurchaseInvoiceItem" (
    "id" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "ingredientId" TEXT NOT NULL,
    "purchaseQuantity" DECIMAL(14,4) NOT NULL,
    "consumptionQty" DECIMAL(14,4) NOT NULL,
    "unitCost" DECIMAL(14,4) NOT NULL,
    "totalCost" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "PurchaseInvoiceItem_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "StockMovement" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "ingredientId" TEXT NOT NULL,
    "type" "StockMovementType" NOT NULL,
    "quantityDelta" DECIMAL(14,4) NOT NULL,
    "balanceAfter" DECIMAL(14,4) NOT NULL,
    "unitCost" DECIMAL(14,6) NOT NULL DEFAULT 0,
    "totalCost" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "orderId" TEXT,
    "purchaseInvoiceId" TEXT,
    "notes" TEXT,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StockMovement_pkey" PRIMARY KEY ("id")
);

-- Staff Attendance & Payroll Adjustments Tables
CREATE TABLE IF NOT EXISTS "StaffAttendance" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "shiftId" TEXT,
    "clockInAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "clockOutAt" TIMESTAMP(3),
    "workedMinutes" INTEGER NOT NULL DEFAULT 0,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StaffAttendance_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "StaffAdjustment" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "StaffAdjustmentType" NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "reason" TEXT NOT NULL,
    "date" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StaffAdjustment_pkey" PRIMARY KEY ("id")
);

-- Unique Constraints & Indexes
CREATE UNIQUE INDEX IF NOT EXISTS "Ingredient_organizationId_name_key" ON "Ingredient"("organizationId", "name");
CREATE INDEX IF NOT EXISTS "Ingredient_organizationId_idx" ON "Ingredient"("organizationId");

CREATE UNIQUE INDEX IF NOT EXISTS "RecipeItem_organizationId_productId_ingredientId_key" ON "RecipeItem"("organizationId", "productId", "ingredientId");
CREATE INDEX IF NOT EXISTS "RecipeItem_organizationId_productId_idx" ON "RecipeItem"("organizationId", "productId");
CREATE INDEX IF NOT EXISTS "RecipeItem_ingredientId_idx" ON "RecipeItem"("ingredientId");

CREATE INDEX IF NOT EXISTS "PurchaseInvoice_organizationId_purchasedAt_idx" ON "PurchaseInvoice"("organizationId", "purchasedAt");
CREATE INDEX IF NOT EXISTS "PurchaseInvoice_createdBy_idx" ON "PurchaseInvoice"("createdBy");

CREATE INDEX IF NOT EXISTS "PurchaseInvoiceItem_invoiceId_idx" ON "PurchaseInvoiceItem"("invoiceId");
CREATE INDEX IF NOT EXISTS "PurchaseInvoiceItem_ingredientId_idx" ON "PurchaseInvoiceItem"("ingredientId");

CREATE INDEX IF NOT EXISTS "StockMovement_organizationId_createdAt_idx" ON "StockMovement"("organizationId", "createdAt");
CREATE INDEX IF NOT EXISTS "StockMovement_organizationId_ingredientId_idx" ON "StockMovement"("organizationId", "ingredientId");
CREATE INDEX IF NOT EXISTS "StockMovement_orderId_idx" ON "StockMovement"("orderId");

CREATE INDEX IF NOT EXISTS "StaffAttendance_organizationId_userId_clockInAt_idx" ON "StaffAttendance"("organizationId", "userId", "clockInAt");
CREATE INDEX IF NOT EXISTS "StaffAttendance_shiftId_idx" ON "StaffAttendance"("shiftId");

CREATE INDEX IF NOT EXISTS "StaffAdjustment_organizationId_date_idx" ON "StaffAdjustment"("organizationId", "date");
CREATE INDEX IF NOT EXISTS "StaffAdjustment_organizationId_userId_idx" ON "StaffAdjustment"("organizationId", "userId");

-- Foreign Keys
ALTER TABLE "Ingredient" ADD CONSTRAINT "Ingredient_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "RecipeItem" ADD CONSTRAINT "RecipeItem_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RecipeItem" ADD CONSTRAINT "RecipeItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RecipeItem" ADD CONSTRAINT "RecipeItem_ingredientId_fkey" FOREIGN KEY ("ingredientId") REFERENCES "Ingredient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "PurchaseInvoice" ADD CONSTRAINT "PurchaseInvoice_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PurchaseInvoice" ADD CONSTRAINT "PurchaseInvoice_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "PurchaseInvoiceItem" ADD CONSTRAINT "PurchaseInvoiceItem_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "PurchaseInvoice"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PurchaseInvoiceItem" ADD CONSTRAINT "PurchaseInvoiceItem_ingredientId_fkey" FOREIGN KEY ("ingredientId") REFERENCES "Ingredient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_ingredientId_fkey" FOREIGN KEY ("ingredientId") REFERENCES "Ingredient"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_purchaseInvoiceId_fkey" FOREIGN KEY ("purchaseInvoiceId") REFERENCES "PurchaseInvoice"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "StaffAttendance" ADD CONSTRAINT "StaffAttendance_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StaffAttendance" ADD CONSTRAINT "StaffAttendance_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StaffAttendance" ADD CONSTRAINT "StaffAttendance_shiftId_fkey" FOREIGN KEY ("shiftId") REFERENCES "Shift"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "StaffAdjustment" ADD CONSTRAINT "StaffAdjustment_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StaffAdjustment" ADD CONSTRAINT "StaffAdjustment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StaffAdjustment" ADD CONSTRAINT "StaffAdjustment_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- RLS Lockdown for all Phase 3C tables
ALTER TABLE IF EXISTS "public"."Ingredient" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS "public"."RecipeItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS "public"."PurchaseInvoice" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS "public"."PurchaseInvoiceItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS "public"."StockMovement" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS "public"."StaffAttendance" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS "public"."StaffAdjustment" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA "public" FROM anon, authenticated;
