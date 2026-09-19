# Phase 2B: Dual Thermal Printing Engine & Customer WhatsApp Dispatch Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver a production-grade dual thermal printing system (Customer Receipt + Kitchen Order Ticket KOT) and an instantaneous 1-click WhatsApp order dispatch mechanism to drastically increase cashier speed and operational value for restaurant buyers.

**Architecture:** Build a dedicated `src/lib/whatsapp.ts` formatter with Egyptian and international phone normalization, extend `ReceiptTicketPreview` to support dual rendering modes (`customer` with financial totals vs `kitchen_kot` with oversized item quantities, modifiers, and NO financial metrics), expose dedicated print shortcuts for both ticket types, and embed WhatsApp dispatch actions directly in POS receipts, order rows, and detail views.

**Tech Stack:** Next.js 16, React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Sonner (toast), Web Print API.

**Spec:** `docs/specs/2026-08-25-data-model-design.md`, `docs/ARCHITECTURE.md`, `docs/OPERATIONS_MANUAL.md`

## Global Constraints
- `PROJECT_LOG.md` must be updated in the same commit.
- No business logic in UI components; formatting and normalization in `src/lib/`.
- Symmetrical translations in `src/messages/ar.json` and `src/messages/en.json`.
- Strict 80mm roll compatibility for both Customer Receipt and Kitchen Ticket (KOT).
- Kitchen Order Ticket (KOT) must strictly exclude prices, subtotals, delivery fees, and payment information.
- `npm run typecheck` (`tsc --noEmit`) must pass with 0 errors.

---

### Task 1: WhatsApp Message Generator Engine (`src/lib/whatsapp.ts`)

**Files:**
- Create: `src/lib/whatsapp.ts`
- Create: `tests/unit/whatsapp.test.ts`

**Interfaces:**
- Consumes: Order details (`orderNumber`, `brandName`, `platformName`, `items`, `grandTotal`, `currency`, `customer`, `notes`), `StoreSettings`
- Produces:
  - `normalizePhoneNumber(rawPhone: string): string` (E.164 compatible normalization, e.g. `01012345678` ➔ `201012345678`)
  - `formatWhatsAppReceiptMessage(order: WhatsAppOrderPayload, storeSettings?: StoreReceiptSettings | null): string`
  - `generateWhatsAppOrderUrl(order: WhatsAppOrderPayload, storeSettings?: StoreReceiptSettings | null): string | null`

- [ ] **Step 1: Write `src/lib/whatsapp.ts` with phone sanitizer and structured Arabic template**
- [ ] **Step 2: Add unit test verifying Egyptian phone normalization and message formatting**
- [ ] **Step 3: Verify TypeScript typing passes cleanly**

---

### Task 2: Dual Thermal Printing Engine in `ReceiptTicketPreview`

**Files:**
- Modify: `src/components/orders/receipt-ticket-preview.tsx`
- Modify: `src/messages/ar.json` & `src/messages/en.json`

**Interfaces:**
- Consumes: `generateWhatsAppOrderUrl` from `@/lib/whatsapp`, `StoreReceiptSettings`
- Produces:
  - View mode switch: `customer` (فاتورة العميل) vs `kitchen_kot` (بون المطبخ KOT)
  - Separate 1-click print buttons: `🖨️ طباعة الفاتورة` and `👨‍🍳 طباعة بون المطبخ`
  - 1-click WhatsApp button (`واتساب`) opening `https://wa.me/...` in new window
  - Distinct CSS styling for Kitchen Ticket: Large font (16-18px), high-contrast badges, zero prices

- [ ] **Step 1: Add symmetrical translation keys in `ar.json` and `en.json`**
- [ ] **Step 2: Implement Kitchen Ticket (KOT) layout in `handlePrint` and on-screen preview**
- [ ] **Step 3: Add dedicated print action handlers (`printCustomer` and `printKitchenKot`)**
- [ ] **Step 4: Add WhatsApp button with WhatsApp icon and sanitized phone check**

---

### Task 3: 1-Click WhatsApp Quick Action in Orders Table & Details

**Files:**
- Modify: `src/components/orders/orders-table.tsx`
- Modify: `src/components/orders/order-details.tsx`

**Interfaces:**
- Consumes: `generateWhatsAppOrderUrl` from `@/lib/whatsapp`
- Produces:
  - Direct WhatsApp action button in the actions column of `orders-table.tsx`
  - Direct WhatsApp button in `order-details.tsx` modal header

- [ ] **Step 1: Add WhatsApp button in `orders-table.tsx` row actions when customer phone exists**
- [ ] **Step 2: Add WhatsApp button in `order-details.tsx` modal header**
- [ ] **Step 3: Test click opens valid WhatsApp URL without console errors**

---

### Task 4: Quality Gates, Documentation & PDF Synchronization

**Files:**
- Modify: `docs/OPERATIONS_MANUAL.md`
- Modify: `docs/PDFs/*`
- Modify: `PROJECT_LOG.md`

- [ ] **Step 1: Run `npm run typecheck` (`tsc --noEmit`) to verify 0 errors**
- [ ] **Step 2: Run `npm run test:e2e` to verify 100% test pass rate**
- [ ] **Step 3: Update `docs/OPERATIONS_MANUAL.md` with Cashier WhatsApp and KOT Printing runbooks**
- [ ] **Step 4: Re-compile executive PDFs using `npx tsx scripts/generate-doc-pdfs.ts`**
- [ ] **Step 5: Record ADR entry in `PROJECT_LOG.md`**
