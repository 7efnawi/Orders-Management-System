-- Phase 3A: Multi-Tenant Organization Isolation & Dynamic Brand/Platform Config
-- Zero-downtime backfill for existing single-tenant records into a default Organization.

CREATE TYPE "OrganizationPlan" AS ENUM ('FREE', 'PRO', 'ENTERPRISE');

CREATE TABLE IF NOT EXISTS "Organization" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "plan" "OrganizationPlan" NOT NULL DEFAULT 'FREE',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Organization_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "Organization_slug_key" ON "Organization"("slug");

-- Ensure default organization exists for backfill
INSERT INTO "Organization" ("id", "name", "slug", "plan", "isActive", "updatedAt")
VALUES ('00000000-0000-0000-0000-000000000001', 'Default Workspace', 'default', 'FREE', true, CURRENT_TIMESTAMP)
ON CONFLICT ("slug") DO NOTHING;

-- Add organizationId columns nullable first for safe backfill
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "organizationId" TEXT;
ALTER TABLE "Brand" ADD COLUMN IF NOT EXISTS "organizationId" TEXT;
ALTER TABLE "Brand" ADD COLUMN IF NOT EXISTS "hexColor" TEXT;
ALTER TABLE "Brand" ADD COLUMN IF NOT EXISTS "badgeLabel" TEXT;
ALTER TABLE "Brand" ADD COLUMN IF NOT EXISTS "isDefault" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "Platform" ADD COLUMN IF NOT EXISTS "organizationId" TEXT;
ALTER TABLE "Platform" ADD COLUMN IF NOT EXISTS "key" TEXT;
ALTER TABLE "Platform" ADD COLUMN IF NOT EXISTS "hexColor" TEXT;
ALTER TABLE "Platform" ADD COLUMN IF NOT EXISTS "commissionRate" DECIMAL(5,2) NOT NULL DEFAULT 0;
ALTER TABLE "Platform" ADD COLUMN IF NOT EXISTS "isDirect" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "DeliveryZone" ADD COLUMN IF NOT EXISTS "organizationId" TEXT;
ALTER TABLE "DeliveryDriver" ADD COLUMN IF NOT EXISTS "organizationId" TEXT;
ALTER TABLE "Category" ADD COLUMN IF NOT EXISTS "organizationId" TEXT;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "organizationId" TEXT;
ALTER TABLE "ExpenseType" ADD COLUMN IF NOT EXISTS "organizationId" TEXT;
ALTER TABLE "Customer" ADD COLUMN IF NOT EXISTS "organizationId" TEXT;

ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "organizationId" TEXT;
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "taxAmount" DECIMAL(10,2) NOT NULL DEFAULT 0;
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "platformCommission" DECIMAL(10,2) NOT NULL DEFAULT 0;

ALTER TABLE "Expense" ADD COLUMN IF NOT EXISTS "organizationId" TEXT;
ALTER TABLE "Shift" ADD COLUMN IF NOT EXISTS "organizationId" TEXT;
ALTER TABLE "DailyClosing" ADD COLUMN IF NOT EXISTS "organizationId" TEXT;
ALTER TABLE "AuditLog" ADD COLUMN IF NOT EXISTS "organizationId" TEXT;

ALTER TABLE "StoreSettings" ADD COLUMN IF NOT EXISTS "organizationId" TEXT;
ALTER TABLE "StoreSettings" ADD COLUMN IF NOT EXISTS "taxRate" DECIMAL(5,2) NOT NULL DEFAULT 0;
ALTER TABLE "StoreSettings" ADD COLUMN IF NOT EXISTS "currencyCode" TEXT NOT NULL DEFAULT 'EGP';
ALTER TABLE "StoreSettings" ADD COLUMN IF NOT EXISTS "defaultLocale" TEXT NOT NULL DEFAULT 'ar';
ALTER TABLE "StoreSettings" ADD COLUMN IF NOT EXISTS "industryPreset" TEXT NOT NULL DEFAULT 'general';

-- Backfill existing rows to default organization
UPDATE "User" SET "organizationId" = '00000000-0000-0000-0000-000000000001' WHERE "organizationId" IS NULL;
UPDATE "Brand" SET "organizationId" = '00000000-0000-0000-0000-000000000001' WHERE "organizationId" IS NULL;
UPDATE "Platform" SET "organizationId" = '00000000-0000-0000-0000-000000000001' WHERE "organizationId" IS NULL;
UPDATE "DeliveryZone" SET "organizationId" = '00000000-0000-0000-0000-000000000001' WHERE "organizationId" IS NULL;
UPDATE "DeliveryDriver" SET "organizationId" = '00000000-0000-0000-0000-000000000001' WHERE "organizationId" IS NULL;
UPDATE "Category" SET "organizationId" = '00000000-0000-0000-0000-000000000001' WHERE "organizationId" IS NULL;
UPDATE "Product" SET "organizationId" = '00000000-0000-0000-0000-000000000001' WHERE "organizationId" IS NULL;
UPDATE "ExpenseType" SET "organizationId" = '00000000-0000-0000-0000-000000000001' WHERE "organizationId" IS NULL;
UPDATE "Customer" SET "organizationId" = '00000000-0000-0000-0000-000000000001' WHERE "organizationId" IS NULL;
UPDATE "Order" SET "organizationId" = '00000000-0000-0000-0000-000000000001' WHERE "organizationId" IS NULL;
UPDATE "Expense" SET "organizationId" = '00000000-0000-0000-0000-000000000001' WHERE "organizationId" IS NULL;
UPDATE "Shift" SET "organizationId" = '00000000-0000-0000-0000-000000000001' WHERE "organizationId" IS NULL;
UPDATE "DailyClosing" SET "organizationId" = '00000000-0000-0000-0000-000000000001' WHERE "organizationId" IS NULL;
UPDATE "AuditLog" SET "organizationId" = '00000000-0000-0000-0000-000000000001' WHERE "organizationId" IS NULL;
UPDATE "StoreSettings" SET "organizationId" = '00000000-0000-0000-0000-000000000001' WHERE "organizationId" IS NULL;

-- Enforce NOT NULL
ALTER TABLE "User" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "Brand" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "Platform" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "DeliveryZone" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "DeliveryDriver" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "Category" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "Product" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "ExpenseType" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "Customer" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "Order" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "Expense" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "Shift" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "DailyClosing" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "AuditLog" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "StoreSettings" ALTER COLUMN "organizationId" SET NOT NULL;

-- Replace old global unique indexes with tenant-scoped unique indexes
DROP INDEX IF EXISTS "Brand_name_key";
DROP INDEX IF EXISTS "Platform_name_key";
DROP INDEX IF EXISTS "DeliveryZone_name_key";
DROP INDEX IF EXISTS "ExpenseType_name_key";
DROP INDEX IF EXISTS "Customer_phone_key";
DROP INDEX IF EXISTS "Order_orderNumber_key";

CREATE UNIQUE INDEX IF NOT EXISTS "Brand_organizationId_name_key" ON "Brand"("organizationId", "name");
CREATE UNIQUE INDEX IF NOT EXISTS "Platform_organizationId_name_key" ON "Platform"("organizationId", "name");
CREATE UNIQUE INDEX IF NOT EXISTS "Platform_organizationId_key_key" ON "Platform"("organizationId", "key");
CREATE UNIQUE INDEX IF NOT EXISTS "DeliveryZone_organizationId_name_key" ON "DeliveryZone"("organizationId", "name");
CREATE UNIQUE INDEX IF NOT EXISTS "ExpenseType_organizationId_name_key" ON "ExpenseType"("organizationId", "name");
CREATE UNIQUE INDEX IF NOT EXISTS "Customer_organizationId_phone_key" ON "Customer"("organizationId", "phone");
CREATE UNIQUE INDEX IF NOT EXISTS "Order_organizationId_orderNumber_key" ON "Order"("organizationId", "orderNumber");
CREATE UNIQUE INDEX IF NOT EXISTS "Order_organizationId_platformId_externalId_key" ON "Order"("organizationId", "platformId", "externalId");
CREATE UNIQUE INDEX IF NOT EXISTS "StoreSettings_organizationId_key" ON "StoreSettings"("organizationId");

-- Tenant indexes
CREATE INDEX IF NOT EXISTS "User_organizationId_idx" ON "User"("organizationId");
CREATE INDEX IF NOT EXISTS "Brand_organizationId_idx" ON "Brand"("organizationId");
CREATE INDEX IF NOT EXISTS "Platform_organizationId_idx" ON "Platform"("organizationId");
CREATE INDEX IF NOT EXISTS "DeliveryZone_organizationId_idx" ON "DeliveryZone"("organizationId");
CREATE INDEX IF NOT EXISTS "DeliveryDriver_organizationId_idx" ON "DeliveryDriver"("organizationId");
CREATE INDEX IF NOT EXISTS "Category_organizationId_idx" ON "Category"("organizationId");
CREATE INDEX IF NOT EXISTS "Product_organizationId_idx" ON "Product"("organizationId");
CREATE INDEX IF NOT EXISTS "ExpenseType_organizationId_idx" ON "ExpenseType"("organizationId");
CREATE INDEX IF NOT EXISTS "Customer_organizationId_idx" ON "Customer"("organizationId");
CREATE INDEX IF NOT EXISTS "Order_organizationId_status_idx" ON "Order"("organizationId", "status");
CREATE INDEX IF NOT EXISTS "Order_organizationId_createdAt_idx" ON "Order"("organizationId", "createdAt");
CREATE INDEX IF NOT EXISTS "Expense_organizationId_date_idx" ON "Expense"("organizationId", "date");
CREATE INDEX IF NOT EXISTS "Shift_organizationId_cashierId_idx" ON "Shift"("organizationId", "cashierId");
CREATE INDEX IF NOT EXISTS "DailyClosing_organizationId_date_idx" ON "DailyClosing"("organizationId", "date");
CREATE INDEX IF NOT EXISTS "AuditLog_organizationId_timestamp_idx" ON "AuditLog"("organizationId", "timestamp");

-- Foreign Keys to Organization
ALTER TABLE "User" ADD CONSTRAINT "User_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Brand" ADD CONSTRAINT "Brand_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Platform" ADD CONSTRAINT "Platform_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DeliveryZone" ADD CONSTRAINT "DeliveryZone_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DeliveryDriver" ADD CONSTRAINT "DeliveryDriver_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Category" ADD CONSTRAINT "Category_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Product" ADD CONSTRAINT "Product_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ExpenseType" ADD CONSTRAINT "ExpenseType_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Customer" ADD CONSTRAINT "Customer_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Order" ADD CONSTRAINT "Order_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Shift" ADD CONSTRAINT "Shift_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DailyClosing" ADD CONSTRAINT "DailyClosing_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StoreSettings" ADD CONSTRAINT "StoreSettings_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- RLS Lockdown for new Organization and StoreSettings tables
ALTER TABLE IF EXISTS "public"."Organization" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS "public"."StoreSettings" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA "public" FROM anon, authenticated;
