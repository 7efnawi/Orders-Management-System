# Phase 3B Implementation Plan — Webhooks Gateway (Inbound + Outbound)

> **Created:** 2026-12-17  
> **Parent Roadmap:** `docs/plans/2026-12-01-commercial-saas-master-plan.md`  
> **Status:** In Execution  

---

## 1. Skills Applied
- **Installed skills used:**
  - `writing-plans` — structured bite-sized execution plan before implementation
  - `api-and-interface-design` — contract-first error shapes, atomic idempotency, payload hash guard, pagination
  - `tdd` — vertical Red → Green slices across pure crypto/mapper/outbound libs and services
  - `e2e-testing-patterns` — end-to-end verification and regression safety
  - `multi-tenant-architecture` — strict `organizationId` isolation across webhook credentials, mappings, and logs

---

## 2. Database Schema & Tenant Isolation (`prisma/schema.prisma`)
- **New Enums (mirrored in `src/types/enums.ts` for browser safety):**
  - `WebhookDirection`: `INBOUND`, `OUTBOUND`
  - `WebhookStatus`: `RECEIVED`, `PROCESSED`, `DUPLICATE`, `FAILED`
- **New Models:**
  - `ChannelWebhookConfig`: Per-channel (`platformId @unique`) inbound API key hash (`apiKeyHash @unique`), masked `apiKeyPrefix`, `webhookSecret` for HMAC-SHA256, `defaultBrandId?`, `outboundUrl?`, `outboundEvents[]`, `autoConfirmInbound`, strictly scoped to `organizationId`.
  - `ProductChannelMapping`: Maps `(organizationId, platformId, externalSku)` → `productId` with optional `externalName` and soft-disable `isActive`.
  - `WebhookLog`: Full inbound/outbound ledger capturing `direction`, `eventType`, `channelKey`, `externalOrderId`, `idempotencyKey`, `requestHash`, `endpointUrl`, redacted `requestHeaders`, `payload`, `responseBody`, `httpStatus`, `status`, `errorCode`, `errorMessage`, `orderId`, `attemptCount`, `lastAttemptAt`, `replayedAt`.
- **Supabase RLS:** All 3 new tables have `ENABLE ROW LEVEL SECURITY` and `REVOKE ALL FROM anon, authenticated`.

---

## 3. Security, Idempotency & Payload Contracts (`src/lib/webhooks/*`)
1. **`src/lib/webhooks/crypto.ts`:**
   - Constant-time HMAC-SHA256 signature verification (`crypto.timingSafeEqual`) supporting optional `sha256=` prefix.
   - Secure API key (`ocs_wh_...`) & secret (`whsec_...`) generation, SHA-256 hashing (`hashApiKey`, `hashPayload`), and header sanitization.
2. **`src/lib/webhooks/mapper.ts`:**
   - Canonical order parser supporting standard/n8n/Make payloads AND Deliverect/Grubtech field aliases (`channelOrderDisplayId`, `phoneNumber`, `deliveryAddress`, `plu`/`externalSku`, `payment.type`).
   - Enforces the 100% Delivery Dark Kitchen invariant: rejects `PICKUP`, `TAKEAWAY`, `DINE_IN`, `SELF_COLLECT` with `UNSUPPORTED_ORDER_TYPE`.
3. **`src/lib/webhooks/outbound.ts`:**
   - SSRF protection (`isSafeOutboundUrl`) blocking metadata endpoints and non-HTTPS URLs in production.
   - Standardized payload builders for `ORDER_STATUS_CHANGED` and `ITEM_AVAILABILITY_CHANGED` (Auto-86ing).

---

## 4. Service & API Surface
- **Service (`src/services/webhooks.ts`) & Hooks (`src/services/orders.ts`, `src/services/menu.ts`):**
  - `ingestInboundOrderWebhook`: Authenticates tenant via `X-API-Key` or `org` + HMAC, enforces idempotency with payload hash mismatch detection (`422 IDEMPOTENCY_KEY_REUSED`), resolves Brand + SKU mappings (dead-lettering `UNMAPPED_SKU` into `WebhookLog` for 1-click replay), creates orders atomically through `createOrder`, optionally auto-confirms.
  - `replayWebhookLog`: Replays `FAILED` inbound orders (after SKU mapping fixes) or re-dispatches `FAILED` outbound callbacks with audit trail.
  - Outbound hooks automatically fire on `transitionOrderStatus` and `updateProduct` availability toggle (`isActive` change) without ever blocking or rolling back core DB writes.
- **API Routes:**
  - `POST /api/v1/webhooks/orders/[channelKey]` (public HMAC/API-Key gateway)
  - `GET /api/webhooks/configs`, `PUT /api/webhooks/configs/[platformId]`, `POST /api/webhooks/configs/[platformId]/rotate`, `POST /api/webhooks/configs/[platformId]/test`
  - `GET/POST /api/webhooks/mappings`, `DELETE /api/webhooks/mappings/[id]`
  - `GET /api/webhooks/logs`, `POST /api/webhooks/logs/[id]/replay`

---

## 5. Dashboard UI & i18n
- Route: `src/app/[locale]/(dashboard)/webhooks/page.tsx` (`OWNER`, `MANAGER`), linked from `DashboardHeader` overflow menu.
- Components (`src/components/webhooks/*`): `webhooks-client.tsx` (4 KPIs + 3 tabs), `channel-configs-tab.tsx`, `sku-mappings-tab.tsx`, `webhook-logs-tab.tsx` obeying `max-w-[1536px]`, `h-10` controls, `>=44px` touch targets, `table-fixed w-full`, `font-mono tabular-nums`, and symmetrical `ar.json`/`en.json` keys.

---

## 6. Verification Strategy
1. `npx prisma generate` & `npx prisma migrate deploy` + `npx prisma migrate status` against Supabase.
2. TDD suite `tests/helpers/phase3b-webhooks.test.ts` + `tests/helpers/phase3a-multitenant.test.ts`.
3. `npm run typecheck`, `npm run test:e2e` (246/246), targeted `npx eslint`, and `npm run build`.
4. Update `PROJECT_LOG.md` & `docs/plans/2026-12-01-commercial-saas-master-plan.md`, commit, and push to `origin/main`.
