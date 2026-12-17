# Commercial SaaS & Enterprise Operations — Master Plan

> **Created:** 2026-12-01  
> **Project:** Order Control System (Next.js 16 + React 19 + Prisma 7 + Supabase PostgreSQL)  
> **Purpose:** Transform the system from a single-kitchen sushi operations tool into a commercial, multi-tenant, webhook-ready, inventory-integrated SaaS product for Egypt & GCC restaurants and cloud kitchens.

---

## 0. Current Baseline (Already Built — Do Not Rebuild)

Before adding new capabilities, note what is already implemented and verified in the codebase:
- **Core OMS & Financial Engine:** Multi-brand/multi-platform order lifecycle (`src/lib/orderStateMachine.ts`), advisory locking for peak concurrency, shift cash reconciliation (`src/services/closing.ts`), expenses, reports + RTL `.xlsx` export, immutable `AuditLog` (`src/lib/audit.ts`), Customer CRM with RFM segmentation.
- **Phase 2A (Store Settings):** `StoreSettings` model in `prisma/schema.prisma`, `src/services/storeSettings.ts`, `/settings` route.
- **Phase 2B (Thermal Printing & WhatsApp):** Dual 80mm thermal printing (Customer Receipt + KOT) and 1-click WhatsApp dispatch (`src/lib/whatsapp.ts`).
- **Phase 2C (KDS & Kitchen Role):** Dedicated `/kitchen` display route, `Role.KITCHEN`, and Web Audio chime alerts (`src/lib/audioAlert.ts`).

---

## 1. Master Execution Roadmap (4 Phases — 4 Weeks)

| Phase | Name | Target Week | Core Deliverable | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Phase 3A** | **De-branding & Multi-Tenant Foundation** | Week 1 | Tenant isolation (`Organization`), dynamic brand/channel tokens & commissions, dynamic tax/currency engine, non-sushi generic seed | Completed |
| **Phase 3B** | **Webhooks Gateway (Inbound + Outbound)** | Week 2 | HMAC-SHA256 & API Key auth, idempotent `POST /api/v1/webhooks/orders/:channelKey`, SKU mapper, Webhook Logs & Replay UI, Outbound status & Auto-86ing hooks | Completed |
| **Phase 3C** | **Inventory, Recipe BOM & Staff Ops** | Week 3 | Raw ingredients & UOM conversion, Recipe BOM auto-deduction & real-time COGS, Purchase invoices (weighted-avg cost), Stocktake/Wastage, Staff clock-in/out, custom permissions & payroll adjustments | Completed |
| **Phase 3D** | **Commercial Launch & GTM Assets** | Week 4 | Multi-industry Live Demo seed (Burger/Cafe + Cloud Kitchen), Landing Page, 90-second demo script, Egypt/GCC B2B outreach kit | Completed |

---

## 2. Detailed Phase Breakdown (What, How, When, Skills)

### Phase 3A — De-branding, Dynamic Channels & Multi-Tenant Foundation (Week 1)
- **What:**
  1. Introduce `Organization` (Tenant) model and `organizationId` scoping across operational & lookup tables (`User`, `Brand`, `Platform`, `Category`, `Product`, `Customer`, `Order`, `Expense`, `Shift`, `StoreSettings`, `AuditLog`).
  2. Remove hardcoded sushi brand/platform assumptions from `src/lib/visualTokens.ts` and move visual styling (`hexColor`, `badgeLabel`, `icon`) + financial config (`commissionRate`, `externalKey`) into `Brand` and `Platform` database tables.
  3. Add dynamic tax rate (`taxRate`) and currency formatting (`currencyCode`, `currencySymbol`) from `StoreSettings` / `Organization` into order & profit calculations (`src/lib/closing.ts`, `src/lib/reports.ts`, `src/services/orders.ts`), including net profit after platform commission.
  4. Replace sushi-specific default seed data with configurable industry presets.
- **How:**
  - Update `prisma/schema.prisma` + run `npx prisma migrate dev`.
  - Create tenant context resolver in `src/lib/auth.ts` (`requireTenantUser()`) so every service in `src/services/` enforces `organizationId` filtering.
  - Refactor `src/lib/visualTokens.ts` into a generic fallback palette helper that reads DB-stored brand/channel tokens first.
  - Update Reports & Closing UI to show **Net Profit after Platform Commission**.
  - Verify with `npm run typecheck`, `npm run test:e2e`, and tenant-isolation security tests.
- **Skills Needed:**
  - *Installed:* `domain-modeling`, `codebase-design`, `writing-plans`, `executing-plans`, `tdd`
  - *To Search & Install before execution:* `mblode/agent-skills@multi-tenant-architecture` (`npx skills add mblode/agent-skills@multi-tenant-architecture -g -y`)

---

### Phase 3B — Webhooks Gateway: Inbound & Outbound (Week 2)
- **What:**
  1. **Inbound Order Gateway:** `POST /api/v1/webhooks/orders/[channelKey]` for aggregators (Deliverect, Grubtech, UrbanPiper), automation tools (n8n, Make), and custom storefronts/bots.
  2. **Security & Idempotency:** Per-channel `webhookSecret` (HMAC-SHA256 signature verification) + `X-API-Key`, and strict uniqueness on `(organizationId, platformId, externalId)` to prevent duplicate orders on retries.
  3. **Canonical Payload Mapper & SKU Mapping:** Add `externalSku` / `ProductChannelMapping` so incoming items map reliably to internal `Product` records.
  4. **Webhook Logs & Replay UI:** `WebhookLog` model + `/webhooks` (or `/settings/webhooks`) dashboard showing payload, HTTP status, error reason, and 1-click **Replay** after fixing an unmapped SKU.
  5. **Outbound Webhooks:** Trigger `POST` callbacks to configured `webhookCallbackUrl` when order status changes (`CONFIRMED` -> `PREPARING` -> `READY` -> `CANCELLED`) or when an item is marked unavailable (**Auto-86ing**).
- **How:**
  - Define strict Zod schemas and canonical order adapter in `src/lib/webhooks/`.
  - Route incoming canonical orders through `src/services/orders.ts` (`createOrder`) inside a Prisma transaction so advisory locks, inventory deduction (in Phase 3C), and `AuditLog` all fire uniformly.
  - Build a retryable `WebhookLog` service (`src/services/webhooks.ts`) with exponential backoff for outbound dispatches.
  - Test end-to-end with simulated Deliverect/n8n payloads and adversarial replay/tampered-signature tests.
- **Skills Needed:**
  - *Installed:* `api-and-interface-design`, `tdd`, `e2e-testing-patterns`, `writing-plans`, `executing-plans`
  - *To Search & Install before execution:* Search `skills.sh` for `webhook` / `idempotency` best practices if needed.

---

### Phase 3C — Inventory, Recipe BOM, COGS & Staff Operations (Week 3)
- **What:**
  1. **Raw Ingredients & UOM:** `Ingredient` model with purchase unit (kg/box) vs. consumption unit (g/ml/pcs), conversion factor, `currentStock`, `reorderLevel`, and `averageCost`.
  2. **Recipe BOM & Auto-Deduction:** `RecipeItem` linking `Product` -> `Ingredient` quantities. Creating/confirming an order automatically deducts stock and snapshots **COGS (Cost of Goods Sold)** on `OrderItem` / `Order`.
  3. **Purchase Invoices & Wastage:** `PurchaseInvoice` (updates weighted-average `averageCost` automatically — critical for weekly price inflation in Egypt) and `StockMovement` (Purchase, Sale Deduction, Wastage, Stocktake Adjustment).
  4. **Low-Stock Alerts & Auto-86ing:** Automatically flag products as out-of-stock when required ingredients hit zero and fire outbound 86-webhook.
  5. **Staff Ops & Custom Permissions:** Granular permission flags (`UserPermission` or JSON role matrix), Staff `Attendance` (Clock-in / Clock-out tied to `Shift`), `StaffAdjustment` (advances, bonuses, deductions), and monthly payroll summary Excel export.
- **How:**
  - Model `Ingredient`, `RecipeItem`, `PurchaseInvoice`, `StockMovement`, `Attendance`, `StaffAdjustment` in `prisma/schema.prisma`.
  - Pure cost & UOM math in `src/lib/inventory.ts` and `src/lib/payroll.ts`; transactional stock ledger writes in `src/services/inventory.ts` and `src/services/staff.ts`.
  - Build `/inventory` and `/staff` (extending `/users`) UI pages with RTL `.xlsx` exports and symmetrical `ar.json`/`en.json` keys.
- **Skills Needed:**
  - *Installed:* `domain-modeling`, `tdd`, `frontend-ui-engineering`, `writing-plans`, `executing-plans`
  - *To Search & Install before execution:* Search `skills.sh` for `postgres` / `prisma` inventory ledger patterns (`supabase-postgres-best-practices` if available).

---

### Phase 3D — Commercial Launch & GTM Assets (Week 4)
- **What:**
  1. **Multi-Industry Live Demo:** Seed script generating a realistic Burger/Cafe & Multi-Brand Cloud Kitchen workspace (no sushi-only copy).
  2. **Commercial Landing Page:** High-converting bilingual (AR/EN) landing page highlighting the core wedge: *Zero-hardware Cloud Kitchen Cockpit + Real-time Recipe COGS & Platform Profit + Webhook Ready*.
  3. **Sales & Outreach Kit:** 90-second product demo script, Egypt/GCC pricing tiers (Pilot offer for first 3 customers), and LinkedIn/Agency partnership outreach templates.
- **How:**
  - Build `/demo` or public landing route `/` (separated cleanly from authenticated `/(dashboard)` routes).
  - Prepare seed script `prisma/seed-demo.ts` and verify clean deployment on Vercel + Supabase.
- **Skills Needed:**
  - *Installed:* `frontend-design`, `frontend-ui-engineering`, `linkedin-automation`, `linkedin-profile-optimizer`
  - *To Search & Install before execution:* `101-skills/superpowers@landing-page-design`, `coreyhaines31/marketingskills@offers`, `coreyhaines31/marketingskills@marketing-ideas`.

---

## 3. Scope Guardrails (Explicitly Deferred)
- **No direct Talabat/Jahez/HungerStation proprietary API integrations** in Phase 3 (handled via Phase 3B Webhook Gateway + Deliverect/Grubtech/n8n).
- **No automated SaaS billing gateway (Stripe/Paymob)** until after the first 5–10 paying pilot clients (manual bank/InstaPay activation).
- **No full double-entry accounting GL** (focus on operational COGS, net profit per channel, and accountant-ready `.xlsx` exports).
- **No native iOS/Android apps** (responsive web / PWA covers tablets and desktops).

---

## 4. Per-Phase Execution Protocol
When starting any phase above:
1. Check and install the phase's required external skills from `skills.sh`.
2. Write the detailed bite-sized implementation plan (`docs/plans/YYYY-MM-DD-phase3X-<name>.md`) using `writing-plans`.
3. Execute task-by-task using `tdd` + `executing-plans`, updating `PROJECT_LOG.md` in the same commit for any schema/architecture change.
4. Run mandatory verification gates (`npm run typecheck`, `npm run lint`, `npm run test:e2e`, `npm run build`) before moving to the next phase.
