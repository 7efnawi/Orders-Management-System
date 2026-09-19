# Phase 2A: Store Profile, White-Labeling & Settings Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Enable commercial turnkey customization by introducing a centralized `StoreSettings` model and an executive `/settings` dashboard UI allowing restaurant owners and managers to customize store identity, logos, tax details, currency, receipt text, and brand operations.

**Architecture:** Add `StoreSettings` to Prisma with a singleton pattern (`id = "default"`), encapsulate database access in `src/services/storeSettings.ts` with atomic audit logging, expose secured API routes (`GET /api/settings`, `PATCH /api/settings`) guarded by `requireApiRole("OWNER", "MANAGER")`, and build a unified settings interface in `src/app/[locale]/(dashboard)/settings/page.tsx` adhering to the system container layout and bilingual i18n invariants.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Prisma 7, Supabase Postgres, Zod, Sonner (toast).

**Spec:** `docs/specs/2026-08-25-data-model-design.md`, `docs/ARCHITECTURE.md`

## Global Constraints
- `PROJECT_LOG.md` must be updated in the same commit with every architectural change.
- No business or database logic inside UI components; all writes must route through `src/services/`.
- Every audit log entry must be created inside the same Prisma transaction.
- Symmetrical translations in both `src/messages/ar.json` and `src/messages/en.json` (no missing keys).
- Page containers must strictly follow standard: `mx-auto w-full max-w-[1440px] flex flex-col gap-6 p-4 sm:p-6 lg:p-8`.
- Form inputs, buttons, and selects must align to `h-10` height.
- `npm run typecheck` (`tsc --noEmit`) must pass with 0 errors.

---

### Task 1: Database Schema Expansion & StoreSettings Model

**Files:**
- Modify: `prisma/schema.prisma`
- Modify: `PROJECT_LOG.md`

**Interfaces:**
- Consumes: Prisma schema models
- Produces: `StoreSettings` model with fields:
  ```prisma
  model StoreSettings {
    id             String   @id @default("default")
    storeName      String   @default("Order Control System")
    logoUrl        String?
    phone          String?
    address        String?
    taxNumber      String?
    receiptHeader  String?
    receiptFooter  String?  @default("شكراً لتعاملكم معنا")
    currency       String   @default("ج.م")
    allowTakeaway  Boolean  @default(true)
    soundAlerts    Boolean  @default(true)
    updatedAt      DateTime @updatedAt
  }
  ```

- [ ] **Step 1: Add `StoreSettings` model to `prisma/schema.prisma`**
- [ ] **Step 2: Apply migration or push to Postgres via `npx prisma db push` or `prisma migrate dev`**
- [ ] **Step 3: Run `npx prisma generate` to update client types**
- [ ] **Step 4: Update `PROJECT_LOG.md` with schema update record**

---

### Task 2: Service Layer & Atomic Audit Trail (`src/services/storeSettings.ts`)

**Files:**
- Create: `src/services/storeSettings.ts`
- Modify: `src/services/audit.ts` (if needed)

**Interfaces:**
- Consumes: `prisma` from `@/lib/prisma`, `createAuditLog` from `@/lib/audit`
- Produces:
  - `getStoreSettings(): Promise<StoreSettings>`
  - `updateStoreSettings(userId: string, data: UpdateStoreSettingsInput): Promise<StoreSettings>`

- [ ] **Step 1: Write `src/services/storeSettings.ts` with fallback initialization if default row does not exist**
- [ ] **Step 2: Implement atomic transaction updating settings and recording `AuditAction.UPDATE` with old and new values**
- [ ] **Step 3: Verify TypeScript typing passes cleanly**

---

### Task 3: API Layer (`src/app/api/settings/route.ts`)

**Files:**
- Create: `src/app/api/settings/route.ts`

**Interfaces:**
- Consumes: `requireApiRole` from `@/lib/auth`, `getStoreSettings` & `updateStoreSettings` from `@/services/storeSettings`
- Produces:
  - `GET /api/settings`: Returns current store settings (accessible to all authenticated staff)
  - `PATCH /api/settings`: Validates body using Zod and updates settings (restricted to `OWNER` & `MANAGER`)

- [ ] **Step 1: Define Zod validation schema for settings update**
- [ ] **Step 2: Implement `GET` handler returning `{ success: true, settings }`**
- [ ] **Step 3: Implement `PATCH` handler enforcing `requireApiRole("OWNER", "MANAGER")`**
- [ ] **Step 4: Verify proper error response formatting `{ code, message }`**

---

### Task 4: UI Implementation & Settings Dashboard (`/settings`)

**Files:**
- Create: `src/app/[locale]/(dashboard)/settings/page.tsx`
- Create: `src/components/settings/settings-form.tsx`
- Modify: `src/components/layout/dashboard-header.tsx`
- Modify: `src/messages/ar.json` & `src/messages/en.json`

**Interfaces:**
- Consumes: `getStoreSettings` from `@/services/storeSettings`, `requirePageUser` from `@/lib/auth`
- Produces:
  - Accessible route `/[locale]/settings` for `OWNER` and `MANAGER`
  - Visual settings form with live receipt preview (Card mockup showing store name, logo, phone, header/footer)
  - Navigation link in `dashboard-header.tsx` with `Settings` icon

- [ ] **Step 1: Add symmetrical i18n keys for "settings" in `ar.json` and `en.json`**
- [ ] **Step 2: Build `settings-form.tsx` with tabs/cards for General Profile, Receipt Customization, and Operations**
- [ ] **Step 3: Build Server Component `src/app/[locale]/(dashboard)/settings/page.tsx` with permission check**
- [ ] **Step 4: Add `Settings` navigation item to `dashboard-header.tsx` visible only to Owner and Manager**

---

### Task 5: Dynamic Receipt Integration

**Files:**
- Modify: `src/components/orders/receipt-ticket-preview.tsx`
- Modify: `src/services/orders.ts` (pass store settings or fetch as needed)

**Interfaces:**
- Consumes: Dynamic `StoreSettings`
- Produces: Receipts rendering the dynamic store name, phone, address, tax number, currency, and custom footer note

- [ ] **Step 1: Bind `ReceiptTicketPreview` to accept optional `storeSettings` or dynamic store values**
- [ ] **Step 2: Replace hardcoded sushi brand footer with dynamic `storeSettings.receiptFooter`**
- [ ] **Step 3: Test thermal receipt layout renders custom store identity cleanly**

---

### Task 6: Quality Gates, Documentation & PDF Synchronization

**Files:**
- Modify: `docs/DATA_DICTIONARY.md` & `docs/PDFs/DATA_DICTIONARY.pdf`
- Modify: `docs/API_REFERENCE.md` & `docs/PDFs/API_REFERENCE.pdf`
- Modify: `docs/OPERATIONS_MANUAL.md` & `docs/PDFs/OPERATIONS_MANUAL.pdf`
- Modify: `PROJECT_LOG.md`

- [ ] **Step 1: Run `npm run typecheck` (`tsc --noEmit`) to verify 0 errors**
- [ ] **Step 2: Run `npm run test:e2e` to verify 100% test pass rate**
- [ ] **Step 3: Update Markdown documentation files in `docs/`**
- [ ] **Step 4: Re-compile executive PDFs using `npx tsx scripts/generate-doc-pdfs.ts`**
- [ ] **Step 5: Record ADR entry in `PROJECT_LOG.md`**
