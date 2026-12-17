# Phase 3D Implementation Plan — Commercial Launch, Live Demo & GTM Assets

> **Created:** 2026-12-17  
> **Parent Roadmap:** `docs/plans/2026-12-01-commercial-saas-master-plan.md`  
> **Status:** In Execution  

---

## 1. Skills Applied
- **Installed skills used:**
  - `writing-plans` — ordered bite-sized execution plan before implementation
  - `frontend-design` — Kitchen Dispatch Telemetry visual architecture for the public `/landing` showcase
  - `tdd` — Red → Green tests for ROI/margin leakage math, regional pricing, and i18n symmetry
  - `e2e-testing-patterns` — full regression safety after layout/landing updates
  - `linkedin-automation` — structured B2B outreach playbook for Egypt & GCC cloud kitchens and agencies
- **External skills installed:** `coreyhaines31/marketingskills@offers`, `coreyhaines31/marketingskills@marketing-ideas`, `101-skills/superpowers@landing-page-design` (global install attempted before execution).

---

## 2. Visual Design Direction ("Kitchen Dispatch Telemetry")
- **Audience & Goal:** Restaurant owners, F&B operations directors, and multi-brand cloud kitchen founders in Egypt and GCC comparing hardware-heavy legacy POS systems against a zero-hardware cloud operations cockpit.
- **Visual Tokens (Honoring Light/Dark Theme Switcher via Semantic CSS + High-Contrast Industrial Kitchen Accents):**
  - Slate Night Surface (`#0f172a`), Clean Telemetry Card (`bg-card` / `border-border/70`), Amber KDS Alert (`#f59e0b`), Emerald Net Profit (`#10b981`), Signal Crimson Alert (`#e11d48`).
  - Typography: `Cairo` (`--font-sans`) paired with `Geist Mono` (`--font-mono`) for live ticket timers, SKU codes, commission percentages, and currency figures (`tabular-nums`).
  - Signature Component: **Live Multi-Brand Kitchen & Profit Telemetry Card** paired with an **Interactive Margin Leakage & Profit Calculator** backed by `src/lib/commercial.ts`.

---

## 3. Core Deliverables
1. **Pure Commercial Calculator & Regional Pricing (`src/lib/commercial.ts`):**
   - Markets: `EG` (EGP), `SA` (SAR), `AE` (AED) with Starter / Growth / Cloud Kitchen Pro tiers and Founding Pilot positioning.
   - `calculateKitchenMarginImpact(...)`: Computes monthly commission cost, food COGS, wastage leakage, current net contribution, and recoverable monthly/annual savings.
2. **Public Bilingual Landing Page (`src/app/[locale]/landing/page.tsx`):**
   - Non-authenticated marketing entry point (`/ar/landing` & `/en/landing`) with language switcher, theme toggle, ROI calculator, region pricing switcher, and direct login CTA.
   - De-branded root metadata in `src/app/[locale]/layout.tsx` + clean link from `src/app/[locale]/login/page.tsx`.
3. **Full Commercial Demo Seeder (`prisma/seed-demo.ts`):**
   - Seeds `--preset=burger-cafe` (Egypt EGP) or `--preset=cloud-kitchen` (Saudi SAR) with Brands, Menu, Channels, Webhook config + SKU mappings + sample Replayable Webhook logs, Ingredients + Recipe BOM + Purchase Invoice, active KDS orders, delivered COGS orders, and Staff attendance/adjustments.
4. **GTM Sales & Outreach Kit (`docs/gtm/*`):**
   - 90-second video/live walkthrough script (`docs/gtm/2026-12-17-demo-script-90s.md`)
   - Regional Pricing & 3-Client Founding Pilot Offer (`docs/gtm/2026-12-17-pricing-and-pilot-offer.md`)
   - LinkedIn, WhatsApp & n8n/Deliverect Agency Outreach Templates (`docs/gtm/2026-12-17-b2b-outreach-kit.md`)
