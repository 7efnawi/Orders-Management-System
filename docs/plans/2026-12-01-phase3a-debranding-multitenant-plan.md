# Phase 3A: De-branding, Dynamic Channels & Multi-Tenant Foundation — Implementation Plan

> **For agentic workers:** Follow Task 1 → Task 5 sequentially using TDD (Red → Green → Refactor) and run all verification gates before closing Phase 3A.

**Goal:** Transform the codebase from a single-tenant sushi dark-kitchen app into a white-label, multi-tenant (`Organization`-isolated) commercial system with DB-driven brands, dynamic sales channels (with commission rates), dynamic tax/currency calculations, and zero hardcoded sushi copy.

**Architecture:** Introduce an `Organization` root entity and propagate `organizationId` through `SessionUser` (`src/lib/auth.ts`) into every service in `src/services/`. Replace hardcoded `BRAND_TOKENS`, `PLATFORM_TOKENS`, and `STANDARD_PLATFORMS` with database-driven configuration (`Brand`, `Platform`, `StoreSettings`) backed by deterministic visual fallbacks. Upgrade order and report engines to calculate per-order `taxAmount` and `platformCommission` so owners see true Net Profit.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Prisma 7 (`@prisma/adapter-pg`), Supabase PostgreSQL, Zod, `next-intl` (AR RTL / EN LTR), `tsx` test runner.

**Master Plan:** `docs/plans/2026-12-01-commercial-saas-master-plan.md`

---

## Skills Used in Phase 3A
- **Installed (existing):** `domain-modeling`, `codebase-design`, `writing-plans`, `executing-plans`, `tdd`, `e2e-testing-patterns`
- **Searched & Newly Installed for Phase 3A:**
  - `mblode/agent-skills@multi-tenant-architecture` (installed globally to `~/.agents/skills/multi-tenant-architecture`) — tenant isolation, `organizationId` predicate enforcement, RLS defense-in-depth, and context propagation.
  - `prisma/skills@prisma-postgres` (installed globally to `~/.agents/skills/prisma-postgres`) — Prisma 7 + PostgreSQL indexing, migrations, and transaction safety.

## Global Constraints
- Every schema or architectural change must be recorded immediately in `PROJECT_LOG.md`.
- Business calculations belong strictly in `src/lib/`; database writes belong strictly in `src/services/` inside transactions with `audit()`.
- All UI text must be symmetrically translated in `src/messages/ar.json` and `src/messages/en.json`.
- Zero-drift shift closing reconciliation (`netCash = totalCash - totalExpenses`) and no-hard-delete invariants must remain intact.
- Cross-tenant data access must fail closed (`FORBIDDEN` / `NOT_FOUND`).
- `npm run typecheck`, `npm run lint`, `npm run test:e2e`, and `npm run build` must all pass.

## Agreed Test Seams (TDD)
1. **Auth & Tenant Context Seam (`src/lib/auth.ts`, `src/services/organization.ts`, `src/services/users.ts`):** Bootstrap creates a default `Organization` + `StoreSettings`; every `SessionUser` carries `organizationId`; `assertTenantScope()` rejects mismatched tenants.
2. **Service Tenant Isolation Seam (`src/services/*.ts`):** Creating, listing, updating, or transitioning orders, menus, customers, expenses, drivers, zones, shifts, and settings strictly isolates records by `organizationId`.
3. **Pure Financial & Visual Token Seam (`src/lib/orderStateMachine.ts`, `src/lib/reports.ts`, `src/lib/visualTokens.ts`):** Tax rate, platform commission (`(subtotal - discount) * commissionRate / 100`), net profit after commissions, and DB-first + deterministic visual token resolution work cleanly for arbitrary brands/channels.
4. **Lookups & De-branding Seam (`src/services/lookups.ts`, `src/lib/exportExcel.ts`, `src/lib/printReport.ts`, `src/lib/whatsapp.ts`, `src/messages/*.json`):** Custom platforms are never deactivated; non-sushi stores render zero sushi copy.

---

### Task 1: Multi-Tenant & Dynamic Configuration Schema

**Files:**
- Modify: `prisma/schema.prisma`
- Modify: `src/types/enums.ts`
- Create: `prisma/migrations/20261201000000_phase3a_debranding_multitenant/migration.sql`

**Steps:**
- [ ] **Step 1:** Add `OrganizationPlan` (`FREE`, `PRO`, `ENTERPRISE`) to `prisma/schema.prisma` and `src/types/enums.ts`.
- [ ] **Step 2:** Add `Organization` model and add `organizationId` (with relation and `@@index([organizationId])`) to `User`, `Brand`, `Platform`, `DeliveryZone`, `DeliveryDriver`, `Category`, `Product`, `ExpenseType`, `Customer`, `Order`, `Expense`, `Shift`, `DailyClosing`, `AuditLog`, and `StoreSettings`.
- [ ] **Step 3:** Scope unique constraints by `organizationId` (`Brand`, `Platform`, `DeliveryZone`, `ExpenseType`, `Customer`, `Order.orderNumber`), add `Platform` (`key`, `hexColor`, `commissionRate`, `isDirect`), `Brand` (`hexColor`, `badgeLabel`, `isDefault`), `Order` (`taxAmount`, `platformCommission`, `@@unique([organizationId, platformId, externalId])`), and `StoreSettings` (`organizationId @unique`, `taxRate`, `currencyCode`, `defaultLocale`, `industryPreset`).
- [ ] **Step 4:** Write SQL migration `prisma/migrations/20261201000000_phase3a_debranding_multitenant/migration.sql` that safely seeds/backfills a default `Organization` for existing rows before enforcing `NOT NULL` and enables RLS deny-all on `Organization`.
- [ ] **Step 5:** Run `npx prisma generate` and verify schema validity.

---

### Task 2: Tenant Context Authority, Auth & Organization Service

**Files:**
- Modify: `src/lib/auth.ts`
- Modify: `src/lib/api.ts`
- Create: `src/services/organization.ts`
- Modify: `src/services/users.ts`
- Create: `src/app/api/organizations/route.ts`
- Modify: `src/app/api/users/route.ts` & `src/app/api/users/[id]/route.ts`

**Interfaces:**
- `SessionUser`: `{ id: string; email: string; name: string; role: Role; organizationId: string }`
- `assertTenantScope(entityOrgId: string, actorOrgId: string): void`
- `ensureDefaultOrganization(tx?: Prisma.TransactionClient): Promise<Organization>`
- `registerOrganization(input: RegisterOrganizationInput)`

**Steps:**
- [ ] **Step 1 (Red):** Write unit test in `tests/helpers/phase3a-multitenant.test.ts` testing `assertTenantScope` and `SessionUser.organizationId` contract.
- [ ] **Step 2 (Green):** Implement `organizationId` in `SessionUser`, `assertTenantScope`, `src/services/organization.ts`, and update `ensureLocalUser` + `listUsers` + `createUser` + `updateUser` + `deleteUser` to scope by `organizationId`.
- [ ] **Step 3:** Add `/api/organizations` (`GET` current org, `POST` create workspace for logged-in owner/onboarding).
- [ ] **Step 4:** Re-run tests & `npm run typecheck`.

---

### Task 3: Full Tenant Scoping Across Services, API Routes & Server Pages

**Files:**
- Modify: `src/services/storeSettings.ts`
- Modify: `src/services/lookups.ts`
- Modify: `src/services/menu.ts`
- Modify: `src/services/orders.ts`
- Modify: `src/services/customers.ts`
- Modify: `src/services/delivery.ts`
- Modify: `src/services/expenses.ts`
- Modify: `src/services/closing.ts`
- Modify: `src/services/reports.ts`
- Modify: `src/services/audit.ts`
- Create: `src/app/api/menu/brands/[id]/route.ts`, `src/app/api/lookups/platforms/route.ts`, `src/app/api/lookups/platforms/[id]/route.ts`
- Modify: All `src/app/api/**` routes & `src/app/[locale]/**` Server Component pages to pass `user.organizationId`.

**Steps:**
- [ ] **Step 1 (Red):** Add tests verifying `listPlatforms(orgId)` preserves custom platforms (no auto-deactivation of non-standard platforms!) and seeds starter channels only when `count === 0`.
- [ ] **Step 2 (Green):** Refactor `src/services/lookups.ts`, `src/services/storeSettings.ts`, `src/services/menu.ts` (including brand updates & tenant-scoped category/product ownership checks).
- [ ] **Step 3:** Refactor `src/services/orders.ts` (`generateOrderNumber` per-tenant advisory lock + `organizationId` scoping on products, drivers, zones, customer, order, transition, discount, cancel), `customers.ts`, `delivery.ts`, `expenses.ts`, `closing.ts`, `reports.ts`, `audit.ts`.
- [ ] **Step 4:** Update all API routes and Server Pages (`src/app/**`) to forward `user.organizationId`, plus add Brand PATCH and Platform POST/PATCH endpoints.
- [ ] **Step 5:** Update existing `scripts/verify-*.ts` or keep clean default/helper `organizationId` signatures so all scripts stay type-safe.

---

### Task 4: De-branding, Dynamic Visual Tokens, Tax & Platform Commission Profit Engine

**Files:**
- Modify: `src/lib/visualTokens.ts`, `src/components/ui/brand-badge.tsx`, `src/components/ui/platform-badge.tsx`, `src/components/ui/platform-logo.tsx`
- Modify: `src/lib/orderStateMachine.ts`, `src/lib/reports.ts`
- Modify: `src/lib/exportExcel.ts`, `src/lib/reportsExcel.ts`, `src/lib/customersExcel.ts`, `src/lib/printReport.ts`, `src/lib/whatsapp.ts`
- Modify: `src/components/dashboard/manager-dashboard.tsx`, `src/components/dashboard/owner-dashboard.tsx`, `src/components/reports/reports-client.tsx`, `src/components/reports/reports-print-modal.tsx`, `src/components/reports/reports-kpi-grid.tsx`, `src/components/orders/order-form.tsx`, `src/components/orders/receipt-ticket-preview.tsx`
- Modify: `src/messages/ar.json`, `src/messages/en.json`

**Steps:**
- [ ] **Step 1 (Red):** Write TDD tests for:
  - `calculateOrderTotals` with `taxRate` and `calculatePlatformCommission`
  - `calculateSalesSummary` & `groupSalesByPlatformBrand` supporting arbitrary custom brands/platforms and computing `totalCommissions`, `totalTax`, and `netProfit` (`netRevenue - totalCommissions - totalExpenses`)
  - `getBrandToken` & `getPlatformToken` resolving DB-stored `hexColor`/`badgeLabel` first, then known presets, then deterministic hash palette without sushi-only defaults.
- [ ] **Step 2 (Green):** Implement pure engine updates in `orderStateMachine.ts`, `reports.ts`, `visualTokens.ts`, and wire `taxAmount` + `platformCommission` calculation inside `src/services/orders.ts`.
- [ ] **Step 3:** De-brand all UI components, WhatsApp message formatter, printable report HTML, Excel workbooks (accepting `storeName` / `currency` options instead of hardcoded "Sushi Flower" / "ج.م"), and symmetrically update `ar.json` & `en.json`.
- [ ] **Step 4:** Update E2E test fixtures/assertions in `tests/e2e/` that explicitly checked old hardcoded Sushi Flower/Kanji literals while keeping all domain & financial assertions strict.

---

### Task 5: Dynamic Channels & Brands Management UI, Multi-Industry Seed & Verification Gates

**Files:**
- Modify: `src/components/settings/settings-form.tsx` (Tax Rate %, Currency Code, Industry Preset, Dynamic Brands & Channels management cards)
- Modify: `src/components/menu/menu-client.tsx` (brand color/badge display)
- Create: `prisma/seed.ts` (generic multi-industry demo seeder: Cloud Kitchen, Burger & Grill, Cafe)
- Create: `tests/helpers/phase3a-multitenant.test.ts`
- Modify: `PROJECT_LOG.md`

**Steps:**
- [ ] **Step 1:** Extend `SettingsForm` and `/settings` page with Tax Rate %, Currency Code, Brand customization (create/edit name, hex color, badge label), and Sales Channels management (create/edit/toggle channel name, key, commission %, hex color).
- [ ] **Step 2:** Create `prisma/seed.ts` with idempotent generic multi-industry seeding.
- [ ] **Step 3:** Update `PROJECT_LOG.md` with complete Phase 3A ADR documentation.
- [ ] **Step 4:** Run full verification suite:
  - `npx prisma generate`
  - `npx tsx tests/helpers/phase3a-multitenant.test.ts`
  - `npm run typecheck`
  - `npm run lint`
  - `npm run test:e2e`
  - `npm run build`
