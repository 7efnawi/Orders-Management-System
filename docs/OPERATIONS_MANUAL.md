# Kitchen & Restaurant Operations Field Manual
## Order Control System — Multi-Brand Dark Kitchen Operating Platform

> **Printable Edition:** [📥 Download Executive PDF (A4 Edition)](PDFs/OPERATIONS_MANUAL.pdf)  
> **Release Date:** September 16, 2026 | **Operational Version:** v1.0 Production

---

## Table of Contents
1. [Introduction & Operational Environment](#1-introduction--operational-environment)
2. [Cashier Runbook (High-Speed POS)](#2-cashier-runbook-high-speed-pos)
3. [Kitchen Display System (KDS) & Line Chef Runbook](#3-kitchen-display-system-kds--line-chef-runbook)
4. [Shift Manager Runbook (Shift Operations & Approvals)](#4-shift-manager-runbook-shift-operations--approvals)
5. [Business Owner & Finance Runbook (Audit & Closing)](#5-business-owner--finance-runbook-audit--closing)
6. [Incident Management Protocols](#6-incident-management-protocols)

---

## 1. Introduction & Operational Environment

This manual establishes standardized daily operational procedures for all dark kitchen personnel (Cashiers, Kitchen Expeditors, Sushi Chefs, Shift Managers, and Business Owners). It ensures orders are ingested, prepared, dispatched, and reconciled with maximum speed, zero data loss, and complete financial integrity.

### Hardware & Terminal Requirements
- **Cashier POS Station:** Desktop PC or laptop running Chrome or Edge browser, thermal receipt printer, and keyboard with dedicated Numpad.
- **Kitchen Preparation Station:** Wall-mounted, splash-proof tablet display (iPad Pro 11-inch or equivalent Android tablet with 1080p+ display) configured with "Always On" screen display.
- **Connectivity:** Redundant broadband connection with automated 4G/5G mobile hotspot failover to prevent order processing downtime during rush hours.

---

## 2. Cashier Runbook (High-Speed POS)

### Operational Target: Complete order ingestion from printed ticket or phone call in under 30 seconds.

```
+-----------------------------------------------------------------------------------------------+
|                             Rapid Order Workflow (< 30 Seconds)                               |
+-----------------------------------------------------------------------------------------------+
| [1] Platform & Brand ➔ [2] Customer Phone Lookup ➔ [3] Items & Modifiers ➔ [4] Payment & Driver |
+-----------------------------------------------------------------------------------------------+
```

### Step-by-Step Procedure:

#### 1. Sign In & Channel Selection
- Sign in with assigned employee credentials. The system redirects directly to the Cashier POS interface.
- Click **"New Order"** (or use keyboard shortcut `Ctrl+N` / `Alt+N`).
- Select the **Ordering Platform** (Talabat, Elmenus, InstaShop, Harry App, Facebook, Phone).
- Select the **Brand** (Flower Sushi, Mastery Sushi, Niwa Sushi, Tobiko Sushi). The menu automatically filters to display only items belonging to the selected brand.
- Enter the **External Aggregator Order ID** printed on the paper ticket (e.g. `TAL-482910`) for reconciliation.

#### 2. Customer Smart Lookup
- Enter the customer's 11-digit phone number (e.g. `01012345678`).
- **Returning Customer:**
  - Name, address, and delivery notes auto-populate immediately.
  - The customer's loyalty segment badge appears (VIP, Regular, New).
  - The **"Customer Favorites"** card displays their most ordered items with a single-click addition button (`+`).
  - If the customer has a history of cancellations or delivery disputes, an amber advisory banner appears to alert the cashier.
- **First-Time Customer:**
  - Enter customer name and delivery address. The system automatically creates a customer profile upon order submission.

#### 3. Menu Item Ingestion
- Filter items by category or type item name in the instant search box.
- Click item to add to the ticket; adjust quantity using `+` and `-` buttons.
- Enter any special customer preparation instructions in the notes field (e.g. "No spicy mayo", "Extra soy sauce", "Severe shellfish allergy").

#### 4. Payment Method & Fleet Selection
- **Payment Method:** Select Cash, Visa on Delivery, or Pre-paid Online.
- **Delivery Zone:** Select target zone to auto-calculate the fixed delivery fee.
- **Driver Fleet Assignment:**
  - **Aggregator Fleet (APP):** For orders delivered by aggregator couriers (e.g. Talabat Go), select **"APP Courier"**. The system automatically sets restaurant delivery fee to **0 EGP**.
  - **Restaurant Fleet (OWN / EXTERNAL):** Select the assigned in-house or third-party courier.

#### 5. Discount Request Protocol
- Cashiers cannot apply arbitrary discounts directly.
- If a customer provides a valid promotional code or compensation agreement:
  1. Click **"Request Discount"**.
  2. Enter discount amount in EGP.
  3. **Mandatory:** Enter a specific reason (e.g. "Weekend Promotion", "Late Delivery Compensation").
  4. Submit request; an alert notification dispatches immediately to the Shift Manager's dashboard.

#### 6. Order Cancellation Protocol
- **Fundamental Rule:** Direct deletion of orders is permanently prohibited in the database.
- To cancel an unfulfilled order:
  1. Select order and click **"Cancel Order"**.
  2. Select mandatory **Cancellation Reason**:
     - `Customer Changed Mind`
     - `No Answer / Phone Closed`
     - `Delivery Issue`
     - `Item Unavailable`
     - `Quality Issue`
     - `Other` (Requires explanatory text notes)
  3. Order state updates to `CANCELLED` and logs atomically to the Audit Trail.

#### 7. Dual Thermal Printing Protocol (80mm POS Standard)
The system features a driverless, zero-install thermal printing engine supporting two dedicated 80mm roll formats:
- **Customer Receipt (`فاتورة العميل`):**
  - Includes store brand header, tax number (TRN), cashier identity, detailed line items with unit prices and item subtotals, delivery fees, loyalty discounts, final grand total, payment method indicator, barcode, and store footer.
  - Triggered via **"Print Customer Receipt"** (`طباعة فاتورة العميل`).
- **Kitchen Order Ticket — KOT (`بون تحضير المطبخ`):**
  - **Zero Financial Disclosure:** Strictly omits all financial metrics (no prices, no subtotals, no delivery charges, no grand total, no payment method) to preserve commercial confidentiality.
  - **Chef Ergonomics:** Features high-contrast oversized quantity badges (18-20px bold font, e.g. `2x SALMON ROLL`), prominent preparation instructions / customer modifications highlighted in high-visibility alert boxes, order fulfillment type (Delivery Zone vs Takeaway / Counter Pickup), and a total item count summary.
  - Triggered via **"Print Kitchen Ticket (KOT)"** (`طباعة بون المطبخ`).

#### 8. 1-Click WhatsApp Customer Dispatch (`wa.me`)
To ensure rapid customer notification and digital receipt delivery without SMS or third-party messaging subscription costs:
- **Instant Dispatch:** Cashiers click the green **"WhatsApp"** (`واتساب`) button located directly on POS receipts, order rows, and detail cards.
- **Smart Phone Normalization:** The system automatically normalizes local Egyptian numbers (`010...`, `011...`, `012...`, `015...` ➔ `201...`) and international numbers into full E.164 standards.
- **Formatted Arabic Template:** Automatically opens a pre-composed WhatsApp message featuring the store name, order number, brand, line items, item quantities, financial breakdown, delivery address, and customer care hotline.

---

## 3. Kitchen Display System (KDS) & Line Chef Runbook

### High-Speed Kitchen Kanban & Dedicated Chef Role (`Role.KITCHEN`)

The system features an isolated, touch-first **Kitchen Display System (KDS)** operating at `/[locale]/kitchen`. Designed specifically for line chefs and sushi rollers working in hot, steamy kitchen environments with wet or gloved hands:

```mermaid
graph LR
    K["KDS Operational Flow"] --> C1["1. QUEUE (CONFIRMED)<br/>Incoming tickets awaiting prep"]
    C1 -- "Tap 'بدء التحضير' (>=56px button)" --> C2["2. PREPARING<br/>Live stopwatch, color-tiered SLA"]
    C2 -- "Tap 'جاهز للتسليم' (>=56px button)" --> C3["3. READY<br/>Staged on pickup shelf for courier"]
```

### Core Kitchen Security & Ergonomic Invariants:

1. **Dedicated Kitchen Role (`Role.KITCHEN`):**
   - Line kitchen staff log in with specialized kitchen credentials.
   - **Isolated Surface:** Users with `Role.KITCHEN` are immediately routed to `/kitchen`. Access to financial reports, customer directories, cash shift controls, and system settings is strictly blocked at both the middleware, layout, and API layers.
2. **Zero Financial Disclosure:**
   - The kitchen screen strictly omits all prices, line subtotals, delivery fees, customer discounts, payment methods, and invoice totals to maintain total commercial confidentiality on the prep line.
3. **Customer Privacy Protection:**
   - Line chefs view only the customer's first/display name. Customer phone numbers and complete street addresses are strictly hidden to prevent privacy violations.
4. **Chef Touch Ergonomics (Touch-First Surface):**
   - **Oversized Typography:** Order numbers feature large `#1042` badges with high-contrast font (`text-3xl font-black font-mono`).
   - **Large-Format Touch Targets:** All action buttons have a minimum height of `>= 56px` (`h-14`) for rapid, effortless tapping on mounted touchscreens or splash-proof tablets.
   - **Chef Modifier Banners:** Special customer notes (e.g. "بدون مايونيز / حساسية سمسم") appear in prominent high-visibility warning banners (`bg-amber-500/10 text-amber-300 border-amber-500/40`).

### Expeditor & Line Chef Procedures:

1. **Digital Ticket Ingestion & Web Audio Synthesizer Chime:**
   - Newly submitted orders appear in the **"في الانتظار" (Queue / CONFIRMED)** column within 10 seconds via background polling.
   - **Synthesized Audio Bell:** An audible, pleasant two-tone restaurant chime (`D5` 587Hz ➔ `A5` 880Hz) plays automatically via the browser's native Web Audio API without requiring any external MP3 files. Mute preferences are toggled via the speaker button and saved locally.
2. **Commencing Preparation:**
   - The line cook taps the oversized **"بدء التحضير" (Start Prep)** button.
   - The ticket shifts instantly into the **"قيد التحضير" (PREPARING)** column, stamping the `preparingAt` timestamp and initiating the live stopwatch.
3. **Pulsing Color-Tiered Preparation Timers:**
   - **Normal / Slate-Green (< 10 minutes):** Preparation is proceeding smoothly within standard preparation SLA.
   - **Warning / Amber (10 – 15 minutes):** Nearing peak preparation threshold; cooks prioritize rolling and cutting.
   - **Overdue / Red Pulsing (>= 15 minutes):** **Critical Delay Alert**; the card border pulses with a red glowing ring (`animate-pulse ring-2 ring-red-500`) and a flame indicator to prompt immediate expediting.
4. **Packaging & Order Handover:**
   - Once all sushi rolls, sides, wasabi, and ginger are boxed and sealed, the chef taps **"جاهز للتسليم" (Mark Ready)**.
   - The ticket completes kitchen preparation and shifts to the staging shelf. Completed orders can be referenced anytime in the **"الطلبات الجاهزة مؤخراً" (Recently Ready)** tab.
5. **Driver Handover:**
   - The front-of-house cashier or expeditor matches the physical bag ticket with the incoming driver and advances the order to **OUT_FOR_DELIVERY**.

---

## 4. Shift Manager Runbook (Shift Operations & Approvals)

### Daily Managerial Workflows:

#### 1. Shift Opening
- At the start of business, navigate to **Daily Closing** and click **"Open New Shift"**.
- Cashiers cannot record transactions without an active operational shift.

#### 2. Discount Approval Verification
- Pending cashier discount requests appear in the managerial notification queue.
- Manager reviews order value, customer history, and entered reason:
  - **Approve:** Discount applies instantly to order total; manager's identity is recorded in the audit log.
  - **Reject:** Discount is discarded; order reverts to full subtotal.

#### 3. Expense Logging (Petty Cash)
- Record all kitchen cash disbursements (fresh herbs, cleaning supplies, packaging materials, driver tips):
  1. Navigate to **Expenses** and click **"Record Expense"**.
  2. Select approved **Expense Category** (Supplies, Ingredients, Packaging, Maintenance, Transport).
  3. Enter amount, quantity, and brief description.
  4. Amount deducts automatically from expected drawer cash at closing.

---

## 5. Business Owner & Finance Runbook (Audit & Closing)

### Executive Oversight Procedures:

#### 1. End-of-Day Cash Drawer Reconciliation
At shift conclusion after the final order is delivered:
1. Navigate to **Daily Closing** and review the **Live Shift Preview** card.
2. Review aggregated figures:
   - Total Gross Revenue, Cash Orders, Visa Orders, and Online Orders.
   - Net Delivery Fees collected.
   - Total Shift Operational Expenses.
   - **Mandatory Calculated Drawer Cash (`netCash = totalCash - totalExpenses`).**
3. Count physical cash in drawer:
   - If exact match: Click **"Close Shift & Approve Closing"**.
   - If variance exists: Enter discrepancy amount in **Closing Notes** and submit for accounting review.

#### 2. Audit Trail Inspection
- Access the Owner-exclusive **Audit Log**:
  - Filter by date, user, or action (`STATUS_CHANGE`, `DISCOUNT_APPROVE`, `CANCEL`).
  - Click **"View Diff"** on any record to inspect the visual semantic diff (previous value in red, updated value in green with exact second timestamp).

#### 3. Executive Reporting & Export
- Export **Operations Master Workbook (`.xlsx`)**: Generates a native, multi-sheet workbook containing daily revenues, platform performance, top-selling sushi rolls, and payment reconciliations.
- Print **Executive PDF Report**: Produces an A4 print-optimized summary complete with KPI cards and formal signature blocks.

#### 4. Store Branding, Receipt Customization & Operational Modes
- Access **Store Settings** (`/settings`) to customize turnkey white-label brand parameters:
  1. **Store Identity:** Update restaurant name, phone/hotline, branch address, tax identification, currency, and brand logo URL.
  2. **Thermal Receipt Layout:** Enter custom greeting headers and footer gratitude messages. Review the dynamic 80mm live preview card prior to saving.
  3. **Fulfillment Modes:** Toggle customer takeaway / pickup service and kitchen display audio chime alerts.

---

## 6. Incident Management Protocols

| Incident Scenario | Immediate Action Required | Responsible Party |
|---|---|:---:|
| **Internet Connectivity Failure** | Switch immediately to cellular 4G/5G backup router. System runs in cloud without data loss. | Cashier |
| **Customer Food Quality Complaint** | Search customer profile by phone, log dispute under "Problem Orders" notes for future reference. | Manager |
| **Cash Drawer Mismatch** | Audit recorded shift expenses and driver cash collection tables before approving daily closing. | Manager / Owner |
| **Wrong Item Input on Live Ticket** | Open order modal and update items before order transitions to "PREPARING" on the kitchen board. | Cashier |

---
*Official Operational Runbook for Order Control System. Maintained by Kitchen Operations & Systems Engineering.*
