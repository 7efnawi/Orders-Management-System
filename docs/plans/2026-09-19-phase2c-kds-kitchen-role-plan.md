# Phase 2C: Kitchen Display System (KDS) & Dedicated Kitchen Role Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver a dedicated Kitchen Display System (KDS) with a specialized `KITCHEN` role in Prisma, isolated `/kitchen` route, large-format chef ergonomics, audible Web Audio chimes, live preparation timers, and strict zero-financial disclosure to protect commercial confidentiality in restaurant kitchens.

**Architecture:** Extend Prisma `Role` enum with `KITCHEN`, build a sanitized `GET /api/kitchen/orders` API endpoint, create `src/lib/audioAlert.ts` for browser-synthesized restaurant bells, construct a touch-first full-screen `KitchenScreen` with 10s auto-refresh, and integrate kitchen account provisioning into the users management system.

**Tech Stack:** Next.js 16, React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Web Audio API, Prisma 7, Supabase Postgres.

**Spec:** `docs/specs/2026-08-25-data-model-design.md`, `docs/ARCHITECTURE.md`, `docs/OPERATIONS_MANUAL.md`

## Global Constraints
- `PROJECT_LOG.md` must be updated in the same commit.
- No business logic in UI components; database queries in `src/services/` or dedicated API routes.
- Symmetrical translations in `src/messages/ar.json` and `src/messages/en.json`.
- Strict zero-financial disclosure in all kitchen views: no prices, no subtotals, no delivery charges, no grand total, no payment method.
- Privacy invariant: customer phone numbers and full street addresses hidden from line kitchen staff.
- Touch target ergonomics: kitchen action buttons >= 56px height.
- `npm run typecheck` (`tsc --noEmit`) must pass with 0 errors.

---

### Task 1: Schema & Role Foundation (`Role.KITCHEN`)

**Files:**
- Modify: `prisma/schema.prisma`
- Modify: `src/types/enums.ts`
- Modify: `src/lib/auth.ts`
- Modify: `src/app/[locale]/(dashboard)/layout.tsx`
- Modify: `src/components/auth/login-form.tsx`

- [x] **Step 1: Add `KITCHEN` to `enum Role` in `prisma/schema.prisma`**
- [x] **Step 2: Push to Supabase PostgreSQL database via `prisma db push` and run `prisma generate`**
- [x] **Step 3: Update `src/types/enums.ts` with `KITCHEN: "KITCHEN"`**
- [x] **Step 4: Update `src/lib/auth.ts` to support `KITCHEN` role**
- [x] **Step 5: Update `(dashboard)/layout.tsx` to redirect `KITCHEN` role users to `/[locale]/kitchen`**
- [x] **Step 6: Update `login-form.tsx` to redirect `KITCHEN` users directly to `/[locale]/kitchen`**

---

### Task 2: Kitchen Backend Services & Dedicated API

**Files:**
- Create: `src/app/api/kitchen/orders/route.ts`
- Modify: `src/app/api/orders/[id]/status/route.ts`
- Create: `tests/helpers/kitchen-orders.test.ts`

- [x] **Step 1: Create `src/app/api/kitchen/orders/route.ts` guarded by `requireApiRole("OWNER", "MANAGER", "KITCHEN")`**
- [x] **Step 2: Sanitize response: return active prep orders without financial or private customer data**
- [x] **Step 3: Update `src/app/api/orders/[id]/status/route.ts` to allow `KITCHEN` role for prep transitions**
- [x] **Step 4: Write test verifying sanitization and role access**

---

### Task 3: Audio Alert Engine (`src/lib/audioAlert.ts`)

**Files:**
- Create: `src/lib/audioAlert.ts`

- [x] **Step 1: Implement Web Audio API synthesis chime (two-tone restaurant bell D5 ➔ A5)**
- [x] **Step 2: Add audio context unlock handler and mute preference support**

---

### Task 4: Kitchen Display System UI Component (`src/components/kitchen/kitchen-screen.tsx`)

**Files:**
- Create: `src/components/kitchen/kitchen-screen.tsx`
- Modify: `src/messages/ar.json` & `src/messages/en.json`

- [x] **Step 1: Add symmetrical translation keys in `ar.json` and `en.json`**
- [x] **Step 2: Build top bar with digital clock, sound toggle, fullscreen toggle, brand filter, and orders count**
- [x] **Step 3: Build prep columns (`CONFIRMED` and `PREPARING`) with live timers and overdue visual tiers**
- [x] **Step 4: Build chef cards with oversized quantities, notes box, and >=56px touch action buttons**
- [x] **Step 5: Add 10-second polling and chime triggers on new orders**

---

### Task 5: Server Page, Navigation Header & User Management Integration

**Files:**
- Create: `src/app/[locale]/kitchen/page.tsx`
- Modify: `src/components/layout/dashboard-header.tsx`
- Modify: `src/components/users/user-dialog.tsx`

- [x] **Step 1: Create `src/app/[locale]/kitchen/page.tsx` guarded by `requirePageUser`**
- [x] **Step 2: Add quick access link in `dashboard-header.tsx` for Owner/Manager**
- [x] **Step 3: Add `KITCHEN` option in `user-dialog.tsx` for kitchen staff provisioning**

---

### Task 6: Quality Gates, Testing, Documentation & Executive PDFs

**Files:**
- Modify: `docs/OPERATIONS_MANUAL.md`
- Modify: `PROJECT_LOG.md`
- Modify: `docs/PDFs/*`

- [x] **Step 1: Run `npm run typecheck` (`tsc --noEmit`) to verify 0 errors**
- [x] **Step 2: Run `npm run test:e2e` to verify 100% test pass rate**
- [x] **Step 3: Update `docs/OPERATIONS_MANUAL.md` with Kitchen Display System (KDS) Runbook**
- [x] **Step 4: Re-compile executive PDFs using `npx tsx scripts/generate-doc-pdfs.ts`**
- [x] **Step 5: Record ADR entry in `PROJECT_LOG.md`**
