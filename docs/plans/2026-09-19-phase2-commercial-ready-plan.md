# Phase 2: Commercial Turnkey Readiness & Multi-Buyer Expansion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transform the sushi order management system into a standalone, production-ready, white-label commercial restaurant/dark-kitchen solution ready to sell to multiple buyers.

**Architecture:** Extend Prisma models with `StoreSettings` and `Role.KITCHEN`, build a dedicated full-screen KDS route (`/kitchen`) with sound notifications, implement dual thermal 80mm printing (Customer Receipt + Kitchen Order Ticket KOT), enable hybrid delivery/takeaway operations, add a `/settings` management dashboard, and provide WhatsApp 1-click dispatch and a realistic demo seed script.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Prisma 7, Supabase Postgres, Web Audio API, Web Print API.

**Spec:** `docs/specs/2026-08-25-data-model-design.md`, `docs/ARCHITECTURE.md`

## Global Constraints
- Every database change must be recorded immediately in `PROJECT_LOG.md`.
- No business logic in the UI; database writes go through `src/services/`.
- All UI text must be symmetrically bilingual in `src/messages/ar.json` and `en.json`.
- Zero-drift financial reconciliation and immutable audit trail invariants must be preserved.
- `npm run typecheck` (`tsc --noEmit`) must pass with 0 errors.

---

### Task 1: Data Model Expansion & Enums

**Files:**
- Modify: `prisma/schema.prisma`
- Modify: `src/types/enums.ts`
- Create: `src/services/storeSettings.ts`
- Modify: `PROJECT_LOG.md`

- [ ] **Step 1: Add `KITCHEN` to `Role` and define `StoreSettings` in Prisma**
- [ ] **Step 2: Sync client-safe enums in `src/types/enums.ts`**
- [ ] **Step 3: Create `src/services/storeSettings.ts` service with `getStoreSettings` and `updateStoreSettings`**
- [ ] **Step 4: Run `prisma generate` and test typecheck**

---

### Task 2: Kitchen Display System (KDS) & Screen Route

**Files:**
- Create: `src/app/[locale]/kitchen/page.tsx`
- Create: `src/components/kitchen/kitchen-display-view.tsx`
- Modify: `src/lib/auth.ts`
- Modify: `src/messages/ar.json` & `en.json`

- [ ] **Step 1: Implement distraction-free `/kitchen` route layout and authentication guard**
- [ ] **Step 2: Build `KitchenDisplayView` with large touch bump-cards for `CONFIRMED` and `PREPARING`**
- [ ] **Step 3: Add elapsed time indicators (Green <15m, Amber 15-25m, Red pulsing >25m)**
- [ ] **Step 4: Add Web Audio synthesizer chime on new incoming orders**
- [ ] **Step 5: Add 10-second auto-refresh polling**
- [ ] **Step 6: Verify total masking of financial amounts and customer phone numbers**

---

### Task 3: Dual Thermal Printing Engine (Customer Receipt + Kitchen KOT)

**Files:**
- Modify: `src/components/orders/receipt-ticket-preview.tsx`
- Modify: `src/components/orders/order-details.tsx`
- Modify: `src/messages/ar.json` & `en.json`

- [ ] **Step 1: Add dual-mode toggle in `ReceiptTicketPreview` (`customer` vs `kitchen_kot`)**
- [ ] **Step 2: Implement Kitchen Order Ticket (KOT) layout with large bold typography, items, modifiers, brand, order #, and NO prices**
- [ ] **Step 3: Add direct 1-click print buttons for both ticket types**
- [ ] **Step 4: Connect StoreSettings dynamically to the customer receipt header and footer**

---

### Task 4: Hybrid Operations: Takeaway / Pickup Support

**Files:**
- Modify: `src/components/orders/order-form.tsx`
- Modify: `src/lib/orderStateMachine.ts`
- Modify: `src/services/orders.ts`
- Modify: `src/messages/ar.json` & `en.json`

- [ ] **Step 1: Add Order Type selector (`DELIVERY` vs `PICKUP`) in `order-form.tsx`**
- [ ] **Step 2: Disable zone and driver requirement when `PICKUP` is chosen (delivery fee = 0)**
- [ ] **Step 3: Update state machine to allow `PICKUP` orders to transition from `READY` directly to `DELIVERED`**
- [ ] **Step 4: Test pickup order lifecycle in test suite**

---

### Task 5: Store Profile & White-Label Dashboard

**Files:**
- Create: `src/app/[locale]/(dashboard)/settings/page.tsx`
- Create: `src/components/settings/settings-form.tsx`
- Create: `src/app/api/settings/route.ts`
- Modify: `src/components/layout/dashboard-header.tsx`
- Modify: `src/messages/ar.json` & `en.json`

- [ ] **Step 1: Create `GET` and `PATCH` API in `src/app/api/settings/route.ts`**
- [ ] **Step 2: Build `/settings` page with profile, receipt, and operations settings**
- [ ] **Step 3: Add settings navigation link in dashboard header for Owner and Manager**
- [ ] **Step 4: Test settings update and verify immediate reflection on POS receipts**

---

### Task 6: WhatsApp 1-Click Dispatch

**Files:**
- Create: `src/lib/whatsapp.ts`
- Modify: `src/components/orders/receipt-ticket-preview.tsx`
- Modify: `src/components/orders/orders-table.tsx`
- Modify: `src/messages/ar.json` & `en.json`

- [ ] **Step 1: Build `generateWhatsAppOrderUrl` with structured, formatted Arabic order message**
- [ ] **Step 2: Add WhatsApp 1-click button with icon in receipt preview and order rows**
- [ ] **Step 3: Test URL generation with Egyptian and international phone numbers**

---

### Task 7: Demo Data Presentation Mode (Sales Seed Script)

**Files:**
- Create: `scripts/seed-demo.ts`
- Modify: `package.json`

- [ ] **Step 1: Write `scripts/seed-demo.ts` with complete, realistic restaurant day scenario**
- [ ] **Step 2: Add `"seed:demo": "tsx scripts/seed-demo.ts"` to `package.json`**
- [ ] **Step 3: Run and verify demo seed generates active shift, orders in all stages, and expenses**

---

### Task 8: Quality Gates & Verification

- [ ] **Step 1: Run `npm run typecheck` (`tsc --noEmit`) and ensure 0 errors**
- [ ] **Step 2: Run `npm run test:e2e` and verify all tests pass**
- [ ] **Step 3: Update `PROJECT_LOG.md` with full ADR**
