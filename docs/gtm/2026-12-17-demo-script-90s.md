# 90-Second Product Walkthrough Script (Video & Live Demo)

> **Target Audience:** Restaurant Owners, Cloud Kitchen Founders & Automation Agencies (Egypt & GCC)  
> **Demo Environment Command:** `npm run seed:demo -- --preset=burger-cafe` (or `--preset=cloud-kitchen` for SAR)  
> **Goal:** Prove zero-hardware operation, real-time Recipe COGS + Auto-86ing, Webhook ingestion, and native Excel accounting in 90 seconds.

---

## Scene Breakdown (0:00 – 1:30)

### [0:00 – 0:15] Hook & The Profit Blind Spot
- **Screen:** Public landing ROI Calculator (`/ar/landing#calculator`) or `/reports` dashboard.
- **Voiceover (AR):**  
  > *"لو بتدير مطعم أو مطبخ سحابي، بتبيع على 4 تطبيقات توصيل والأسعار بتتغير كل أسبوع… إزاي تعرف في نهاية اليوم كل أوردر كسبك كام صافي بعد عمولة التطبيق وتكلفة الخامات والهدر؟"*
- **Voiceover (EN):**  
  > *"If you run a delivery kitchen across 3–4 platforms while ingredient prices change every week, do you actually know the real net profit of every brand and order tonight?"*

### [0:15 – 0:35] Unified Webhook Ingestion & Kitchen Display (`/webhooks` → `/kitchen`)
- **Action:** Trigger a sample order POST (or show `/webhooks` Logs & 1-click Replay of `UNMAPPED_SKU`), then switch to `/kitchen`.
- **Voiceover (AR):**  
  > *"هنا الطلب بيدخل أوتوماتيك من Deliverect أو n8n بـ HMAC وتوقيع أمان ومنع تكرار. شاشة المطبخ KDS بتدي تنبيه صوتي وتعرض الأصناف فقط للتحضير بأزرار لمس كبيرة — وبتخفي الأسعار وأرقام العملاء تماماً عن الشيف."*
- **Voiceover (EN):**  
  > *"Orders land automatically from Deliverect, Grubtech, or n8n with HMAC verification and atomic deduplication. The Touch KDS chimes immediately while hiding customer phones and order financials from prep staff."*

### [0:35 – 0:55] Live Recipe BOM, Weighted-Avg Cost & Auto-86ing (`/inventory`)
- **Action:** Open `/inventory` → **Menu Recipes (BOM)** tab (show unit COGS & margin %) and **Purchase Invoices** tab.
- **Voiceover (AR):**  
  > *"كل صنف مربوط بمكوناته بالجرام والمللي. أول ما تسجل فاتورة شراء جديدة بسعر السوق النهاردة، متوسط التكلفة وهامش الربح بيتحدثوا لحظياً. ولو أي خامة وصلت لصفر، السيستم بيقفل الأصناف المعتمدة عليها تلقائياً ويبعت Auto-86 للمنصات عشان متجيش طلبات ملغية."*
- **Voiceover (EN):**  
  > *"Every dish is mapped to raw ingredients by gram or piece. Record one inflated purchase invoice and recipe COGS updates live. Hit zero stock, and Auto-86 disables dependent items across channels instantly."*

### [0:55 – 1:15] Shifts, Staff Attendance & True Net Profit (`/staff` → `/reports`)
- **Action:** Flash `/staff` (clock-in/out + payroll netPay), then open `/reports`.
- **Voiceover (AR):**  
  > *"من غير هاردوير بآلاف الجنيهات: كل كاشير بيسجل حضوره، يقفل درج النقدية، وفي التقارير تشوف الإيراد الحقيقي مطروح منه تكلفة الوصفات (COGS)، عمولات التطبيقات، والمصاريف — وتصدّر كل حاجة كملف `.xlsx` جاهز للمحاسب بضغطة زر."*
- **Voiceover (EN):**  
  > *"No expensive POS hardware required. Track attendance, advances, and cash drawer closings, see true Net Profit after COGS and platform commissions, and download native RTL Excel workbooks in one click."*

### [1:15 – 1:30] Founding Pilot Call-to-Action
- **Screen:** Back to `/landing#pricing` Founding Pilot Tiers.
- **Voiceover (AR):**  
  > *"محتاج تجربة حية على منيو مطعمك؟ إحنا فاتحين حالياً 3 أماكن بس لباقة Founding Pilot نبنيلك فيها المنيو والوصفات والويب هوك بنفسنا خلال أسبوع. ابعتلي كلمة Pilot نحدد ميعاد ديمو 15 دقيقة."*
