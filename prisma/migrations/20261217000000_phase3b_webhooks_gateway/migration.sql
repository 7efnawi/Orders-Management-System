-- Phase 3B: Webhooks Gateway (Channel Configs, SKU Mappings, Webhook Logs)

DO $$ BEGIN
    CREATE TYPE "WebhookDirection" AS ENUM ('INBOUND', 'OUTBOUND');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "WebhookStatus" AS ENUM ('RECEIVED', 'PROCESSED', 'DUPLICATE', 'FAILED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS "ChannelWebhookConfig" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "platformId" TEXT NOT NULL,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "webhookSecret" TEXT NOT NULL,
    "apiKeyHash" TEXT NOT NULL,
    "apiKeyPrefix" TEXT NOT NULL,
    "defaultBrandId" TEXT,
    "outboundUrl" TEXT,
    "outboundEvents" TEXT[] DEFAULT ARRAY['ORDER_STATUS_CHANGED', 'ITEM_AVAILABILITY_CHANGED']::TEXT[],
    "autoConfirmInbound" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChannelWebhookConfig_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "ProductChannelMapping" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "platformId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "externalSku" TEXT NOT NULL,
    "externalName" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProductChannelMapping_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "WebhookLog" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "platformId" TEXT,
    "direction" "WebhookDirection" NOT NULL,
    "eventType" TEXT NOT NULL,
    "channelKey" TEXT,
    "externalOrderId" TEXT,
    "idempotencyKey" TEXT,
    "requestHash" TEXT,
    "endpointUrl" TEXT,
    "requestHeaders" JSONB,
    "payload" JSONB NOT NULL,
    "responseBody" JSONB,
    "httpStatus" INTEGER,
    "status" "WebhookStatus" NOT NULL DEFAULT 'RECEIVED',
    "errorCode" TEXT,
    "errorMessage" TEXT,
    "orderId" TEXT,
    "attemptCount" INTEGER NOT NULL DEFAULT 1,
    "lastAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "replayedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WebhookLog_pkey" PRIMARY KEY ("id")
);

-- Unique Constraints & Indexes
CREATE UNIQUE INDEX IF NOT EXISTS "ChannelWebhookConfig_platformId_key" ON "ChannelWebhookConfig"("platformId");
CREATE UNIQUE INDEX IF NOT EXISTS "ChannelWebhookConfig_apiKeyHash_key" ON "ChannelWebhookConfig"("apiKeyHash");
CREATE INDEX IF NOT EXISTS "ChannelWebhookConfig_organizationId_idx" ON "ChannelWebhookConfig"("organizationId");

CREATE UNIQUE INDEX IF NOT EXISTS "ProductChannelMapping_organizationId_platformId_externalSku_key" ON "ProductChannelMapping"("organizationId", "platformId", "externalSku");
CREATE INDEX IF NOT EXISTS "ProductChannelMapping_organizationId_productId_idx" ON "ProductChannelMapping"("organizationId", "productId");
CREATE INDEX IF NOT EXISTS "ProductChannelMapping_platformId_idx" ON "ProductChannelMapping"("platformId");

CREATE INDEX IF NOT EXISTS "WebhookLog_organizationId_createdAt_idx" ON "WebhookLog"("organizationId", "createdAt");
CREATE INDEX IF NOT EXISTS "WebhookLog_organizationId_direction_status_idx" ON "WebhookLog"("organizationId", "direction", "status");
CREATE INDEX IF NOT EXISTS "WebhookLog_organizationId_platformId_externalOrderId_idx" ON "WebhookLog"("organizationId", "platformId", "externalOrderId");
CREATE INDEX IF NOT EXISTS "WebhookLog_orderId_idx" ON "WebhookLog"("orderId");

-- Foreign Keys
ALTER TABLE "ChannelWebhookConfig" ADD CONSTRAINT "ChannelWebhookConfig_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ChannelWebhookConfig" ADD CONSTRAINT "ChannelWebhookConfig_platformId_fkey" FOREIGN KEY ("platformId") REFERENCES "Platform"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ChannelWebhookConfig" ADD CONSTRAINT "ChannelWebhookConfig_defaultBrandId_fkey" FOREIGN KEY ("defaultBrandId") REFERENCES "Brand"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "ProductChannelMapping" ADD CONSTRAINT "ProductChannelMapping_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProductChannelMapping" ADD CONSTRAINT "ProductChannelMapping_platformId_fkey" FOREIGN KEY ("platformId") REFERENCES "Platform"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProductChannelMapping" ADD CONSTRAINT "ProductChannelMapping_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "WebhookLog" ADD CONSTRAINT "WebhookLog_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WebhookLog" ADD CONSTRAINT "WebhookLog_platformId_fkey" FOREIGN KEY ("platformId") REFERENCES "Platform"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "WebhookLog" ADD CONSTRAINT "WebhookLog_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- RLS Lockdown for Webhook tables
ALTER TABLE IF EXISTS "public"."ChannelWebhookConfig" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS "public"."ProductChannelMapping" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS "public"."WebhookLog" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA "public" FROM anon, authenticated;
