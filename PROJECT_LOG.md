# PROJECT_LOG.md — Order Control System

> Architecture Decision Record مبسّط — يتحدث **في نفس اللحظة** مع أي تغيير (Directives §0).
> الإدخال الجديد فوق، والأقدم تحت.

## [2026-12-17] المرحلة 3D: صفحة الإطلاق التجارية، حاسبة الهوامش التفاعلية، بذر العرض المتعدد، وحزمة المبيعات GTM
**النوع:** Commercial Launch, Landing UI, Demo Automation & GTM (`Phase 3D`)
**الخطط المرجعية:** `docs/plans/2026-12-01-commercial-saas-master-plan.md`، `docs/plans/2026-12-17-phase3d-commercial-launch-gtm-plan.md`
**الدافع والمشكلة:**
- بعد اكتمال عزل المستأجرين (3A)، وبوابة الويب هوك (3B)، والمخزون والوصفات BOM والموظفين (3C)، احتاج النظام واجهة عرض عامة جاهزة لتحويل العملاء المحتملين في مصر والخليج، وحاسبة عائد تفاعلية، وبيئة ديمو محايدة غير مقصورة على السوشي، وملفات بيع وتواصل جاهزة.
**التعديلات المعمارية المنفذة:**
1. **محرك التسعير وحاسبة وفورات المطابخ (`src/lib/commercial.ts`):**
   - فصل كامل لمنطق الحسابات عن الواجهة (`MARKET_CONFIGS`، `PRICING_TIERS` للأسواق `EG`/`SA`/`AE`، ودالة `calculateKitchenMarginImpact` لحساب عمولات المنصات، وتكلفة الخامات، ونزيف الهدر، والوفورات الشهرية/السنوية المتوقعة).
2. **صفحة الهبوط التجارية العامة وإزالة التخصيص المرجعي (`src/app/[locale]/landing/page.tsx`, `src/components/landing/*`, `src/app/[locale]/layout.tsx`, `src/app/[locale]/login/page.tsx`):**
   - إنشاء مسار عام ثنائي اللغة (`/ar/landing` و`/en/landing`) دون اشتراط تسجيل دخول مع الإبقاء على `/` كلوحة تحكم محمية.
   - تصميم Kitchen Dispatch Telemetry يتضمن بطاقة قياس حية متعددة البراندات، الركائز التشغيلية الأربع، حاسبة أرباح تفاعلية، وباقات Founding Pilot مع الإشارة للتكامل الضريبي في السعودية (ZATCA Phase 2 Back-Office Cockpit).
   - تحديث metadata في `src/app/[locale]/layout.tsx` لإزالة الإشارة الحصرية لمطاعم السوشي وإضافة رابط الصفحة التعريفية في شاشة الدخول، مع ترجمة متناظرة كاملة في `ar.json` و`en.json`.
3. **بذر العرض التجاري الكامل وحزمة المبيعات (`prisma/seed-demo.ts`, `package.json`, `docs/gtm/*`):**
   - إنشاء `prisma/seed-demo.ts` والأمر `npm run seed:demo` لتعبئة بيئة ديمو شاملة (`burger-cafe` بالجنيه المصري أو `cloud-kitchen` بالريال السعودي) تشمل البراندات، المنيو، قنوات الويب هوك ومفاتيحها وأكواد SKU، الخامات ووصفات BOM، الطلبات الحية والمكتملة، وسجل حضور ومكافآت الموظفين.
   - إعداد حزمة المبيعات والتواصل في `docs/gtm/`: نص العرض 90 ثانية (`2026-12-17-demo-script-90s.md`)، هيكل الباقات وعرض Pilot لأول 3 عملاء (`2026-12-17-pricing-and-pilot-offer.md`)، وقوالب رسائل LinkedIn/WhatsApp والشراكة مع وكالات الأتمتة (`2026-12-17-b2b-outreach-kit.md`).
   - إضافة حزمة اختبارات TDD في `tests/helpers/phase3d-commercial.test.ts` (4 اختبارات ناجحة).

## [2026-12-17] المرحلة 3C: المخزون والوصفات (BOM) والتكلفة اللحظية (COGS) وعمليات الموظفين والرواتب
**النوع:** Inventory BOM, Real-Time COGS, Auto-86ing & Staff Ops (`Phase 3C`)
**الخطط المرجعية:** `docs/plans/2026-12-01-commercial-saas-master-plan.md`، `docs/plans/2026-12-17-phase3c-inventory-bom-staff-plan.md`
**الدافع والمشكلة:**
- لمعرفة صافي ربح المطعم أو المطبخ السحابي الحقيقي في ظل تقلب أسعار الخامات، ومعرفة كلفة الوصفات بالجرام/القطعة تلقائياً مع كل طلب وإيقاف الأصناف المنتهية فوراً (Auto-86ing)، بالإضافة إلى تتبع حضور الموظفين، الصلاحيات المخصصة، والسلف/المكافآت والرواتب.
**التعديلات المعمارية المنفذة:**
1. **قاعدة البيانات والهجرة الحية على Supabase (`prisma/schema.prisma`, `prisma/migrations/20261217120000_phase3c_inventory_bom_staff/migration.sql`):**
   - تطبيق كل من هجرة `20261217000000_phase3b_webhooks_gateway` و`20261217120000_phase3c_inventory_bom_staff` بنجاح على Supabase (`Orders System`).
   - إضافة التعدادات `StockMovementType` و`StaffAdjustmentType` في السكيما و`src/types/enums.ts` بأمان للمتصفح.
   - إضافة حقول الصلاحيات والرواتب على `User` (`permissions`, `baseSalary`, `hourlyRate`) وتكلفة البضاعة المباعة على `Order` (`totalCogs`) و`OrderItem` (`unitCost`, `totalCost`).
   - إنشاء 7 جداول معزولة بـ `organizationId` ومحمية بـ RLS: `Ingredient`، `RecipeItem`، `PurchaseInvoice`، `PurchaseInvoiceItem`، `StockMovement`، `StaffAttendance`، و`StaffAdjustment`.
2. **محرك الحسابات البحت وتصدير الإكسل الأصلي (`src/lib/inventory.ts`, `src/lib/payroll.ts`, `src/lib/reports.ts`, `src/lib/inventoryExcel.ts`, `src/lib/payrollExcel.ts`):**
   - تحويل وحدات الشراء لوحدات الاستهلاك وإعادة حساب متوسط التكلفة المرجّح (`calculateWeightedAverageCost`) تلقائياً عند كل فاتورة مشتريات.
   - حساب تكلفة الصنف (`calculateRecipeUnitCost`) وخصم المكونات المجمّعة للطلب (`calculateOrderCogsAndDeductions`).
   - تحديث `calculateSalesSummary` في `src/lib/reports.ts` و`getReportsData` في `src/services/reports.ts` لإظهار `totalCogs` و`grossProfit` وخصم `totalCogs` من `netProfit`.
   - بناء مصدّرات `.xlsx` أصلية عبر `exceljs` مع دعم RTL وتلوين الحالات لملفات المخزون والرواتب.
3. **طبقة الخدمات والربط التلقائي (`src/services/inventory.ts`, `src/services/staff.ts`, `src/services/orders.ts`):**
   - خصم رصيد الخامات ذرّياً داخل `createOrder` وحفظ `unitCost`/`totalCost`/`totalCogs` مع تسجيل `StockMovement` من نوع `SALE_DEDUCTION`.
   - عند هبوط أي خامة إلى `<= 0` سواء بالبيع أو تسجيل الهدر، يتم استدعاء `evaluateAndTriggerAuto86` لتعطيل الأصناف المعتمدة عليها تلقائياً وإرسال إشعارات `ITEM_AVAILABILITY_CHANGED` عبر بوابة الويب هوك.
   - خدمات الحضور والانصراف بالشيفت، الصلاحيات المخصصة (`STAFF_PERMISSIONS`)، والتسويات المالية (`BONUS`, `ADVANCE`, `DEDUCTION`).
4. **واجهات الـ API والشاشات (`/inventory`, `/staff`, 12 نقطة API):**
   - 6 مسارات API للمخزون والوصفات والمشتريات والهدر وتصدير `.xlsx`، و6 مسارات للموظفين والحضور والتسويات والرواتب.
   - شاشات [inventory/page.tsx](file:///d:/programming/Projects/Orders%20Management%20System/src/app/%5Blocale%5D/(dashboard)/inventory/page.tsx) و[staff/page.tsx](file:///d:/programming/Projects/Orders%20Management%20System/src/app/%5Blocale%5D/(dashboard)/staff/page.tsx) مدمجة في شريط التنقل مع ترجمات متناظرة كاملة في `ar.json` و`en.json`، وحزمة اختبارات TDD في `tests/helpers/phase3c-inventory-staff.test.ts` (7 اختبارات ناجحة).

## [2026-12-17] المرحلة 3B: بوابة الويب هوك (Inbound + Outbound Webhooks Gateway) ومطابقة الأصناف (SKU Mapping)
**النوع:** Commercial Integrations, Security & Automation (`Phase 3B`)
**الخطط المرجعية:** `docs/plans/2026-12-01-commercial-saas-master-plan.md`، `docs/plans/2026-12-17-phase3b-webhooks-gateway-plan.md`
**الدافع والمشكلة:**
- لربط النظام تجارياً بوسطاء التوصيل (Deliverect / Grubtech) وأدوات الأتمتة (n8n / Make) دون تطوير تكاملات خاصة بكل تطبيق توصيل على حدة، احتاج النظام بوابة Webhook ثنائية الاتجاه محمية، تمنع تكرار الطلبات، وتدعم مطابقة أكواد الأصناف وإعادة معالجة الأحداث الفاشلة.
**التعديلات المعمارية المنفذة:**
1. **مخطط قاعدة البيانات والـ RLS (`prisma/schema.prisma`, `prisma/migrations/20261217000000_phase3b_webhooks_gateway/migration.sql`, `src/types/enums.ts`):**
   - إضافة التعدادات `WebhookDirection` (`INBOUND` | `OUTBOUND`) و`WebhookStatus` (`RECEIVED` | `PROCESSED` | `DUPLICATE` | `FAILED`) مع عكسها بأمان للمتصفح في `src/types/enums.ts`.
   - إنشاء الجداول المعزولة لكل منشأة (`organizationId`): `ChannelWebhookConfig` (مفاتيح API مجزأة بـ SHA-256، سر توقيع HMAC-SHA256، رابط الإرسال الصادر، والأحداث المشترك بها)، `ProductChannelMapping` (ربط `(organizationId, platformId, externalSku)` بالمنتج الداخلي مع إيقاف ناعم `isActive`)، و`WebhookLog` (سجل تدقيق كامل بالحمولة والاستجابة وعدد المحاولات وربط الطلب)، مع تفعيل RLS وحجب `anon` و`authenticated`.
2. **التشفير، التحويل، والأمان (`src/lib/webhooks/{crypto,mapper,outbound}.ts`):**
   - التحقق الزمني الثابت (`crypto.timingSafeEqual`) لتوقيعات `HMAC-SHA256` مع تنقيح الترويسات الحساسة (`X-API-Key`, `Authorization`, `Cookie`) قبل الحفظ في السجل.
   - محوّل حمولات موحّد يدعم الشكل القياسي (n8n/Make) ومترادفات Deliverect/Grubtech (`channelOrderDisplayId`, `plu`, `deliveryAddress`, `payment.type`) مع إنفاذ صارم لنموذج الدارك كيتشن (100% دليفري — رفض `PICKUP`/`TAKEAWAY`/`DINE_IN` برمز `UNSUPPORTED_ORDER_TYPE`).
   - حماية `SSRF` للروابط الصادرة (`isSafeOutboundUrl`) وإلزام `HTTPS` في بيئة الإنتاج.
3. **طبقة الخدمات، التماثل (Idempotency)، وخطافات الإرسال التلقائي (`src/services/webhooks.ts`, `src/services/orders.ts`, `src/services/menu.ts`):**
   - بوابة الاستقبال `ingestInboundOrderWebhook`: مصادقة بالـ `X-API-Key` أو `org` + HMAC، منع التكرار عبر `(organizationId, platformId, externalId)` وحماية تطابق الحمولة (`422 IDEMPOTENCY_KEY_REUSED`)، تسجيل الأخطاء و`UNMAPPED_SKU` في `WebhookLog` مع دعم `replayWebhookLog` لإعادة التشغيل بضغطة زر.
   - تضييق إعادة المحاولة في `createOrder` عند خطأ `P2002` ليقتصر على تصادم `orderNumber` فقط دون حجب تصادم `externalId`.
   - إطلاق إشعارات `ORDER_STATUS_CHANGED` عند انتقال حالة الطلب وإشعارات Auto-86ing (`ITEM_AVAILABILITY_CHANGED`) عند تبديل نشاط الصنف مع محاولة إعادة تلقائية مرة واحدة عند أخطاء الشبكة أو `5xx`.
4. **واجهات الـ API ولوحة الإدارة (`src/app/api/v1/webhooks/orders/[channelKey]/route.ts`, `src/app/api/webhooks/**`, `src/app/[locale]/(dashboard)/webhooks/page.tsx`, `src/components/webhooks/*`):**
   - 9 نقاط نهاية (`POST` العام + 8 مسارات إدارة محمية لـ `OWNER`/`MANAGER`)، شاشة `/webhooks` تشمل إدارة المفاتيح وتوليدها/تجديدها، جدول ربط الـ SKU، وفاحص الحمولات وإعادة التشغيل، مع ترجمات متناظرة في `ar.json` و`en.json` وحزمة اختبارات TDD في `tests/helpers/phase3b-webhooks.test.ts` (12 اختباراً ناجحاً).

## [2026-12-01] المرحلة 3A: عزل تعدد المستأجرين (Multi-Tenancy)، إزالة الهوية المخصصة (De-branding)، ومحرك الضريبة والعمولات
**النوع:** SaaS Architecture, Database Schema Migration & Commercialization (`Phase 3A`)
**الخطط المرجعية:** `docs/plans/2026-12-01-commercial-saas-master-plan.md`، `docs/plans/2026-12-01-phase3a-debranding-multitenant-plan.md`
**الدافع والمشكلة:**
- النظام كان مصمماً لمنشأة واحدة (Sushi Flower) مع قيم ثابتة في الشفرة (`STANDARD_PLATFORMS` مع تعطيل تلقائي لأي قناة غيرها، ألوان وشارات براندات السوشي، وتجاهل الضريبة وعمولات منصات التوصيل في حساب صافي الربح).
- لتحويل المنتج إلى نظام SaaS تجاري قابل للبيع لمختلف المطاعم والمطابخ السحابية والكافيهات، لزم تطبيق عزل كامل للبيانات على مستوى المنظمة (`Organization`)، وتحويل البراندات والقنوات والضريبة والعملة إلى إعدادات ديناميكية من قاعدة البيانات.
**التعديلات المعمارية المنفذة:**
1. **مخطط قاعدة البيانات والهجرة (`prisma/schema.prisma`, `prisma/migrations/20261201000000_phase3a_debranding_multitenant/migration.sql`):**
   - إضافة نموذج الجذر `Organization` وتعداد `OrganizationPlan` (`FREE` | `PRO` | `ENTERPRISE`) عبر `src/types/enums.ts`.
   - ربط كل الجداول التشغيلية (`User`, `Brand`, `Category`, `Product`, `Platform`, `DeliveryZone`, `DeliveryDriver`, `Customer`, `Order`, `ExpenseType`, `Expense`, `Shift`, `DailyClosing`, `AuditLog`, `StoreSettings`) بعمود `organizationId` إلزامي ومفهرس، مع تحويل قيود التفرد إلى مفاتيح مركبة داخل كل مستأجر (`@@unique([organizationId, name])` وغيرها).
   - إضافة حقول التخصيص والمحاسبة: `Brand` (`hexColor`, `badgeLabel`, `isDefault`), `Platform` (`key`, `hexColor`, `commissionRate`, `isDirect`), `Order` (`taxAmount`, `platformCommission`), `StoreSettings` (`organizationId @unique`, `taxRate`, `currencyCode`, `defaultLocale`, `industryPreset`).
2. **عزل الجلسات والخدمات والـ API (`src/lib/auth.ts`, `src/services/organization.ts`, `src/services/*`, `src/app/api/*`, `src/app/[locale]/*`):**
   - تضمين `organizationId` و `organizationName` في `SessionUser` والتحقق من نشاط المنظمة، وإضافة `assertTenantScope(resourceOrgId, actorOrgId)`.
   - تمرير `organizationId` وعزله في كافة دوال الخدمات ومسارات الـ API وصفحات لوحة التحكم، مع قفل تسلسل الطلبات لكل مستأجر على حدة (`order_seq_${organizationId}_${dateStr}`).
   - إضافة مسارات إدارة المنظمة والعلامات وقنوات البيع (`/api/organizations`, `/api/menu/brands/[id]`, `/api/lookups/platforms`, `/api/lookups/platforms/[id]`).
3. **إزالة التخصيص القسري (De-branding) ومحرك صافي الربح والضريبة:**
   - إزالة حلقة التعطيل التلقائي لـ `STANDARD_PLATFORMS` من `src/services/lookups.ts` واستبدالها ببذر قنوات مبدئية فقط عند فراغ المنظمة، ودعم الألوان المخصصة من قاعدة البيانات مع تدرج حتمي (Deterministic Hash Palette) في `src/lib/visualTokens.ts`.
   - حساب الضريبة (`taxAmount`) وعمولة المنصة (`platformCommission`) لكل طلب عبر `src/lib/orderStateMachine.ts` و`src/services/orders.ts`، وتحديث معادلة صافي الربح في `src/lib/reports.ts` لتصبح `netProfit = netRevenue - totalCommissions - totalExpenses` مع تضمين كافة البراندات والقنوات المخصصة افتراضياً (`standardOnly = false`).
4. **واجهة الإعدادات والتجارب المتعددة (`src/components/settings/*`, `prisma/seed.ts`):**
   - إضافة إعدادات الضريبة (`taxRate`) ورمز العملة (`currencyCode`) ونوع النشاط (`industryPreset`) وتجربة المعاينة الحرارية المحايدة في `SettingsForm`، وإنشاء بطاقة `BrandsChannelsCard` لإدارة البراندات والقنوات وعمولاتها.
   - إنشاء `prisma/seed.ts` ببذور متعددة الأنشطة (`--preset=burger-cafe | cloud-kitchen | general`) وإضافة حزمة اختبارات الوحدة والعزل `tests/helpers/phase3a-multitenant.test.ts`.
   - **ملاحظة نشر قاعدة البيانات:** ملف الهجرة `20261201000000_phase3a_debranding_multitenant/migration.sql` جاهز ومُولّد في الـ client (`prisma generate`) ويُطبَّق على Supabase فور إتاحة الاتصال عبر `npx prisma migrate deploy`.

## [2026-09-19] تحسين تجربة شريط التنقل: ملء الشريط بالعمليات التشغيلية وتصحيح قص القائمة المنسدلة عبر TDD
**النوع:** UX, Bugfix & Navigation Architecture (TDD)
**الدافع والمشكلة:**
- عند تطبيق قائمة "المزيد ▾" المنسدلة لأول مرة، واجه المستخدم مشكلتين:
  1. "مش شغال": عدم ظهور القائمة المنسدلة عند النقر أو التمرير بالماوس؛ بسبب وجود حاوية القائمة المنسدلة بداخل عنصر `<nav>` الذي يحتوي على خاصية `overflow-x-auto`. وفقاً لمحددات CSS، فإن تعيين `overflow-x: auto` يجبر `overflow-y` على التحول تلقائياً إلى `auto` أيضاً، مما أدى إلى قص القائمة المنسدلة رأسياً (Clipping) داخل ارتفاع الـ nav الصغير (~36px) وإخفائها تحت الشريط.
  2. "نقصت اللي ظاهرين خالص": حجب تبويبات العمليات اليومية (المصاريف، التقفيل اليومي، التقارير) أفرغ شريط التنقل وترك فراغاً واسعاً على الشاشات العريضة.
**اللي اتعمل (بمنهجية TDD):**
1. **كتابة اختبار فاشل أولاً (Red Phase):**
   - إضافة اختبار `C7.33` في `tests/e2e/tier3-cross-feature.test.ts` للتحقق من:
     - وجود كافة الروابط التشغيلية الـ 8 في الشريط الرئيسي مباشرة.
     - تواجد حاوية قائمة "المزيد" المنسدلة `ref={moreMenuRef}` **خارج** عنصر `<nav>` المغلق بالكامل لمنع أي قص من `overflow-x-auto`.
     - دعم التفاعل المزدوج بالماوس واللمس واحتساب حالة النشاط.
   - تشغيل الاختبار والتأكد من فشله صراحة (Error: moreMenuRef must be placed OUTSIDE `<nav>`).
2. **تنفيذ التعديلات المعمارية (Green Phase):**
   - نقل حاوية `moreMenuRef` لتكون عنصراً شقيقاً مباشراً (Sibling) لعنصر `<nav>` داخل الحاوية المرنة الرئيسية ذات الخاصية `overflow: visible`، مع تموضع آمن `end-0 mt-2 min-w-[210px] z-50` يمنع خروج القائمة خارج أبعاد الشاشة في اللغتين (RTL/LTR).
   - ملء شريط التنقل بكافة التبويبات التشغيلية الـ 8: الطلبات (`/orders`)، العملاء (`/customers`)، المنيو (`/menu`)، شاشة المطبخ (`/kitchen`)، التوصيل (`/delivery`)، المصاريف (`/expenses`)، إغلاق اليوم (`/closing`)، والتقارير (`/reports`).
   - حصر التبويبات الإضافية في قائمة "المزيد ▾" بأدوات الحوكمة والإدارة: المستخدمين (`/users`)، سجل المراقبة (`/audit`)، وإعدادات المتجر (`/settings`).
3. **بوابات الجودة والتحقق:**
   - نجاح كافة اختبارات الـ E2E بنسبة 100% (246 من أصل 246 اختباراً بنجاح، متضمنة الاختبار الجديد `C7.33`).
   - اجتياز اختبارات الأنواع `npm run typecheck` (`tsc --noEmit`) بصفر أخطاء.
**الملفات المتأثرة:** `src/components/layout/dashboard-header.tsx`, `tests/e2e/tier3-cross-feature.test.ts`, `PROJECT_LOG.md`

## [2026-09-19] إطلاق المرحلة 2C: شاشة المطبخ KDS ودور المطبخ المخصص وحظر البيانات المالية (Phase 2C: Kitchen Display System & Dedicated Kitchen Role)
**النوع:** Feature, Architecture, Kitchen Ergonomics & Commercial Security
**الدافع والمشكلة:**
- استكمالاً لتحويل النظام إلى منتج تجاري متكامل للمطابخ السحابية والمطاعم المتعددة، تطلب الأمر شاشة تحضير مخصصة للمطبخ (Kitchen Display System - KDS) تضمن:
  1. إنشاء دور وصلاحية مستقلة `Role.KITCHEN` في قاعدة البيانات ونظام المصادقة.
  2. عزل واجهة المطبخ تماماً عن لوحة التحكم والتقارير المالية وحركات الصندوق والعملاء لمنع أي تسريب للمعلومات الحساسة.
  3. حظر تام للبيانات المالية (Zero Financial Disclosure): عدم إرجاع أو عرض أي أسعار، أو إجماليات، أو رسوم توصيل، أو خصومات، أو طرق دفع في شاشة المطبخ لحماية السرية التجارية من طاقم التحضير.
  4. حماية خصوصية العملاء (Customer Privacy): حجب أرقام هواتف وعناوين العملاء الكاملة والاكتفاء باسم العميل فقط.
  5. بيئة عمل وملمس مخصص لطهاة المطبخ (Chef Touch Ergonomics): شاشة تعمل باللمس للأيدي المبللة بأزرار بارتفاع `>= 56px` وأرقام طلبات عملاقة `#1042` وصندوق تحذيرات لملاحظات وتعديلات الشيف.
  6. تنبيه صوتي فوري (Audio Chime): جرس تنبيه رنان ثنائي التردد (D5 -> A5) مبني عبر Web Audio API بدون ملفات MP3 خارجية، مع تحديث تلقائي للطلبات كل 10 ثوانٍ وحساب لحظي لعدادات الوقت مع وميض أحمر للطلبات المتأخرة (`>= 15` دقيقة).
**اللي اتعمل:**
1. **قاعدة البيانات ونظام الأدوار والمصادقة (`Role.KITCHEN`):**
   - إضافة دور `KITCHEN` إلى `enum Role` في `prisma/schema.prisma` ومزامنته مع Supabase Postgres وتوليد Prisma Client.
   - دعم الدور في `src/types/enums.ts` و `src/lib/auth.ts` مع توجيه مباشر للمطبخ عند تسجيل الدخول `/kitchen`.
   - حظر وصول مستخدمي المطبخ إلى `/[locale]/(dashboard)` وتوجيههم الصارم إلى `/[locale]/kitchen`.
   - تقييد صلاحيات دور المطبخ في تغيير حالات الطلب في `src/app/api/orders/[id]/status/route.ts` ليكون محصوراً فقط في `PREPARING` و `READY`.
2. **واجهة برمجة المطبخ وتطهير البيانات الحساسة (`src/app/api/kitchen/orders/route.ts`):**
   - إنشاء مسار `GET /api/kitchen/orders` محمي بالصلاحيات `requireApiRole("OWNER", "MANAGER", "KITCHEN")`.
   - دالة `listKitchenOrders` في `src/services/orders.ts` تستثني من استعلام الـ SQL المباشر كافة الحقول المالية وأرقام الهواتف والعناوين، وترجع طلبات `CONFIRMED` و `PREPARING` مع دعم خيار جلب الطلبات الجاهزة مؤخراً `READY` خلال آخر ساعتين.
   - اختبارات وحدة صارمة في `tests/helpers/kitchen-orders.test.ts` تتحقق بنسبة 100% من عدم وجود أي تسريب مالي أو رقم هاتف وتثبت قواعد انتقال الصلاحيات.
3. **محرك التنبيه الصوتي المستقل (`src/lib/audioAlert.ts`):**
   - محرك توليد نغمات صوتية ثنائية عبر Web Audio API (`playOrderChime`) بترددات 587.33Hz (D5) ثم 880Hz (A5) دون الحاجة لأي ملفات صوتية خارجية.
   - دعم فك حظر تشغيل الصوت في المتصفح `initAudioUnlock` وحفظ حالة كتم الصوت `isAudioMuted` / `setAudioMuted` محلياً.
4. **شاشة المطبخ التفاعلية (`src/components/kitchen/kitchen-screen.tsx`):**
   - شريط علوي غني يتضمن ساعة رقمية لحظية (`HH:MM:SS`)، زر تبديل كتم الصوت، زر ملء الشاشة الكاملة (HTML5 Fullscreen)، وفلاتر سريعة للبراندات.
   - لوحة كانبان تحضير مقسمة إلى عمودين: "في الانتظار" (Queue / CONFIRMED) و "قيد التحضير" (PREPARING) بالإضافة إلى تبويب للطلبات المجهزة مؤخراً (Recently Ready).
   - بطاقات طلبات مخصصة للشيف بأرقام عريضة جداً `#1042`، وكميات بارزة `2x`، وصناديق تحذير لملاحظات الزبائن.
   - أزرار لمس عملاقة بارتفاع `>= 56px` ("بدء التحضير" و "جاهز للتسليم").
   - عداد زمني لحظي يحسب مدة التحضير بالثواني مع تدرج لوني دقيق (عادي < 10 دقائق، تحذيري 10-15 دقيقة، وميض أحمر ناقوس خطر >= 15 دقيقة).
   - تحديث دوري ذكي كل 10 ثوانٍ يكتشف وصول أي طلب جديد ويطلق نغمة التنبيه تلقائياً.
5. **شاشة المخدم والتكامل مع إدارة المستخدمين والهيدر:**
   - إنشاء صفحة المخدم `src/app/[locale]/kitchen/page.tsx` المحمية بـ `requirePageUser(["KITCHEN", "OWNER", "MANAGER"])`.
   - إضافة رابط وصول سريع لشاشة المطبخ في `dashboard-header.tsx` للمالك والمدير.
   - إضافة خيار إنشاء مستخدم بدور `KITCHEN` في نافذة المستخدمين `user-dialog.tsx` وجدول المستخدمين `users-client.tsx` مع تمكين المدير من إدارة حسابات المطبخ بجانب الكاشير.
   - تناظر ترجمة كامل وشامل بين `src/messages/ar.json` و `src/messages/en.json`.
6. **دليل العمليات والتوثيق:**
   - تحديث القسم 3 في `docs/OPERATIONS_MANUAL.md` بدليل تشغيل شاشة المطبخ KDS وقواعد السرية والبيئة اللمسية.
**الملفات المتأثرة:** `prisma/schema.prisma`, `src/types/enums.ts`, `src/lib/auth.ts`, `src/lib/audioAlert.ts`, `src/services/orders.ts`, `src/services/users.ts`, `src/app/api/kitchen/orders/route.ts`, `src/app/api/orders/[id]/status/route.ts`, `src/app/[locale]/kitchen/page.tsx`, `src/components/kitchen/kitchen-screen.tsx`, `src/components/layout/dashboard-header.tsx`, `src/components/users/user-dialog.tsx`, `src/components/users/users-client.tsx`, `src/components/audit/audit-diff-dialog.tsx`, `src/components/audit/audit-table.tsx`, `src/messages/ar.json`, `src/messages/en.json`, `docs/OPERATIONS_MANUAL.md`, `tests/helpers/kitchen-orders.test.ts`, `PROJECT_LOG.md`

## [2026-09-19] إطلاق المرحلة 2B: محرك الطباعة الحرارية المزدوج وإرسال الفواتير بالواتساب بضغطة واحدة (Phase 2B: Dual Thermal Printing & WhatsApp 1-Click Dispatch)
**النوع:** Feature, POS Architecture & Kitchen Ergonomics
**الدافع والمشكلة:**
- لرفع القيمة التجارية والتشغيلية للنظام كمنتج جاهز للبيع للمطاعم والمطابخ السحابية، تطلب العمل حلين أساسيين:
  1. توفير طباعة حرارية فورية متوافقة مع رول 80mm القياسي بدون تعريفات أو برامج وسيطة مدفوعة، وتدعم نمطين منفصلين تماماً: فاتورة العميل (Customer Receipt) بكافة الحسابات والأسعار، وبون تحضير المطبخ (Kitchen Order Ticket - KOT) الموجه للشيف مع حجب كامل وسري للأسعار والحسابات، وخط عريض ضخم لأعداد وأسماء الأصناف وتعديلات الزبائن.
  2. توفير إرسال لحظي لفاتورة الطلب للعميل عبر واتساب بضغطة واحدة (1-Click wa.me Dispatch) مع ضبط تلقائي لصيغة الأرقام المصرية والدولية وتوليد رسالة عربية منسقة بامتياز وبدون تكاليف اشتراكات في بوابات رسائل SMS أو خدمات خارجية.
**اللي اتعمل:**
1. **محرك رسائل الواتساب والتنسيق الذكي (`src/lib/whatsapp.ts`):**
   - دالة `normalizeWhatsAppPhoneNumber` لتطهير أرقام الهواتف وتحويل الأرقام المصرية (`01...`) والأرقام الدولية إلى معيار E.164 (`201...`).
   - دالة `formatWhatsAppReceiptMessage` لبناء رسالة واتساب غنية ومنسقة بالعربية والإيموجي تتضمن ترويسة المتجر، رقم الطلب، البراند، المنصة، قائمة الأصناف مع الكميات والأسعار، تفاصيل المجموع والخصم والتوصيل والإجمالي، العنوان، وملاحظات الطلب.
   - دالة `generateWhatsAppOrderUrl` لتوليد رابط `wa.me` مباشر ومحمي بترميز URL.
   - اختبارات وحدة شاملة في `tests/helpers/whatsapp.test.ts` تغطي الأرقام المحلية والدولية والحالات الشاذة وتنسيق الرسائل واجتيازها بنسبة 100%.
2. **محرك الطباعة الحرارية المزدوج والمحاكاة الحية (`src/components/orders/receipt-ticket-preview.tsx`):**
   - إضافة حالة نمط العرض والطباعة (`ticketMode`: `"customer" | "kitchen_kot"`).
   - توفير مفاتيح تبديل أنيقة (Toolbar Pills) بين فاتورة العميل وبون المطبخ KOT.
   - أزرار إجراءات سريعة: طباعة فاتورة العميل، طباعة بون المطبخ، إرسال واتساب، ونسخ نص الفاتورة أو بون المطبخ للحافظة.
   - تصميم نمط بون المطبخ KOT بحجم خط ضخم (18-20px للكميات، 15-16px للأصناف)، مع صندوق تعليمات وتعديلات الشيف، وإجمالي عدد القطع، والتصفير والحجب التام للأسعار والحسابات والمدفوعات حمايةً للسرية التجارية.
   - إتاحة محاكاة حية على الشاشة لكلا النمطين قبل الطباعة.
3. **أزرار الواتساب السريعة في جدول الطلبات وتفاصيل الطلب (`orders-table.tsx` & `order-details-modal.tsx`):**
   - إضافة زر واتساب مباشر في عمود الإجراءات بجدول الطلبات المكتبي وبطاقات الهاتف المحمول للطلبات التي تحتوي على رقم هاتف العميل.
   - إضافة زر واتساب بجانب رقم الهاتف وفي ترويسة نافذة تفاصيل الطلب `OrderDetailsModal`.
   - إمكانية استعراض وطباعة الفاتورة الحرارية وبون المطبخ مباشرة من داخل نافذة تفاصيل أي طلب عبر زر "عرض الإيصال الحراري".
4. **التناظر في الترجمة والتوثيق وبوابات الجودة:**
   - إضافة كافة مفاتيح الترجمة بالتناظر الدقيق في `src/messages/ar.json` و `src/messages/en.json`.
   - تحديث دليل العمليات `docs/OPERATIONS_MANUAL.md` بإضافة بروتوكول الطباعة الحرارية المزدوجة وبروتوكول إرسال الواتساب.
   - إعادة توليد ملفات الـ PDF التنفيذية بالكامل عبر `scripts/generate-doc-pdfs.ts`.
   - اجتياز بوابات الجودة: `npm run typecheck` (0 أخطاء) واختبارات الـ E2E بالكامل (245 من أصل 245 اختباراً بنجاح).
**الملفات المتأثرة:** `src/lib/whatsapp.ts`, `tests/helpers/whatsapp.test.ts`, `src/components/orders/receipt-ticket-preview.tsx`, `src/components/orders/orders-table.tsx`, `src/components/orders/order-details-modal.tsx`, `src/messages/ar.json`, `src/messages/en.json`, `docs/OPERATIONS_MANUAL.md`, `docs/plans/2026-09-19-phase2b-thermal-printing-whatsapp-plan.md`, `PROJECT_LOG.md`, `docs/PDFs/*`

## [2026-09-19] إطلاق المرحلة 2A: إعدادات المتجر وهوية النظام والفواتير الديناميكية (Phase 2A: Store Profile, White-labeling & Settings)
**النوع:** Feature, Architecture & Multi-Buyer White-labeling
**الدافع والمشكلة:**
- تجهيز النظام للتحول إلى منتج تجاري جاهز للبيع (Commercial Turnkey White-Label Solution) لأي مطعم أو مطبخ سحابي، مما يتطلب تمكين المالك والمدير من تخصيص هوية المتجر واسمه وشعاره ورقم هاتفه ورقمه الضريبي ورسائل الفاتورة والعملة من واجهة تحكم متكاملة دون أي تعديل برمجي أو تدخل فني.
**اللي اتعمل:**
1. **نموذج البيانات وقاعدة البيانات (`StoreSettings`):**
   - إضافة نموذج `StoreSettings` إلى `prisma/schema.prisma` بنمط السجل الفردي المركزي (`id = "default"`).
   - تطبيق التغييرات وتزامنها مع قاعدة بيانات Supabase Postgres بنجاح عبر Prisma.
2. **طبقة الخدمات وسجل التدقيق الذري (`src/services/storeSettings.ts`):**
   - دالة `getStoreSettings()` لجلب الإعدادات مع قيم افتراضية متكاملة في حال عدم وجود سجل مسبق.
   - دالة `updateStoreSettings(userId, input)` لتحديث الإعدادات ذرياً داخل `prisma.$transaction` وتسجيل حدث `AuditAction.UPDATE` على كيان `StoreSettings` مع فروقات القيم (`oldValue` مقابل `newValue`).
3. **طبقة واجهات البرمجة (`src/app/api/settings/route.ts`):**
   - مسار `GET /api/settings` لجلب الإعدادات لكافة الموظفين المصرح لهم.
   - مسار `PATCH /api/settings` لتحديث الإعدادات مع فرض قيود الصلاحيات الصارمة `requireApiRole("OWNER", "MANAGER")` والتحقق من صحة المدخلات بمخطط Zod.
4. **واجهة المستخدم وشاشة الإعدادات (`/settings`):**
   - بناء شاشة Server Component محمية بـ `requirePageUser(["OWNER", "MANAGER"])` في `src/app/[locale]/(dashboard)/settings/page.tsx`.
   - تطوير مكون `SettingsForm` في `src/components/settings/settings-form.tsx` بحاوية قياسية `max-w-[1440px]` وأبعاد أزرار وحقول متناسقة `h-10`.
   - توفير محاكاة تفاعلية حية (80mm Live Thermal Preview) تعرض شكل الفاتورة الحرارية واسم المطعم والشعار والبيانات والرسائل فور تعديلها.
   - إضافة رابط "إعدادات المتجر" بأيقونة `Settings` في شريط التنقل العلوي `dashboard-header.tsx` للمالك والمدير.
   - تناظر ترجمة صارم 100% بين `src/messages/ar.json` و `src/messages/en.json`.
5. **تكامل الفاتورة الحرارية مع الهوية الديناميكية (`receipt-ticket-preview.tsx`):**
   - ربط الفاتورة الحرارية بمصدر الإعدادات اللحظي مع إمكانية تمرير `storeSettings` وتحديث الترويسة والتذييل ديناميكياً بدلاً من النصوص الثابتة.
6. **التوثيق والـ PDFs وبوابات الجودة:**
   - تحديث `docs/DATA_DICTIONARY.md` بإضافة القسم 10 الخاص بنموذج `StoreSettings`.
   - تحديث `docs/API_REFERENCE.md` بإضافة النطاق 13 الخاص بـ `/api/settings`.
   - تحديث `docs/OPERATIONS_MANUAL.md` بإضافة دليل المالك لإدارة إعدادات وهوية المتجر.
   - إعادة تجميع وتوليد ملفات الـ PDF التنفيذية بالكامل عبر `scripts/generate-doc-pdfs.ts`.
   - اجتياز بوابات الجودة: `npm run typecheck` بنسبة 100% (0 أخطاء)، واجتياز سويت الاختبارات الآلية `npm run test:e2e` بنجاح 245 من أصل 245 اختباراً.
**الملفات المتأثرة:** `prisma/schema.prisma`, `src/services/storeSettings.ts`, `src/app/api/settings/route.ts`, `src/app/[locale]/(dashboard)/settings/page.tsx`, `src/components/settings/settings-form.tsx`, `src/components/layout/dashboard-header.tsx`, `src/components/orders/receipt-ticket-preview.tsx`, `src/messages/ar.json`, `src/messages/en.json`, `docs/DATA_DICTIONARY.md`, `docs/API_REFERENCE.md`, `docs/OPERATIONS_MANUAL.md`, `docs/PDFs/*`, `PROJECT_LOG.md`

## [2026-09-17] اعتماد سكربتات التثبيت الصريحة في npm (allowScripts Configuration)
**النوع:** Build & Package Management Security
**الدافع والمشكلة:**
- في إصدارات npm الحديثة على بيئات CI/CD مثل Vercel، تظهر رسائل تحذيرية (`npm warn allow-scripts`) بخصوص الحزم التي تستخدم lifecycle scripts (مثل `@prisma/engines`, `prisma`, `esbuild`, `@swc/core`).
**اللي اتعمل:**
- تعريف كائن `allowScripts` صريحاً داخل `package.json` باعتماد السكربتات الخاصة بالحزم الأساسية الموثوقة للمشروع (`@prisma/engines`, `prisma`, `esbuild`, `@swc/core`, `@parcel/watcher`, `unrs-resolver`).
- اجتياز بوابات الجودة `npm run typecheck` بنجاح (0 أخطاء).
**الملفات المتأثرة:** `package.json`, `PROJECT_LOG.md`

## [2026-09-16] عزل حزم بريزما كحزم خادم خارجية صريحة في Next.js (serverExternalPackages Hardening)
**النوع:** Build & Next.js Bundler Configuration
**الدافع والمشكلة:**
- لمنع Turbopack و Next.js من محاولة تضمين أو فحص ملفات `@prisma/client` أو `prisma` كجزء من حزم العميل أو المتصفح، وتعزيز استبعادها التام.
**اللي اتعمل:**
- إضافة `serverExternalPackages: ["@prisma/client", "prisma"]` داخل `next.config.ts`.
- التحقق من سرعة بناء الإنتاج وتوليد كافة الـ 50 مساراً بنجاح فائق (6.2 ثانية).
- اجتياز بوابات `npm run typecheck` و `npm run build`.
**الملفات المتأثرة:** `next.config.ts`, `PROJECT_LOG.md`

## [2026-09-16] تفعيل توليد عميل بريزما التلقائي لبيئة Vercel و CI/CD (Prisma Generate Automation)
**النوع:** Build & DevOps Invariant
**الدافع والمشكلة:**
- في بيئات النشر السحابي النظيفة (مثل حاويات Vercel الخالية من الـ cache)، يجب التأكد من توليد ملفات عميل بريزما (`.prisma/client`) فور تثبيت الحزم وقبل بدء ترجمة Next.js لمنع أي أخطاء متعلقة بفقدان مكتبة العميل أو ملفات التوليد.
**اللي اتعمل:**
- إضافة سكربت `"postinstall": "prisma generate"` داخل `package.json` لضمان تشغيل التوليد آلياً بعد أي `npm install`.
- تعديل سكربت البناء ليصبح `"build": "prisma generate && next build"` كضمانة مزدوجة حتى في حال تجاوز مرحلة التثبيت.
- اجتياز فحص `npm run typecheck` بنجاح (0 أخطاء).
**الملفات المتأثرة:** `package.json`, `PROJECT_LOG.md`

## [2026-09-16] عزل تعدادات بريزما البرمجية لحل فشل بناء الإنتاج على Vercel (Client-Safe Enums & Browser Bundle Isolation)
**النوع:** Bugfix, Architecture & Build Invariant
**الدافع والمشكلة:**
- أثناء بناء الإنتاج على Vercel (`next build`)، فشل التحزيم مع الخطأ:
  `Module not found: Can't resolve '.prisma/client/index-browser'`
  نتيجة محاولة Webpack تضمين `@prisma/client/index-browser.js` عند استيراد التعدادات (Enums) كقيم تشغيلية (Runtime JavaScript Values) داخل مكونات العميل (`"use client"`) أو المكتبات المشتركة مع المتصفح.
**اللي اتعمل:**
- إنشاء طبقة التعدادات الآمنة للمتصفح `src/types/enums.ts` التي تُصدّر كائنات JavaScript نقية (`as const`) مع أنواع TypeScript المتطابقة بنسبة 100% مع تعدادات بريزما السبعة: `Role`, `OrderStatus`, `PaymentMethod`, `DriverType`, `DiscountStatus`, `CancelReason`, `AuditAction`.
- استبدال استيرادات `@prisma/client` في كافة مكونات الواجهة (`src/components/`), وخطافات React (`src/hooks/use-prep-timer.ts`), ومكتبات المنطق المشتركة (`src/lib/auditDiff.ts`, `src/lib/orderStateMachine.ts`, `src/lib/reports.ts`, `src/lib/closing.ts`).
- تحويل أي استيراد لنماذج بريزما في المكتبات المشتركة إلى استيراد نوعي صريح (`import type { Prisma }`).
- اجتياز جميع بوابات التحقق الإلزامية:
  1. `npm run typecheck` (`tsc --noEmit`): 0 أخطاء.
  2. `npm run build` (`next build` Turbopack): نجح البناء بالكامل وتوليد الـ 50 مساراً.
  3. `npm run test:e2e`: نجاح 245 من أصل 245 اختباراً بنسبة 100%.
**الملفات المتأثرة:** `src/types/enums.ts`, `src/components/**/*`, `src/hooks/use-prep-timer.ts`, `src/lib/auditDiff.ts`, `src/lib/orderStateMachine.ts`, `src/lib/reports.ts`, `src/lib/closing.ts`, `PROJECT_LOG.md`

## [2026-09-16] دمج المخططات البصرية والرسوم الهندسية داخل README.md الرئيسي (Visual Diagrams Integration in README)
**النوع:** Documentation & Project Showcase
**الدافع والمشكلة:**
- إبراز المعمارية الهندسية ومخططات سير العمل بصرياً داخل الصفحة الرئيسية للمستودع على GitHub لتمكين أي زائر أو مستثمر أو مهندس من فهم المنظومة التشغيلية وقواعد الأمان والتدقيق المالي بمجرد فتح المستودع.
**اللي اتعمل:**
- دمج مخططات C4 Level 1 (سياق النظام) و C4 Level 2 (الحاويات والطبقات) في قسم المعمارية.
- إضافة قسم مخصص جديد: `Core Workflows & Operational Diagrams` يضم صور الرسوم البيانية عالية الدقة:
  1. ماكينة حالات الطلب (Order State Machine Flow).
  2. تسلسل أقفال بوستجريس الاستشارية في أوقات الذروة (Advisory Locking Sequence).
  3. دورة التدفق الحسابي والصفرية المالية (Zero-Drift Financial Flow).
  4. شاشة الكانبان ومراحل تحضير السوشي بالمطبخ (Kitchen Kanban Flow).
- استبدال كود الـ ERD بصورة المخطط العلائقي الكامل عالي الدقة لقاعدة البيانات (Entity-Relationship — ERD).
- تحديث فهرس المحتويات (Table of Contents) برابط مباشر للرسوم.
**الملفات المتأثرة:** `README.md`, `PROJECT_LOG.md`

## [2026-09-16] الحزمة الهندسية والتوثيقية الشاملة ومخططات النظام (Comprehensive Engineering Documentation & Visual Blueprints)
**النوع:** Architecture, Documentation & Quality Engineering (MD + Executive PDF)
**الدافع والمشكلة:**
- استكمال المنظومة التوثيقية والهندسية للمشروع لرفع جاهزيته إلى مستوى الأنظمة المؤسسية (Enterprise-Grade)، وتوفير رسوم بيانية تفاعلية (Mermaid) وأدلة تشغيلية ميدانية للمطعم، ومرجع شامل للواجهات وقواعد البيانات، مع توفير نسختين متطابقتين لكل وثيقة: نسخة Markdown تفاعلية ونسخة PDF تنفيذية منسقة للطباعة.
**اللي اتعمل:**
1. **بناء محرك تجميع الـ PDF التنفيذي (`scripts/generate-doc-pdfs.ts`):**
   - تطوير محرك أوتوماتيكي عبر Chromium (Playwright) و Marked لتحويل ملفات الـ Markdown إلى وثائق A4 فاخرة مدعومة بخطوط Inter و Cairo ورسوم Mermaid المتجهة (SVG).
2. **المعمارية ومخططات النظام (`docs/ARCHITECTURE.md` + `docs/PDFs/ARCHITECTURE.pdf`):**
   - مخطط C4 Level 1 (سياق النظام) ومخطط C4 Level 2 (الحاويات والطبقات).
   - مخطط ماكينة حالات الطلب (Order State Machine Flowchart).
   - مخطط تسلسل التزامن وقفل بوستجريس الاستشاري لأوقات الذروة (`pg_advisory_xact_lock`).
   - مخطط التدفق الحسابي والصفرية المالية (`netCash = totalCash - totalExpenses`).
3. **دليل التشغيل الميداني للمطعم (`docs/OPERATIONS_MANUAL.md` + `docs/PDFs/OPERATIONS_MANUAL.pdf`):**
   - دليل تشغيل الكاشير السريع (<30 ثانية لكل طلب)، دليل شاشة المطبخ والكانبان ونبضات التحذير، دليل مدير الوردية، ودليل المالك والمطابقة المالية.
4. **المرجع الشامل لواجهات البرمجة (`docs/API_REFERENCE.md` + `docs/PDFs/API_REFERENCE.pdf`):**
   - توثيق تفصيلي لـ 40 مسار REST API عبر 12 نطاقاً مع مخططات التحقق Zod وثوابت الأمان.
5. **قاموس البيانات ومخطط بوستجريس (`docs/DATA_DICTIONARY.md` + `docs/PDFs/DATA_DICTIONARY.pdf`):**
   - توثيق الـ 15 نموذجاً و 7 تعدادات (Enums) ومصفوفة الفهارس B-Tree.
6. **دليل النشر والبنية السحابية والتعافي (`docs/DEPLOYMENT_GUIDE.md` + `docs/PDFs/DEPLOYMENT_GUIDE.pdf`):**
   - إعدادات Vercel و Supabase Pooler (:6543) مقابل Direct (:5432)، خطة التعافي من الكوارث (PITR و pg_dump)، وبروتوكول بدء أول حساب مالك.
7. **تحديث `README.md`:** إضافة جدول الروابط المزدوجة (Markdown و PDF) لكافة الوثائق.
**الملفات المتأثرة:** `docs/ARCHITECTURE.md`, `docs/OPERATIONS_MANUAL.md`, `docs/API_REFERENCE.md`, `docs/DATA_DICTIONARY.md`, `docs/DEPLOYMENT_GUIDE.md`, `docs/PDFs/*`, `scripts/generate-doc-pdfs.ts`, `README.md`, `PROJECT_LOG.md`

## [2026-09-16] إزالة البيانات الحساسة وملف المبيعات وتحديث قواعد التجاهل (Sensitive Data Removal & Gitignore Hardening)
**النوع:** Security & Data Privacy
**الدافع والمشكلة:**
- استبعاد ملفات المبيعات الفعلية وعروض الأسعار والبيانات الحساسة الخاصة بالعميل من مستودع GitHub لمنع تسريب أي بيانات تشغيلية أو أرقام هواتف عملاء أو اتفاقيات مالية.
**اللي اتعمل:**
- حذف ملف المبيعات الفعلي للعميل `النسخة الرسمية للمبيعات .xlsx` من Git والمشروع.
- حذف ملف عرض المشروع `docs/client-proposal-2026-08-25.md` لاحتوائه على أسماء وأسعار وتفاصيل مالية تعاقدية.
- تعزيز ملف `.gitignore` بقواعد صارمة تمنع رفع أي ملفات إكسل أو جداول بيانات أو عروض أسعار مستقبلاً (`*.xlsx`, `*.xls`, `*.csv`, `*.tsv`, `*مبيعات*`, `docs/client-proposal*`).
- اجتياز بوابات الجودة: `npm run typecheck` (0 errors) و `npm run test:e2e` (245/245 passed 100%).
**الملفات المتأثرة:** `النسخة الرسمية للمبيعات .xlsx`, `docs/client-proposal-2026-08-25.md`, `.gitignore`, `PROJECT_LOG.md`

## [2026-09-16] إنشاء ملف README.md الشامل والاحترافي للمشروع (Comprehensive Project README)
**النوع:** Documentation & Project Identity
**الدافع والمشكلة:**
- إنشاء ملف README.md احترافي وشامل يعكس هوية المشروع الكاملة ومستواه الهندسي الفعلي، ويكون مرجعاً أولياً لأي مطور أو متخذ قرار يتعامل مع المشروع لأول مرة.
**اللي اتعمل:**
- إنشاء `README.md` مفصل ومتكامل يغطي:
  1. ملخص تنفيذي مع شارات (Badges) للتقنيات والاختبارات.
  2. وصف نموذج الدارك كيتشن والبراندات والمنصات الست.
  3. قائمة مفصلة بالميزات الرئيسية: POS، المحرك المالي، التحليلات، CRM العملاء، الأمان والتدقيق، والترجمة.
  4. جدول التقنيات المستخدمة (Tech Stack) بالإصدارات.
  5. رسم بياني للمعمارية ومبدأ الفصل الصارم بين الطبقات (Strict SoC).
  6. مخطط ER Diagram بـ Mermaid لقاعدة البيانات (15 نموذج و 7 تعداد).
  7. دليل التثبيت والتشغيل (Getting Started) مع متغيرات البيئة.
  8. شجرة هيكل المشروع التفصيلية (176 ملف مصدري).
  9. مرجع واجهات البرمجة (40 مسار API عبر 12 نطاق).
  10. ملخص منظومة الاختبارات الخماسية (373+ اختبار) مع جدول قياسات الأداء NFR.
  11. جدول مساحات الترجمة الـ 15 وثوابت التناظر الصارم.
  12. مرجع الأوامر (Scripts) والمبادئ المعمارية (Design Principles).
**الملفات المتأثرة:** `README.md`, `PROJECT_LOG.md`

## [2026-09-16] حفظ واعتماد التقرير الشامل لمنظومة الاختبارات الخماسية (Comprehensive Testing Report Preservation)
**النوع:** Documentation & Quality Assurance (Permanent Artifact)
**الدافع والمشكلة:**
- حفظ واعتماد التقرير التنفيذي والفني الكامل لمنظومة الاختبارات الخماسية في مستند دائم ومفهرس داخل التوثيق الرسمي للنظام (`docs/TESTING_REPORT.md`) ليكون مرجعاً هندسياً وتنفيذياً لمتخذي القرار وفرق التطوير.
**اللي اتعمل:**
- إنشاء وحفظ وثيقة التقرير الشامل `docs/TESTING_REPORT.md`:
  1. ملخص تنفيذي يبرز نجاح الأعمدة الخمسة (373+ اختبار بنسبة اجتياز 100%).
  2. تفصيل دقيق لكل عمود: المنطق وحالات الاستخدام (245 اختبار)، المتصفح الحقيقي Playwright (47 سيناريو)، أمان الواجهات والحصانة (70 اختبار)، الصفرية المالية والتطابق المحاسبي (3 سويتات / 10,000 طلب)، والتزامن والتابلت وقياسات الأداء NFR (11 اختبار).
  3. جدول المشكلات المعمارية المكتشفة والحلول الجذرية (سباق ترقيم الطلبات وقفل المعاملة، وتمدد التابلت وحاوية Flexbox، وتوسيع نافذة سجل التدقيق).
  4. مصفوفة الأوامر التشغيلية وبوابات الجودة في `package.json`.
  5. الثوابت الصارمة المحققة (No Hard Delete، Native Excel، صفرية تسريب الكاش، 100% دليفري).
- اجتياز بوابات الجودة: `npm run typecheck` (0 errors) و `npm run test:e2e` (245/245 passed 100%).
**الملفات المتأثرة:** `docs/TESTING_REPORT.md`, `PROJECT_LOG.md`

## [2026-09-16] المشغلات الموحدة للاختبارات وبوابة التحقق الشاملة (Task 22: Unified Test Runners & Full Quality Gate Suite)
**النوع:** Test Architecture & CI Quality Gates (Red -> Green)
**الدافع والمشكلة:**
- استكمال المهمة الأخيرة 22 من الخطة الشاملة للاختبارات (Task 22: Unified Test Runner) بإنشاء مشغلات مركزية موحدة للأعمدة الخمسة (Logic Tests, Security Tests, Stress & Performance Tests, Browser E2E Tests) ودمجها بسلاسة في `package.json`.
**اللي اتعمل:**
- إنشاء مشغل اختبارات الأمان الموحد `tests/security/run-security.ts`:
  - يشغل بالتتابع اختبارات اختراق الصلاحيات (`rbac-penetration.test.ts` - 64 اختبار) واختبارات الحصانة وعدم الحذف (`immutability.test.ts` - 6 اختبارات).
- إنشاء مشغل اختبارات الإجهاد والأداء الموحد `tests/stress/run-stress.ts`:
  - يشغل بالتتابع الفحص المالي العشوائي (`financial-fuzzer.test.ts` - 3 اختبارات / 10,000 طلب)، واختبار التزامن وقفل السباق (`concurrency.test.ts` - 10 طلبات متزامنة)، واختبارات قياس الأداء (`performance.test.ts` - 6 معايير NFR).
- إنشاء المشغل الشامل للأعمدة الخمسة `tests/run-all-pillars.ts` وربطه بأمر `npm run test:all`:
  - العمود 1: المنطق وانتقالات الحالات (`npm run test:e2e` — 245 اختبار منطقي).
  - العمود 2: أمان واجهات البرمجة وفرض الصلاحيات والحصانة (`npm run test:security` — 70 اختبار أمان).
  - العمود 3 و 4: التطابق المالي والتزامن والقياسات غير الوظيفية (`npm run test:stress` — 10 اختبارات إجهاد وتزامن وأداء).
  - العمود 5: استجابة الشاشات والتابلت بالمتصفح الحقيقي (`npm run test:pw:tablet` — 4 اختبارات Playwright).
- تحديث أوامر `package.json` بإضافة `test:security`, `test:stress`, `test:all`.
- اجتياز بوابات الجودة بالكامل:
  - تشغيل واجتياز `npm run test:security` بنسبة 100%.
  - تشغيل واجتياز `npm run test:stress` بنسبة 100%.
  - `npm run typecheck` (0 errors).
  - `npm run test:e2e` (245/245 passed 100%).
**الملفات المتأثرة:** `package.json`, `tests/security/run-security.ts`, `tests/stress/run-stress.ts`, `tests/run-all-pillars.ts`, `PROJECT_LOG.md`

## [2026-09-16] اختبارات قياس الأداء ومعايير الاستجابة غير الوظيفية (Task 21: NFR Performance Benchmarks)
**النوع:** Performance Benchmarking & NFR Compliance Testing (Red -> Green)
**الدافع والمشكلة:**
- تنفيذ المهمة 21 من المرحلة الخامسة (Task 21: Performance Benchmarks) للتحقق من مطابقة النظام لكافة حدود ومعايير الأداء والزمن المحددة في وثيقة المتطلبات غير الوظيفية (`docs/NON_FUNCTIONAL_REQUIREMENTS.md` §1 Performance):
  1. زمن تحميل لوحة التحكم الرئيسية وملخص العمليات < 2 ثانية (NFR: < 2000ms).
  2. زمن الاستعلامات الحسابية المعقدة وتجميع التقارير لـ 30 يوماً < 3 ثوانٍ (NFR: < 3000ms).
  3. زمن استعلام وإدراج قوائم الإغلاق اليومي للورديات < 3 ثوانٍ (NFR: < 3000ms).
  4. كفاءة معالجة المعاملة الكاملة لإنشاء الطلب مع حجز القفل التسلسلي والتدقيق الذري واسترجاعه السريع.
  5. سرعة استرجاع وفهرسة قاعدة بيانات العملاء وحساب RFM.
  6. كفاءة المعالجة الحسابية الصفرية في الذاكرة لـ 10,000 عملية مالية.
**اللي اتعمل:**
- إنشاء وتنفيذ سويت قياس الأداء `tests/stress/performance.test.ts`:
  - `PERF-01`: قياس زمن جلب مؤشرات لوحة التحكم (`getDashboardOverview`) -> اجتاز في ~411ms (أقل بكثير من سقف 2000ms).
  - `PERF-02`: قياس زمن التجميع الإحصائي لتقارير 30 يوماً (`getReportsData`) -> اجتاز في ~438ms (أقل بكثير من سقف 3000ms).
  - `PERF-03`: قياس زمن استعلام سجلات الإغلاق اليومي (`listDailyClosings`) -> اجتاز في ~219ms (أقل من سقف 3000ms).
  - `PERF-04`: قياس دورة المعاملة الكاملة لإنشاء الطلب مع قفل PostgreSQL الاستشاري وسجل التدقيق واسترجاع الطلب المنشأ -> اجتازت في ~1900ms للإنشاء واسترجاع فوري في ~350ms.
  - `PERF-05`: قياس استعلام دليل العملاء مع الفلترة والترقيم وتقسيم RFM (`listCustomers`) -> اجتاز في ~162ms.
  - `PERF-06`: قياس سرعة معالجة الحسابات المالية في الذاكرة لـ 10,000 طلب (`calculateOrderTotals`) -> اجتاز في 10.3ms فقط (أسرع بـ 19 ضعفاً من حد الـ 200ms).
- تنظيف السجلات الاختبارية المتولدة في كتلة `finally` لضمان نظافة قاعدة البيانات.
- اجتياز بوابات الجودة بالكامل:
  - تشغيل واجتياز سويت قياس الأداء: 6/6 passed (3.14s).
  - `npm run typecheck` (0 errors).
  - `npm run test:e2e` (245/245 passed 100%).
**الملفات المتأثرة:** `tests/stress/performance.test.ts`, `PROJECT_LOG.md`

## [2026-09-16] اختبارات الاستجابة لأجهزة التابلت وحل تمدد العرض الأفقي (Task 20: Tablet Responsive Layout & Flexbox Overflow Fix)
**النوع:** Responsive Layout & Tablet Compatibility Testing (Red -> Green)
**الدافع والمشكلة:**
- تنفيذ المهمة 20 من المرحلة الخامسة (Task 20: Responsive / Tablet Viewport Testing) للتحقق من توافق النظام وسلاسة عرضه على شاشات التابلت وآيباد المطبخ والكاشير (iPad Pro 11 - 834x1194).
- كشف فحص التابلت الآلي عن وجود تمدد أفقي زائد (Horizontal Scroll / Viewport Overflow بمقدار 30 بكسل) في صفحة العملاء يؤدي لتجاوز عرض الصفحة حدود شاشة الجهاز (`scrollWidth > clientWidth`).
**اللي اتعمل:**
- تشخيص وحل فخ Flexbox الكلاسيكي (`min-width: auto` على العناصر الحاوية للجداول ذات `overflow-x-auto`):
  1. إضافة `w-full min-w-0` إلى عنصر `<main>` الرئيسي في `src/app/[locale]/(dashboard)/layout.tsx` لاحتواء العرض ومنع تمدد الشاشات الفرعية.
  2. تحسين استجابة شريط الفلاتر `src/components/customers/customer-filter-bar.tsx` باستخدام `lg:flex-row` و `flex-wrap` بدلاً من `sm:flex-row` لمنع تزاحم وتراص عناصر البحث على شاشات التابلت الرأسية.
  3. إضافة `min-w-0` إلى حاوية `src/components/customers/customers-client.tsx` ومغلف الجدول في `src/components/customers/customer-table.tsx`.
- إعداد مشروع `tablet` في `playwright.config.ts` بدقة 834×1194 باستخدام Chromium.
- إنشاء وتنفيذ سويت اختبارات التابلت `tests/playwright/responsive.spec.ts`:
  - `RESP-01`: فحص انعدام التمدد الأفقي لشاشة عرض المطبخ (`scrollWidth <= clientWidth`).
  - `RESP-02`: فحص سلامة استجابة نافذة إضافة الطلب على التابلت وإمكانية التمرير بداخلها.
  - `RESP-03`: فحص صفحة العملاء وتأكيد التمرير الأفقي المحصور داخل الجدول بدون تمدد عرض الصفحة الرئيسية.
  - `RESP-04`: فحص صفحة التقارير والرسوم البيانية وتناسقها التام على أبعاد التابلت.
- اجتياز بوابات الجودة بالكامل:
  - تشغيل واجتياز سويت التابلت: 4/4 passed (32.2s).
  - `npm run typecheck` (0 errors).
  - `npm run test:e2e` (245/245 passed 100%).
**الملفات المتأثرة:** `playwright.config.ts`, `src/app/[locale]/(dashboard)/layout.tsx`, `src/components/customers/customer-filter-bar.tsx`, `src/components/customers/customer-table.tsx`, `src/components/customers/customers-client.tsx`, `tests/playwright/responsive.spec.ts`, `PROJECT_LOG.md`

## [2026-09-16] اختبارات إجهاد وتزامن أوقات الذروة وقفل الترقيم التسلسلي الحصري (Task 19: Rush Hour Concurrency Simulation)
**النوع:** Concurrency & Rush Hour Stress Testing (Red -> Green)
**الدافع والمشكلة:**
- بدء المرحلة الخامسة من الخطة الشاملة (Phase 5: Concurrency & Stress) باختبار إنشاء طلبات متزامنة في نفس اللحظة (10 طلبات متزامنة تحاكي ضغط الذروة). كشف الاختبار عن ثغرة سباق تنافسي (Race Condition) عند إنشاء الطلبات تؤدي لفشل القيد الفريد `Unique constraint failed: Order_orderNumber_key` نتيجة قراءة نفس العدد `count` بالتوازي قبل اعتماد المعاملات.
**اللي اتعمل:**
- ترقية محرك توليد أرقام الطلبات `generateOrderNumber` في `src/services/orders.ts`:
  1. الاستحواذ على قفل استشاري للمعاملة `pg_advisory_xact_lock(hashtext('order_seq_YYYYMMDD'))` على مستوى قاعدة بيانات PostgreSQL لمنع التداخل والتضارب بين المعاملات المتزامنة أثناء توليد الرقم.
  2. الاستعلام عن أعلى رقم تسلسلي مسجل اليوم (`orderBy: { orderNumber: "desc" }`) بدلاً من مجرد العد البسيط.
  3. دعم حلقة إعادة محاولة ذكية (Retry Loop up to 3 attempts) في `createOrder` مع تأخير زمني عشوائي (Jitter) لمعالجة أي تنافس نادر.
  4. زيادة مهلة المعاملات التفاعلية إلى `{ timeout: 25000, maxWait: 15000 }` لضمان إتمام طوابير الذروة السحابية بنجاح.
- إنشاء وتنفيذ سويت اختبار التزامن `tests/stress/concurrency.test.ts`:
  - `STRESS-01`: إطلاق 10 طلبات في نفس اللحظة والتحقق من نجاحها جميعاً وحصول كل طلب على رقم تسلسلي متسلسل وفريد 100% بدون أي تكرار أو تصادم (`ORD-YYYYMMDD-XXXX`).
- اجتياز بوابات الجودة بالكامل:
  - تشغيل واجتياز سويت التزامن: 1/1 passed (19.5s).
  - `npm run typecheck` (0 errors).
  - `npm run test:e2e` (245/245 passed 100%).
**الملفات المتأثرة:** `src/services/orders.ts`, `tests/stress/concurrency.test.ts`, `PROJECT_LOG.md`

## [2026-09-16] اختبارات الصفرية والتطابق المالي واختبار الإجهاد العشوائي (Task 17 & 18: Financial Invariant Fuzzing & Shift Closing Cross-Validation)
**النوع:** Financial Invariant Fuzzing & Stress Testing (Red -> Green)
**الدافع والمشكلة:**
- تنفيذ المرحلة الرابعة من الخطة الشاملة (Phase 4: Financial Invariant Fuzzing) باختبار المحركات المالية والحسابية تحت أقصى درجات الضغط والبيانات العشوائية غير المتوقعة لضمان الصفرية التامة لأي تسريب نقدي أو انحراف في التقريب (Zero-drift / Zero Cash Leak) وفق متطلبات الـ SRS (FR-CLOSE-02..04, FR-ORD-12).
**اللي اتعمل:**
- إنشاء وتنفيذ سويت الفحص المالي العشوائي `tests/stress/financial-fuzzer.test.ts`:
  - `FUZZ-01`: توليد وفحص 10,000 طلب عشوائي لدارك كيتشن مع تنوع الأصناف، الخصومات، أسطول التوصيل (التصفير التام لرسوم توصيل أسطول التطبيقات `driverType === APP`)، وطرق الدفع (كاش، فيزا، أونلاين). التأكد من التطابق التام لمعادلة الإيراد الإجمالي `totalCash + totalVisa + totalOnline === totalRevenue`، وخلو المجموع من أي قيم سالبة حتى لو تجاوز الخصم قيمة الطلب.
  - `FUZZ-02`: فحص استقرار دالة التقريب النقدي `roundCurrency` عبر 100,000 رقم عشوائي بفاصلة عائمة والتأكد من انعدام الانحراف (>0.01).
  - `FUZZ-03`: مطابقة إغلاق الوردية عبر 500 وردية عشوائية وتأكيد المعادلة المحاسبية الحتمية `netCash === totalCash - totalExpenses` واستبعاد الطلبات الملغاة كلياً من الإيرادات والرسوم.
- اجتياز بوابات الجودة بالكامل:
  - تشغيل واجتياز سويت الفحص المالي: 3/3 passed (101.3ms).
  - `npm run typecheck` (0 errors).
  - `npm run test:e2e` (245/245 passed 100%).
**الملفات المتأثرة:** `tests/stress/financial-fuzzer.test.ts`, `PROJECT_LOG.md`

## [2026-09-16] اختبارات عدم الحذف التام وفرض حصانة السجلات والتتبع (Task 16: No-Hard-Delete & Immutability Tests)
**النوع:** Security & Immutability Verification (Red -> Green)
**الدافع والمشكلة:**
- استكمال المرحلة الثالثة من الخطة الشاملة (Phase 3: API Security & Immutability) بالتحقق برمجياً من المبدأ الإرشادي الأساسي للنظام (No Hard Delete Invariant): منع حذف أي أوردر نهائياً، إلزامية سبب الإلغاء، حظر التعديل أو الحذف على سجل التدقيق ومسارات العملاء (HTTP 405 Method Not Allowed)، وتأكيد اتباع جداول التوصيف والقوائم لنمط الحذف المنطقي (`isActive=false`).
**اللي اتعمل:**
- إنشاء وتنفيذ سويت اختبارات الحصانة وعدم الحذف `tests/security/immutability.test.ts`:
  - `SEC-NODELETE-01`: التأكد من عدم تصدير أي دوال حذف نهائي (`DELETE`) في مسارات طلبات الأوردر (`/api/orders`, `/api/orders/[id]`) أو طبقة الخدمات (`services/orders.ts`).
  - `SEC-NODELETE-02`: التحقق من إلزامية سبب الإلغاء الصريح (`CancelReason`) في ماكينة الحالات (`assertTransition`) ومنع الإلغاء بدونه.
  - `SEC-NODELETE-03`: التحقق من الحصانة التامة لدليل العملاء وردع طلبات `DELETE` بـ HTTP 405 Method Not Allowed.
  - `SEC-AUDIT-01`: التحقق من الحصانة التامة لسجل المراقبة والتدقيق وردع كافة عمليات التعديل والحذف (`POST`, `PUT`, `PATCH`, `DELETE`) بـ HTTP 405 Method Not Allowed وخلو طبقة الخدمة من أي دوال حذف.
  - `SEC-EDIT-01`: التحقق من ثبات الحالات النهائية (`DELIVERED`, `CANCELLED`) ومنع الانتقال العكسي لحالات الطلب.
  - `SEC-LOOKUP-01`: التحقق من نمط الحذف المنطقي (`isActive=false`) لجداول المنيو والمستخدمين.
- اجتياز بوابات الجودة بالكامل:
  - تشغيل واجتياز سويت الحصانة: 6/6 passed (563.9ms).
  - `npm run typecheck` (0 errors).
  - `npm run test:e2e` (245/245 passed 100%).
**الملفات المتأثرة:** `tests/security/immutability.test.ts`, `PROJECT_LOG.md`

## [2026-09-16] اختبارات أمان واجهات البرمجة واختراق مصفوفة الصلاحيات (Task 15: API Security & RBAC Penetration Tests)
**النوع:** Security & RBAC Penetration Testing (Red -> Green)
**الدافع والمشكلة:**
- بدء المرحلة الثالثة من الخطة الشاملة (Phase 3: API Security & Immutability) بإنشاء سويت اختبارات اختراق واختبار مصفوفة الصلاحيات الصارمة (RBAC Matrix) على كافة مسارات الـ API بالسيستم، للتأكد برمجياً من حظر أي وصول غير موثق (HTTP 401 Unauthorized) وردع أي محاولة تجاوز للأدوار والصلاحيات (HTTP 403 Forbidden) وفق متطلبات الـ SRS (FR-AUTH-02, FR-MENU-05, FR-RPT-07, FR-AUD-03, FR-USR-04, FR-ORD-04).
**اللي اتعمل:**
- إنشاء وتنفيذ سويت اختبارات الاختراق الأمني `tests/security/rbac-penetration.test.ts`:
  - تغطية 16 مسار API حي وحرج (القوائم والمنتجات، التقارير والتحليلات، سجل المراقبة، المستخدمين، الأسطول ومناطق التوصيل، أنواع المصروفات، اعتماد الخصومات المالية، إعادة فتح الوردية، ودليل العملاء والطلبات).
  - اختبار كل مسار تحت 3 سيناريوهات أمنية:
    1. `SEC-RBAC-01`: الطلبات غير الموثقة (Unauthenticated) والتأكد من إرجاع HTTP 401.
    2. `SEC-RBAC-02`: الأدوار غير المصرحة (Unauthorized Roles) والتأكد من الحظر بـ HTTP 403.
    3. `SEC-RBAC-03`: الأدوار المصرحة (Authorized Roles) والتأكد من قبول الطلب وعدم إرجاع 401 أو 403.
  - إجمالي 64 فحصاً واختبار اختراق أمني ناجح بنسبة 100%.
- اجتياز بوابات الجودة بالكامل:
  - تشغيل واجتياز سويت الاختراق: 64/64 passed (417.8ms).
  - `npm run typecheck` (0 errors).
  - `npm run test:e2e` (245/245 passed 100%).
**الملفات المتأثرة:** `tests/security/rbac-penetration.test.ts`, `PROJECT_LOG.md`

## [2026-09-15] اختبارات المتصفح الحقيقية للتناظر اللغوي واتجاهات النصوص وتدقيق مفاتيح الترجمة (Task 13: i18n & RTL/LTR Browser Tests)
**النوع:** Browser E2E & i18n Verification (Red -> Green)
**الدافع والمشكلة:**
- استكمال المرحلة الثانية من الخطة الشاملة بالتحقق في المتصفح من فرض اتجاه النصوص الصحيح (`dir="rtl"` و `lang="ar"` في النسخة العربية، و `dir="ltr"` و `lang="en"` في النسخة الإنجليزية) على عنصر جذر الصفحة `<html>`، والتحقق من التبديل السلس بين اللغتين عبر المكوّن الموحد `LanguageSwitcher` مع نمط مسار اللغة `as-needed`، وإجراء فحص وتدقيق كامل لـ console المتصفح عبر 10 شاشات رئيسية في اللغتين لضمان الصفرية المطلقة لأخطاء `MISSING_MESSAGE`.
**اللي اتعمل:**
- إنشاء وتنفيذ سويت اختبارات التناظر اللغوي في المتصفح `tests/playwright/i18n.spec.ts`:
  - `PW-I18N-01`: التحقق من اتجاه الصفحة العربية `dir="rtl"` ولغة المستند `lang="ar"`.
  - `PW-I18N-02`: التحقق من اتجاه الصفحة الإنجليزية `dir="ltr"` ولغة المستند `lang="en"`.
  - `PW-I18N-03`: التبديل الحي بين اللغتين (عربي -> إنجليزي -> عربي) بسلاسة والتأكد من تحديث اتجاه النصوص والسمات بدقة دون فقدان الصفحة الحالية.
  - `PW-I18N-04`: تدقيق شامل لكونسول المتصفح عبر 10 مسارات رئيسية ثنائية اللغة والتأكد من عدم وجود أي خطأ `MISSING_MESSAGE` نهائياً.
- اجتياز بوابات الجودة بالكامل:
  - تشغيل واجتياز سويت Playwright للترجمة: 4/4 passed (46.1s).
  - `npm run typecheck` (0 errors).
  - `npm run test:e2e` (245/245 passed 100%).
**الملفات المتأثرة:** `tests/playwright/i18n.spec.ts`, `PROJECT_LOG.md`

## [2026-09-15] اختبارات المتصفح الحقيقية لإدارة المستخدمين والصلاحيات وحظر الكاشير (Task 12: User Management Browser Tests)
**النوع:** Browser E2E & User Administration (Red -> Green)
**الدافع والمشكلة:**
- استكمال المرحلة الثانية من الخطة الشاملة باختبار واجهة إدارة المستخدمين والحسابات (`/ar/users`) للمالك، وتأكيد فرض حظر الكاشير التام وإعادة توجيهه تلقائياً، والتحقق من بطاقات إحصائيات المستخدمين (الإجمالي والنشطين)، والبحث المباشر، وفتح نافذة إنشاء مستخدم جديد (`UserDialog`).
**اللي اتعمل:**
- إنشاء وتنفيذ سويت اختبارات المستخدمين في المتصفح `tests/playwright/users.spec.ts`:
  - `PW-USR-01`: استعراض المالك للوحة إدارة المستخدمين وظهور بطاقات إحصائيات الحسابات وجدول المستخدمين.
  - `PW-USR-02`: التحقق من الحظر الصارم للكاشير وإعادة توجيهه خارج صفحة `/users` (`FR-USR-04`).
  - `PW-USR-03`: قدرة المالك على فتح نافذة "إضافة مستخدم جديد" والتحقق من ظهور حقول الاسم والبريد والدور الصلاحي وإمكانية الإغلاق.
  - `PW-USR-04`: تفاعل شريط البحث وفلترة قائمة المستخدمين بالاسم أو البريد الإلكتروني.
- اجتياز بوابات الجودة بالكامل:
  - تشغيل واجتياز سويت Playwright للمستخدمين: 4/4 passed (20.3s).
  - `npm run typecheck` (0 errors).
  - `npm run test:e2e` (245/245 passed 100%).
**الملفات المتأثرة:** `tests/playwright/users.spec.ts`, `PROJECT_LOG.md`

## [2026-09-15] اختبارات المتصفح الحقيقية لسجل تدقيق ومراقبة العمليات ومفتش الفوارق (Task 11: Audit Log Browser Tests)
**النوع:** Browser E2E & Audit Inspection (Red -> Green)
**الدافع والمشكلة:**
- استكمال المرحلة الثانية من الخطة الشاملة باختبار واجهة سجل المراقبة والتدقيق (`/ar/audit`) للمالك حصرياً عبر متصفح Chromium الحقيقي، وتأكيد فرض حظر الكاشير والمدير من الوصول إلى السجل وإعادة توجيههما تلقائياً، والتحقق من بطاقات مؤشرات العمليات، وفلاتر الأنشطة، وفتح نافذة فحص الفوارق الدلالية (`AuditDiffDialog`).
**اللي اتعمل:**
- إنشاء وتنفيذ سويت اختبارات سجل المراقبة في المتصفح `tests/playwright/audit.spec.ts`:
  - `PW-AUD-01`: استعراض المالك للوحة سجل المراقبة وظهور 4 بطاقات مؤشرات الأداء، وجدول العمليات أو شاشة السجلات الفارغة.
  - `PW-AUD-02`: التحقق من الحظر الصارم للمدير وإعادة توجيهه خارج صفحة `/audit` (`FR-AUD-03`).
  - `PW-AUD-03`: التحقق من الحظر الصارم للكاشير وإعادة توجيهه خارج صفحة `/audit` (`FR-AUD-03`).
  - `PW-AUD-04`: تفاعل المالك مع فلاتر النطاق الزمني وفتح نافذة "فحص الفارق" والتأكد من فتح الديالوج وإغلاقه بسلاسة.
- اجتياز بوابات الجودة بالكامل:
  - تشغيل واجتياز سويت Playwright لسجل المراقبة: 4/4 passed (25.1s).
  - `npm run typecheck` (0 errors).
  - `npm run test:e2e` (245/245 passed 100%).
**الملفات المتأثرة:** `tests/playwright/audit.spec.ts`, `PROJECT_LOG.md`

## [2026-09-15] اختبارات المتصفح الحقيقية لدليل العملاء والملف التعريفي وتصدير الإكسل (Task 10: Customer CRM Browser Tests)
**النوع:** Browser E2E & Customer CRM (Red -> Green)
**الدافع والمشكلة:**
- استكمال المرحلة الثانية من الخطة الشاملة باختبار واجهة دليل العملاء والـ CRM (`/ar/customers`) وملف العميل التعريفي وسجل طلباته السابقة (`/ar/customers/[id]`)، والتحقق من بطاقات مؤشرات العملاء، والبحث الديناميكي، والتنقل السلس للملف التعريفي، وتنزيل شيت الإكسل الأصلي `.xlsx`.
**اللي اتعمل:**
- إنشاء وتنفيذ سويت اختبارات العملاء في المتصفح `tests/playwright/customers.spec.ts`:
  - `PW-CUST-01`: استعراض الكاشير لدليل العملاء وظهور بطاقات مؤشرات العملاء، والترويسة، وجدول البيانات.
  - `PW-CUST-02`: فلترة قائمة العملاء تلقائياً وبشكل غير متزامن عبر حقل البحث بالاسم أو رقم الهاتف.
  - `PW-CUST-03`: الانتقال من جدول العملاء إلى صفحة الملف التعريفي للعميل والتحقق من ظهور بيانات الهاتف، محرر الملاحظات، وجدول سجل الطلبات.
  - `PW-CUST-04`: النقر على زر تصدير إكسل والتقاط حدث التنزيل والتأكد من تحميل ملف Microsoft Excel أصلي بامتداد `.xlsx`.
- اجتياز بوابات الجودة بالكامل:
  - تشغيل واجتياز سويت Playwright للعملاء: 4/4 passed (26.5s).
  - `npm run typecheck` (0 errors).
  - `npm run test:e2e` (245/245 passed 100%).
**الملفات المتأثرة:** `tests/playwright/customers.spec.ts`, `PROJECT_LOG.md`

## [2026-09-15] اختبارات المتصفح الحقيقية للتقارير والتحليلات وعزل الكاشير وتصدير الإكسل الأصلي (Task 9: Reports & Native XLSX Export Browser Tests)
**النوع:** Browser E2E & Reports Analytics (Red -> Green)
**الدافع والمشكلة:**
- استكمال المرحلة الثانية من الخطة الشاملة باختبار واجهة التقارير التشغيلية والتحليلات الشاملة (`/ar/reports`) عبر متصفح Chromium الحقيقي، وتأكيد التحقق من الصلاحيات الصارمة وإعادة توجيه الكاشير إلى صفحة الأوردرات فوراً، والتأكد من عمل ألسنة التحليلات (المبيعات، المنتجات الأكثر مبيعاً، المدفوعات)، وتأكيد تنزيل شيت الإكسل الأصلي `.xlsx`.
**اللي اتعمل:**
- إنشاء وتنفيذ سويت اختبارات التقارير في المتصفح `tests/playwright/reports.spec.ts`:
  - `PW-RPT-01`: استعراض مدير التشغيل لصفحة التقارير وظهور الترويسة، وألسنة التحليلات السبعة، وشريط فلاتر النطاق الزمني والبراند والمنصة.
  - `PW-RPT-02`: التحقق من الحظر الصارم وإعادة التوجيه الفوري للكاشير خارج صفحة التقارير نحو صفحة الطلبات.
  - `PW-RPT-03`: التبديل للسان "المنتجات" والتحقق من ظهور قائمة الأصناف الأكثر مبيعاً، والتبديل للسان "المدفوعات" وظهور تحليل وسائل الدفع (كاش / فيزا / أونلاين).
  - `PW-RPT-04`: النقر على زر تصدير الإكسل والتقاط حدث التنزيل والتأكد من تحميل ملف Microsoft Excel أصلي بامتداد `.xlsx`.
- اجتياز بوابات الجودة بالكامل:
  - تشغيل واجتياز سويت Playwright للتقارير: 4/4 passed (22.2s).
  - `npm run typecheck` (0 errors).
  - `npm run test:e2e` (245/245 passed 100%).
**الملفات المتأثرة:** `tests/playwright/reports.spec.ts`, `PROJECT_LOG.md`

## [2026-09-15] اختبارات المتصفح الحقيقية للوحة التحكم المخصصة للأدوار (Task 8: Role-Based Dashboard Browser Tests)
**النوع:** Browser E2E & Role-Based UI Inspection (Red -> Green)
**الدافع والمشكلة:**
- استكمال المرحلة الثانية من الخطة الشاملة بالتحقق في متصفح Chromium الحقيقي من عرض لوحات التحكم المخصصة لكل دور: لوحة تشغيل الكاشير (`CashierDashboard`) ببطاقات أوردرات الشيفت وروابط الإدخال السريع، لوحة مدير التشغيل (`ManagerDashboard`) بنظرة عامة على البراندات والمنصات وتوزيع مراحل المطبخ، ولوحة المالك التنفيذية (`OwnerDashboard`) بمؤشرات الإيرادات والمصروفات.
**اللي اتعمل:**
- إنشاء وتنفيذ سويت اختبارات لوحة التحكم في المتصفح `tests/playwright/dashboard.spec.ts`:
  - `PW-DASH-01`: فحص واجهة الكاشير والتأكد من شارة الدور "كاشير"، وظهور أزرار العمليات السريعة (طلب جديد، لوحة الطلبات) وبطاقات إجماليات الشيفت.
  - `PW-DASH-02`: فحص واجهة مدير التشغيل والتأكد من شارة الدور "مدير"، وبطاقات مؤشرات الأداء، وأقسام أداء براندات السوشي ومنصات التوصيل.
  - `PW-DASH-03`: فحص واجهة المالك التنفيذية والتأكد من شارة الدور "مالك"، وبطاقات الإحصائيات التشغيلية الشاملة.
- اجتياز بوابات الجودة بالكامل:
  - تشغيل واجتياز سويت Playwright للوحة التحكم: 3/3 passed (14.5s).
  - `npm run typecheck` (0 errors).
  - `npm run test:e2e` (245/245 passed 100%).
**الملفات المتأثرة:** `tests/playwright/dashboard.spec.ts`, `PROJECT_LOG.md`

## [2026-09-15] اختبارات المتصفح الحقيقية للورديات والإغلاق اليومي وسجلات الخزينة (Task 7: Shift & Daily Closing Browser Tests)
**النوع:** Browser E2E & Shift Reconciliation (Red -> Green)
**الدافع والمشكلة:**
- استكمال المرحلة الثانية من الخطة الشاملة باختبار واجهة إغلاق اليومية والشيفتات (`/ar/closing`) ومطابقة الخزينة، والتأكد من قدرة الكاشير على معاينة حالة الشيفت النشط وبطاقة فتح الشيفت الجديد ومطابقة الخزينة، واستعراض المدير لسجل الإغلاقات التاريخية السابقة.
**اللي اتعمل:**
- إنشاء وتنفيذ سويت اختبارات الإغلاق اليومي في المتصفح `tests/playwright/closing.spec.ts`:
  - `PW-CLOSE-01`: وصول الكاشير لصفحة الإغلاق اليومي واستعراض ترويسة الصفحة ولسان الشيفت الحالي وظهور حالة الشيفت المفتوح أو بطاقة فتح شيفت جديد ومطابقة الخزينة.
  - `PW-CLOSE-02`: قدرة المدير على التبديل للسان سجل الإغلاقات واستعراض جدول الإغلاقات السابقة وبياناتها.
- اجتياز بوابات الجودة بالكامل:
  - تشغيل واجتياز سويت Playwright للإغلاق: 2/2 passed (11.1s).
  - `npm run typecheck` (0 errors).
  - `npm run test:e2e` (245/245 passed 100%).
**الملفات المتأثرة:** `tests/playwright/closing.spec.ts`, `PROJECT_LOG.md`

## [2026-09-15] اختبارات المتصفح الحقيقية لإدارة المصروفات ومفتش الفلاتر وأنواع القيود (Task 6: Expense Management Browser Tests)
**النوع:** Browser E2E & Expenses Management (Red -> Green)
**الدافع والمشكلة:**
- استكمال المرحلة الثانية من الخطة الشاملة باختبار واجهة إدارة المصروفات (`/ar/expenses`) لكل من الكاشير ومدير التشغيل، وتأكيد قدرة الكاشير على استعراض بطاقات الإجماليات وفتح نافذة "تسجيل مصروف"، وقدرة المدير على إدارة تصنيفات المصروفات وفلترة القيود حسب التواريخ دون انهيار المتصفح.
**اللي اتعمل:**
- إنشاء وتنفيذ سويت اختبارات المصروفات في المتصفح `tests/playwright/expenses.spec.ts`:
  - `PW-EXP-01`: استعراض الكاشير لصفحة المصروفات وظهور ترويسة إدارة المصروفات، وبطاقات الإحصائيات، وجدول القيود أو شاشة البيانات الفارغة بدقة.
  - `PW-EXP-02`: قدرة الكاشير على فتح نافذة تسجيل مصروف جديد وظهور حقول القيمة والوصف وإمكانية الإلغاء/الإغلاق.
  - `PW-EXP-03`: قدرة المدير على فتح نافذة إدارة أنواع وتصنيفات المصروفات.
  - `PW-EXP-04`: تفاعل واختبار أزرار الفلترة السريعة للتواريخ (اليوم، أمس، هذا الشهر) دون حدوث أخطاء.
- اجتياز بوابات الجودة بالكامل:
  - تشغيل واجتياز سويت Playwright للمصروفات: 4/4 passed (18.9s).
  - `npm run typecheck` (0 errors).
  - `npm run test:e2e` (245/245 passed 100%).
**الملفات المتأثرة:** `tests/playwright/expenses.spec.ts`, `PROJECT_LOG.md`

## [2026-09-15] اختبارات المتصفح الحقيقية لإدارة أسطول التوصيل والمناطق وصلاحيات الطيارين (Task 5: Delivery & Fleet Browser Tests)
**النوع:** Browser E2E & Fleet Management (Red -> Green)
**الدافع والمشكلة:**
- استكمال المرحلة الثانية من الخطة الشاملة باختبار واجهة إدارة التوصيل وأسطول الطيارين والمناطق (`/ar/delivery`) لمدير التشغيل، وتأكيد الفرض الصارم لحظر وصول الكاشير لصفحة إعدادات التوصيل وإعادة توجيهه للوحة التحكم فوراً.
**اللي اتعمل:**
- إنشاء وتنفيذ سويت اختبارات التوصيل في المتصفح `tests/playwright/delivery.spec.ts`:
  - `PW-DEL-01`: قدرة مدير التشغيل على استعراض صفحة التوصيل مع ألسنة التبديل بين مناطق التوصيل ومناديب التوصيل وجدول البيانات.
  - `PW-DEL-02`: التحقق من الحظر الصارم وإعادة التوجيه الفوري للكاشير عند محاولة الدخول إلى `/ar/delivery`.
  - `PW-DEL-03`: قدرة المدير على فتح نافذة "إضافة منطقة" وظهور حقول إدخال اسم المنطقة ورسوم التوصيل.
  - `PW-DEL-04`: قدرة المدير على التبديل للسان مناديب التوصيل وفتح نافذة "إضافة مندوب" وتحديد نوعه.
- اجتياز بوابات الجودة بالكامل:
  - تشغيل واجتياز سويت Playwright للتوصيل: 4/4 passed (20.4s).
  - `npm run typecheck` (0 errors).
  - `npm run test:e2e` (245/245 passed 100%).
**الملفات المتأثرة:** `tests/playwright/delivery.spec.ts`, `PROJECT_LOG.md`

## [2026-09-15] اختبارات المتصفح الحقيقية لإدارة المنيو والتصنيفات وعزل صلاحيات الكاشير (Task 4: Menu Management Browser Tests)
**النوع:** Browser E2E & RBAC Enforcement (Red -> Green)
**الدافع والمشكلة:**
- استكمال المرحلة الثانية من الخطة الشاملة باختبار واجهة إدارة المنيو والتصنيفات والأصناف (`/ar/menu`) لمدير التشغيل، وتأكيد الفرض الصارم للمتطلب الوظيفي `FR-MENU-05` الذي يمنع وصول الكاشير نهائياً إلى إدارة المنيو وإعادة توجيهه للوحة التحكم فوراً.
**اللي اتعمل:**
- إنشاء وتنفيذ سويت اختبارات المنيو في المتصفح `tests/playwright/menu.spec.ts`:
  - `PW-MENU-01`: قدرة مدير التشغيل على استعراض صفحة المنيو والتصنيفات والأصناف واختيار البراند.
  - `PW-MENU-02`: التحقق من الحظر الصارم وإعادة التوجيه الفوري للكاشير عند محاولة الدخول إلى `/ar/menu` (`FR-MENU-05`).
  - `PW-MENU-03`: قدرة المدير على فتح نافذة "إضافة تصنيف" وظهور حقول إدخال اسم التصنيف وترتيبه.
  - `PW-MENU-04`: قدرة المدير على فتح نافذة "إضافة منتج" داخل التصنيفات.
- اجتياز بوابات الجودة بالكامل:
  - تشغيل واجتياز سويت Playwright للمنيو: 4/4 passed (38.0s).
  - `npm run typecheck` (0 errors).
  - `npm run test:e2e` (245/245 passed 100%).
**الملفات المتأثرة:** `tests/playwright/menu.spec.ts`, `PROJECT_LOG.md`

## [2026-09-15] اختبارات المتصفح الحقيقية لإنشاء وإدارة الطلبات واستقرار المحددات (Task 3: Orders Browser E2E & Stable Locators)
**النوع:** Browser E2E & Selector Resilience (Red -> Green)
**الدافع والمشكلة:**
- تنفيذ المرحلة الثانية من الخطة الشاملة باختبار دورة حياة إنشاء الطلب بالكامل عبر متصفح Chromium الحقيقي، ومحاكاة إدخال بيانات العميل والبراند والمنصة والأصناف وتأكيد الطلب وظهور إيصال الـ POS الحراري.
- الحاجة لترقية محددات عناصر واجهة إنشاء الطلب `OrderForm` بدعم سمات `data-testid` لمنع هشاشة محددات النصوص عند تعدد اللغات (العربية / الإنجليزية).
**اللي اتعمل:**
- إضافة سمات محددات الاختبار المستقرة في `src/components/orders/order-form.tsx`:
  - `data-testid="customer-phone-input"` لحقل هاتف العميل.
  - `data-testid="customer-name-input"` لحقل اسم العميل.
  - `data-testid="customer-address-input"` لحقل عنوان التوصيل.
  - `data-testid="submit-order-button"` لزر تأكيد وإنشاء الطلب في كل من عرض السلة وعرض الإيصال الحراري.
- إنشاء نموذج كائن صفحة الطلبات `OrderFormPage` (`tests/playwright/pages/order-form.page.ts`) مع استبعاد أصناف الاختبار المعزولة غير القياسية لضمان اختيار أصناف سوشي أصلية معتمدة برمجياً.
- إنشاء وتنفيذ سويت اختبارات الطلبات `tests/playwright/orders.spec.ts`:
  - `PW-ORD-01`: قيام الكاشير بإنشاء أوردر كامل وإرساله لـ `/api/orders` وظهور نافذة الإيصال الحراري برقم الأوردر المتسلسل.
  - `PW-ORD-02`: معاينة جدول الطلبات من قبل المدير مع فلاتر الحالة والألسنة (الكل، نشطة، تم التسليم).
  - `PW-ORD-03`: تشغيل البحث التلقائي عن العميل عبر الهاتف دون أخطاء.
  - `PW-ORD-04`: تفاعل شريط البحث وفلترة الأوردرات في جدول الإدارة.
- اجتياز بوابات الجودة بالكامل:
  - تشغيل واجتياز سويت Playwright للطلبات: 4/4 passed (49.3s).
  - `npm run typecheck` (0 errors).
  - `npm run test:e2e` (245/245 passed 100%).
**الملفات المتأثرة:** `src/components/orders/order-form.tsx`, `tests/playwright/pages/order-form.page.ts`, `tests/playwright/orders.spec.ts`, `PROJECT_LOG.md`

## [2026-09-15] تجهيز حسابات الاختبار ونماذج كائنات الصفحات وتركيبات المصادقة الحقيقية (Task 2: Auth Fixtures & Page Object Model)
**النوع:** Test Infrastructure & Auth E2E (Red -> Green)
**الدافع والمشكلة:**
- تتطلب اختبارات المتصفح الحقيقية عبر Playwright وجود حسابات مستخدمين معتمدة رسمياً ومربوطة بنظام Supabase Auth ومخزنة في جدول `User` في قاعدة بيانات PostgreSQL المحلية، بالإضافة لعزل الجلسات وإعادة استخدامها دون تكرار كود تسجيل الدخول.
- دعم تسجيل الدخول لجميع الأدوار الصلاحية الثلاثة (المالك OWNER، مدير التشغيل MANAGER، والكاشير CASHIER).
**اللي اتعمل:**
- إنشاء سكربت التجهيز الآمن والمزامنة الذاتية `scripts/ensure-test-accounts.ts` لإنشاء وتحديث حسابات الاختبار في Supabase Auth عبر مفتاح الخدمة الإداري وجدول المستخدمين المحلي `prisma.user.upsert`.
- إنشاء نموذج متغيرات البيئة التجريبية `.env.test.example` وملف إعدادات الحسابات `tests/playwright/fixtures/test-accounts.ts`.
- بناء نماذج كائنات الصفحات (Page Object Model):
  - `LoginPage` (`tests/playwright/pages/login.page.ts`) لمعالجة حقول البريد وكلمة المرور والأخطاء وتأكيد التحويل.
  - `NavigationPage` (`tests/playwright/pages/navigation.page.ts`) للتنقل السلس وتبديل اللغات وتسجيل الخروج.
- إنشاء تركيبات المصادقة المعزولة `tests/playwright/fixtures/auth.ts` مع دعم الصفحات الموثقة مسبقاً (`ownerPage`, `managerPage`, `cashierPage`).
- إنشاء وتنفيذ سويت اختبارات المصادقة الشامل `tests/playwright/auth.spec.ts`:
  - `PW-AUTH-01`: تسجيل دخول المالك والوصول للوحة التحكم.
  - `PW-AUTH-02`: ثبات الجلسة وعدم توجيه المستخدم لصفحة الدخول بعد تحديث الصفحة (Refresh).
  - `PW-AUTH-03`: إظهار رسالة التنبيه بالخطأ عند إدخال بيانات غير صحيحة ومنع الدخول.
  - `PW-AUTH-04`: تسجيل دخول مدير التشغيل بنجاح.
  - `PW-AUTH-05`: تسجيل دخول الكاشير بنجاح.
- اجتياز بوابات الجودة بالكامل:
  - تشغيل واجتياز سويت Playwright: 5/5 passed.
  - `npm run typecheck` (0 errors).
  - `npm run test:e2e` (245/245 passed 100%).
**الملفات المتأثرة:** `scripts/ensure-test-accounts.ts`, `.env.test.example`, `tests/playwright/fixtures/test-accounts.ts`, `tests/playwright/fixtures/auth.ts`, `tests/playwright/pages/login.page.ts`, `tests/playwright/pages/navigation.page.ts`, `tests/playwright/auth.spec.ts`, `PROJECT_LOG.md`

## [2026-09-15] تأسيس بنية اختبارات المتصفح الحقيقية Playwright وتكوين المشروع (Task 1: Playwright Setup & Configuration)
**النوع:** Test Infrastructure & Configuration
**الدافع والمشكلة:**
- استجابة لطلب العميل ببدء الخطة الشاملة لاختبارات النظام عبر المتصفح الحقيقي (Playwright E2E) مع الحفاظ على سويت الاختبارات المنطقية القائم (245 اختبار).
- الحاجة لتثبيت `@playwright/test` وتحميل متصفح Chromium وتجهيز ملف الإعدادات `playwright.config.ts` لدعم محاكاة المتصفح باللغتين العربية (RTL) والإنجليزية (LTR)، بالإضافة لمحاكاة شاشات التابلت (iPad Pro 11).
**اللي اتعمل:**
- تثبيت حزمة `@playwright/test` وتنزيل متصفح Chromium الرسمي بنجاح.
- إنشاء ملف الإعدادات `playwright.config.ts` مع دعم:
  - التشغيل المتسلسل الفردي (`workers: 1`) لمنع تعارض المعاملات في قاعدة بيانات Supabase المشتركة.
  - إعداد 3 مشاريع مستقلة: `chromium-ar`، `chromium-en`، و `tablet` (iPad Pro 11).
  - الربط التلقائي بسيرفر التطوير المحلي (`webServer: { command: "npm run dev", url: "http://localhost:3000" }`).
- إضافة أوامر التشغيل المتعددة في `package.json`: `test:pw`, `test:pw:en`, `test:pw:tablet`, `test:pw:all`, `test:pw:ui`, `test:pw:headed`.
- تحديث `.gitignore` لتجاهل مخرجات وتقارير Playwright مع الحفاظ على ملفات البيئة التجريبية النموذجية `!.env.test.example`.
- إنشاء أول اختبار دخاني بسيط `tests/playwright/smoke.spec.ts`.
- اجتياز بوابات الجودة بالكامل:
  - `npm run typecheck` (0 errors).
  - `npm run test:e2e` (245/245 passed 100%).
**الملفات المتأثرة:** `package.json`, `package-lock.json`, `playwright.config.ts`, `tests/playwright/smoke.spec.ts`, `.gitignore`, `PROJECT_LOG.md`

## [2026-09-13] ترقية واجهة التقارير والتنزيل غير المتزامن لشيتات إكسل xlsx مع زر شيت العمليات الشامل (Task 4: Reports UI & Native Excel UX)
**النوع:** UI/UX & Native Excel Integration (TDD, Red -> Green)
**الدافع والمشكلة:**
- ترقية واجهة التقارير الإدارية (`ReportsClient` و `ReportsFilterBar`) لربطها بمحرك شيتات إكسل الأصلية (`.xlsx`) عبر التنزيل غير المتزامن كـ `Blob` مع إدارة دقيقة لحالة التصدير (`isExporting`) وإظهار مؤشر دوران (`Loader2`) وتعطيل الأزرار أثناء التحميل لمنع النقرات المتكررة أو تجميد الواجهة.
- تزويد الواجهة بزر مخصص لتصدير "شيت العمليات الشامل (.xlsx)" متعدد الأوراق (`isMultiSheet: true`) يشمل 6 أوراق عمل تفصيلية (ملخص الأداء المالي، المبيعات اليومية، أصناف السوشي، قنوات البيع والبراندات، طرق الدفع، وإنتاجية الموظفين) مع جلب ذكي لبيانات الموظفين إن لم تكن محملة مسبقاً.
- مطابقة المعايير الهندسية القياسية للحاوية الرئيسية (`max-w-[1536px]` مع `p-4 sm:p-6 lg:p-8`) وتوحيد ارتفاع حقول الإدخال والاختيار والأزرار عند `h-10` وتطبيق أيقونة `FileSpreadsheet` بلون زمردي ولمسات عصرية.
- تمرير القيم الرقمية الخام للأموال والكميات مع تنسيقات `numFmt` صريحة (`#,##0.00` و `#,##0`) لضمان تعرف برامج الجداول الإلكترونية (Excel/Sheets) عليها كأرقام فورية قابلة للجمع والحساب.
**اللي اتعمل:**
- **ترقية `src/components/reports/reports-client.tsx`:**
  - تعديل الحاوية الخارجية إلى `mx-auto w-full max-w-[1536px] flex flex-col gap-6 p-4 sm:p-6 lg:p-8`.
  - إضافة حالة `isExporting` وتمريرها إلى شريط الفلاتر.
  - استبدال دالة التصدير القديمة بدالة غير متزامنة حديثة `handleExportExcel` تستدعي `exportReportsToExcelBlob` وتمرر خيارات منسقة مع قيم رقمية صريحة وتنسيقات `numFmt` وأسماء ملفات موحدة بصيغة `.xlsx`.
  - إضافة دالة `handleExportAllWorksheets` التي تبني 6 أوراق عمل تنفيذية شاملة لجميع قطاعات التشغيل، مع جلب كسول لبيانات إنتاجية الموظفين عند الحاجة.
  - الحفاظ على التوافقية العكسية لدالة `handleExportCsv` بإعادة توجيهها إلى `handleExportExcel`.
- **ترقية `src/components/reports/reports-filter-bar.tsx`:**
  - استيراد `FileSpreadsheet` و `Loader2`، ودعم خاصيتي `onExportExcel` و `onExportAllWorksheets` وحالة `isExporting`.
  - إضافة زر شيت العمليات الشامل في ترويسة البطاقة بجوار فلاتر النطاق السريع، وزر إكسل الزمردي التفاعلي مع مؤشر الدوران.
  - توحيد ارتفاع جميع المدخلات والقوائم المنسدلة والأزرار عند `h-10`.
- **تناظر الترجمة الصارم (i18n Symmetry):**
  - إضافة مفاتيح `exportExcel`, `exportExcelShort`, `exportAllWorksheets`, `exporting` متناظرة تماماً في `src/messages/ar.json` و `src/messages/en.json`.
- **الاختبارات وبوابات الجودة (TDD):**
  - إضافة واجتياز اختبار `C7.32` في `tests/e2e/tier3-cross-feature.test.ts` للتحقق من وجود المفاتيح المتناظرة، حاوية `max-w-[1536px]`، حالة `isExporting`، استدعاء `exportReportsToExcelBlob`، واستخدام أيقونة `FileSpreadsheet`.
  - اجتياز فحص الأنواع الصارم: `npm run typecheck` (0 errors).
  - اجتياز سويت الاختبارات الشامل: `npm run test:e2e` (245/245 passed 100%).
**الملفات المتأثرة:** `src/components/reports/reports-client.tsx`, `src/components/reports/reports-filter-bar.tsx`, `src/messages/ar.json`, `src/messages/en.json`, `tests/e2e/tier3-cross-feature.test.ts`, `PROJECT_LOG.md`

## [2026-09-13] إضافة محول اتجاه الصفحة (Landscape & Portrait) والاختيار التلقائي الذكي لنافذة معاينة وطباعة التقارير (Task 3: Print Modal Orientation Controls)
**النوع:** UI/UX & Print Modal Enhancement (TDD, Red -> Green)
**الدافع والمشكلة:**
- استكمال تحسين تجربة مستخدم التقارير المطبوعة من خلال تزويد نافذة المعاينة والطباعة (`ReportsPrintModal`) بمحول اتجاه الصفحة التفاعلي (رأسي `portrait` / أفقي `landscape`).
- تطبيق الاختيار التلقائي الذكي لاتجاه الصفحة؛ بحيث يتم تفعيل الوضع الأفقي تلقائياً للجداول العريضة ومتعددة الأعمدة (`sales`, `order-sources`, `peak-hours`, `employees`) مع السماح للمستخدم بالتبديل الفوري بين الوضعين، وتحديث حجم ورقة العرض الافتراضي ديناميكياً.
- عرض 6 كروت متوازنة للمؤشرات المالية والتشغيلية (بما فيها متوسط قيمة الطلب AOV وهامش الربح Net Margin) في صدارة الوثيقة المعاينة لتتطابق تماماً مع المستند المطبوع.
**اللي اتعمل:**
- **ترقية `src/components/reports/reports-print-modal.tsx`:**
  - إدارة حالة اتجاه الصفحة `orientation` (`"portrait"` | `"landscape"`) مع رصد ذكي للتبويبات العريضة ومزامنة تلقائية عند فتح النافذة أو تبديل التبويب.
  - إضافة محول اتجاه الصفحة (`portrait` / `landscape`) في شريط أدوات النافذة بجوار أدوات التحكم في العرض والتكبير.
  - تمرير `orientation` ومصفوفة الـ 6 مؤشرات KPIs إلى `generatePrintableReportHtml`.
  - ضبط استجابة أبعاد ورقة المعاينة `max-w-[1140px] md:max-w-[1240px]` في الوضع الأفقي لضمان قراءة مريحة بدون انضغاط للأعمدة.
  - بناء وتنسيق شبكة كروت الـ KPIs الستة بدقة وتناسق بصري في المعاينة مع حساب هامش الربح التشغيلي.
- **تناظر الترجمة الصارم (i18n Symmetry):**
  - إضافة مفاتيح `orientation` و `portrait` و `landscape` و `kpiAov` و `kpiMargin` متناظرة تماماً في كل من `src/messages/ar.json` و `src/messages/en.json`.
- **الاختبارات وبوابات الجودة (TDD):**
  - إضافة واجتياز اختبار `C7.31` في `tests/e2e/tier3-cross-feature.test.ts` للتحقق من وجود حالة التبديل، دعم الوضعين، استدعاء `generatePrintableReportHtml` مع `orientation`، الرصد الذكي للتبويبات العريضة، ووجود مفاتيح الترجمة في اللغتين.
  - اجتياز فحص الأنواع الصارم: `npm run typecheck` (0 errors).
  - اجتياز سويت الاختبارات الشامل: `npm run test:e2e` (244/244 passed 100%).
**الملفات المتأثرة:** `src/components/reports/reports-print-modal.tsx`, `src/messages/ar.json`, `src/messages/en.json`, `tests/e2e/tier3-cross-feature.test.ts`, `PROJECT_LOG.md`

## [2026-09-13] ترقية محرك تقارير PDF المطبوعة بدعم الوضعين الأفقي والرأسي وكروت المؤشرات التنفيذية (Task 2: Enhanced Printable PDF Engine)
**النوع:** Core Print Engine Enhancement & Layout Responsiveness (TDD, Red -> Green)
**الدافع والمشكلة:**
- تطوير محرك الطباعة المعزول عبر الـ Iframe (`src/lib/printReport.ts`) لتمكين طباعة التقارير بالوضعين الرأسي (`portrait`) والأفقي (`landscape`) لتلائم الجداول العريضة (مثل مصفوفة ساعات الذروة وتحليلات الموظفين)، مع تحسين هوامش الطباعة (8mm 10mm للأفقي و 12mm 15mm للرأسي).
- استيعاب حتى 6 كروت لمؤشرات الأداء الرئيسية (KPIs) في صدارة الوثيقة بتوزيع شبكي ديناميكي، مع تعزيز بلوك التوقيعات التنفيذية ليشمل اعتماد إدارة العمليات والتشغيل (مدير الفرع / مدير العمليات) والاعتماد المالي (المدير المالي ورئيس الحسابات) مع خط توقيع منقط وقواعد منع انقسام العناصر بين الصفحات (`page-break-inside: avoid`).
**اللي اتعمل:**
- **ترقية `src/lib/printReport.ts`:**
  - إضافة خاصية `orientation?: "portrait" | "landscape"` إلى واجهة `PrintableReportOptions` مع جعل القيمة الافتراضية `"portrait"` لضمان التوافقية العكسية الكاملة.
  - تطبيق قواعد CSS ديناميكية لقاعدة `@page`: `size: A4 ${orientation}; margin: ${orientation === "landscape" ? "8mm 10mm" : "12mm 15mm"};`.
  - تحديث شبكة كروت المؤشرات `.kpi-grid` لتوزّع الأعمدة ديناميكياً حتى 6 كروت عبر `repeat(${Math.min(Math.max(kpis.length, 1), 6)}, 1fr)` مع تنسيق هوامش وبادينغ مصقول.
  - تعزيز بلوك الاعتمادات `.signatures-block` ليشمل عناوين واضحة لإدارة العمليات والتشغيل والإدارة المالية والمراجعة مع الختم والتوقيع الرسمي.
- **الاختبارات وبوابات الجودة (TDD):**
  - إضافة واجتياز اختبار `C7.30` في `tests/e2e/tier3-cross-feature.test.ts` للتحقق من دعم الوضع الأفقي، 6 كروت KPIs، وتوقيعات العمليات والمالية.
  - اجتياز فحص الأنواع الصارم: `npm run typecheck` (0 errors).
  - اجتياز سويت الاختبارات الشامل: `npm run test:e2e` (243/243 passed 100%).
**الملفات المتأثرة:** `src/lib/printReport.ts`, `tests/e2e/tier3-cross-feature.test.ts`, `PROJECT_LOG.md`

## [2026-09-13] محرك شيتات إكسل الأصلية للتقارير بصيغة xlsx ودعم كروت المؤشرات واتجاه RTL (Task 1: Native Reports Excel Engine)
**النوع:** Core Reporting Engine & Native Excel Generation (.xlsx) (TDD, Red -> Green)
**الدافع والمشكلة:**
- استبدال التصدير القديم المبني على HTML/CSV بمحرك توليد شيتات إكسل أصلية حقيقية بصيغة `.xlsx` عبر مكتبة `exceljs` لتفادي رسائل التحذير عند فتح الملف في Microsoft Excel، وتوفير أرقام وصيغ حسابية صريحة (`numFmt`) تمكن متخذ القرار من إجراء عمليات الجمع والمتوسطات مباشرة، مع دعم اتجاه القراءة من اليمين لليسار (RTL)، وبانر إداري تنفيذي، وكروت مؤشرات أداء (KPIs) في صدارة الملف، ودعم تصدير شيت العمليات الشامل متعدد الأوراق (Multi-Sheet Workbook).
**اللي اتعمل:**
- **بناء محرك التقارير `src/lib/reportsExcel.ts`:**
  - استخدام النمط الآمن لتعريف دالة الإنشاء `WorkbookClass` لحماية بيئة التشغيل في Next.js/ESM.
  - دعم اتجاه RTL الكامل (`views: [{ rightToLeft: isAr, showGridLines: true }]`).
  - بناء ترويسة تنفيذية ببانر داكن (`#0F172A`) بخط Segoe UI ولون أبيض، متبوعة بصف ميتا بيانات الاستخراج (الفترة، البراند، المنصة، التاريخ، المسؤول).
  - توزيع كروت مؤشرات الأداء (KPIs) في الصفين 4 و5 بتنسيق رمادي/أزرق فاتح وتنسيق قيم بارز مع حدود رقيقة.
  - بناء صف ترويسة الجدول الداكن (`#1E293B`) بحدود واضحة ومحاذاة محددة.
  - صياغة صفوف البيانات بالتناوب الزيبرا (`#FFFFFF` / `#F8FAFC`) مع تطبيق التنسيقات الرقمية الأصلية (`#,##0.00` و `#,##0`) ومحاذاة الأعمدة والتلوين الباستيل للمنصات.
  - صف إجماليات ختامي مع خط علوي مفرد وسفلي مزدوج وخلفية Slate-100.
  - دعم تصدير شيت فردي أو شيت عمليات شامل متعدد الأوراق (Multi-Sheet Workbook) عبر مصفوفة `sheets`.
  - دالة التنزيل غير المتزامن للمتصفح `exportReportsToExcelBlob` لإنشاء كائن Blob وبث الملف تلقائياً.
- **الاختبارات وبوابات الجودة (TDD):**
  - إضافة واجتياز اختباري `C7.28` و `C7.29` في `tests/e2e/tier3-cross-feature.test.ts` للتحقق من سلامة البايتات وبصمة ملفات الـ ZIP/XLSX (`PK\x03\x04`)، ودعم الكروت والمؤشرات وتعدد الأوراق.
  - اجتياز فحص الأنواع الصارم: `npm run typecheck` (0 errors).
  - اجتياز سويت الاختبارات الشامل: `npm run test:e2e` (242/242 passed 100%).
**الملفات المتأثرة:** `src/lib/reportsExcel.ts`, `tests/e2e/tier3-cross-feature.test.ts`, `PROJECT_LOG.md`

## [2026-09-13] توثيق السلوكيات والدروس المستفادة في AGENTS.md (Learned Behaviors & Directives Update)
**النوع:** Engineering Directives, Architectural Guardrails & Process Hardening (/learn)
**الدافع والمشكلة:**
- استجابة لتفعيل أمر `/learn` من المستخدم، ومراجعة كافة التجارب والأخطاء والملاحظات الصريحة لمنع تكرارها نهائياً.
- ضبط القواعد الملزمة لتشمل:
  1. توحيد توزيع وأحجام عناصر الواجهات (حاوية `max-w-[1536px]`، ارتفاع تحكم `h-10`، وجداول ثابتة `table-fixed w-full` بنسب 100%).
  2. نموذج الدارك كيتشن 100% دليفري وتصفير نظام النقاط والمكافآت والاعتماد حصرياً على التقسيم السلوكي (RFM).
  3. تناظر الترجمة الصارم تحت نفس الـ namespace لمنع أخطاء `MISSING_MESSAGE`.
  4. تصدير الإكسل بملفات `.xlsx` أصلية عبر `exceljs` مع اتجاه RTL وحفظ أصفار الهواتف وكروت KPIs وتنزيل غير متزامن في الـ Frontend كـ Blob.
  5. توثيق الفخاخ التقنية المتعلقة بـ `exceljs` في ESM، أداة `write_to_file`، وأنواع `noImplicitAny` في TypeScript.
**اللي اتعمل:**
- تحديث القواعد 6 و7 و8 و9 في ملف `AGENTS.md` بالصياغات الملزمة المفصلة.
- إضافة 3 فخاخ تقنية جديدة في قسم "فخاخ تقنية" بملف `AGENTS.md`.
- فحص وتأكيد اجتياز كافة بوابات الجودة: `npm run typecheck` (0 errors) و `npm run test:e2e` (240/240 passed).
**الملفات المتأثرة:** `AGENTS.md`, `PROJECT_LOG.md`


## [2026-09-13] المرحلة 11 — واجهة المستخدم وتنزيل شيت إكسل المنسق (.xlsx) مع مؤشر التحميل (Task 3: Client UI & Asynchronous .xlsx Export)
**النوع:** UI & UX Precision, Asynchronous File Download & Symmetrical i18n (TDD, Red -> Green)
**الدافع والمشكلة:**
- استبدال فتح نافذة تبويب جديدة عشوائية (`window.open`) بآلية تنزيل غير متزامنة متطورة تتعامل مع ملف الـ `.xlsx` الثنائي كـ Blob وتستخرج اسم الملف الأصلي بدقة، مع إظهار حالة التحميل (Spinner) على زر التصدير لمنع التكرار ومنح المستخدم وضوحاً تشغيلياً كاملاً.
**اللي اتعمل:**
- **ترقية `src/components/customers/customers-client.tsx`:**
  - إضافة حالة تصدير تفاعلية `isExporting`.
  - تحديث دالة `handleExport` لتستدعي نقطة النهاية `/api/customers/export`، وتحصل على ملف الـ `.xlsx` كثنائي (Blob)، وتستخرج اسم الملف من ترويسة `Content-Disposition`، وتُطلق التنزيل التلقائي مع تنظيف موارد الذاكرة `revokeObjectURL`.
  - تحديث زر التصدير العلوي بأيقونة إكسل الخضراء `FileSpreadsheet` وحالة الدوران أثناء الاستخراج مع تعطيل الأزرار لمنع النقرات المتعددة.
- **ترقية `src/components/customers/customer-filter-bar.tsx`:**
  - دعم خاصية `isExporting` وتحديث زر التصدير بلمسة خضراء زمردية خاصة بملفات الإكسل وأيقونة `FileSpreadsheet` ومؤشر دوران وقت المعالجة.
- **التناظر اللغوي (i18n Symmetry):**
  - تحديث نصوص التصدير في `src/messages/ar.json` و `src/messages/en.json`:
    - `"exportExcel": "تصدير شيت إكسل (.xlsx)"` / `"Export Excel (.xlsx)"`
    - `"exporting": "جارٍ استخراج الشيت..."` / `"Exporting Excel..."`
- **الاختبارات وبوابات الجودة (TDD):**
  - إضافة واجتياز اختبار `C7.27` في `tests/e2e/tier3-cross-feature.test.ts` للتحقق من تكامل واجهة المستخدم والأيقونات والتناظر اللغوي.
  - `npm run typecheck` (0 errors).
  - `npm run test:e2e` (240/240 passed 100%).
**الملفات المتأثرة:** `src/components/customers/customers-client.tsx`, `src/components/customers/customer-filter-bar.tsx`, `src/messages/ar.json`, `src/messages/en.json`, `tests/e2e/tier3-cross-feature.test.ts`, `PROJECT_LOG.md`


## [2026-09-13] المرحلة 11 — ترقية مسار استخراج العملاء لتقديم شيت .xlsx الأصلي (Task 2: Protected .xlsx Export API Route)
**النوع:** API Route, Binary Streaming & Security (TDD, Red -> Green)
**الدافع والمشكلة:**
- تحويل نقطة النهاية `/api/customers/export` من إرجاع نص CSV الخام إلى بث ملف إكسل ثنائي حقيقي بامتداد `.xlsx` مع ترويسات Content-Type المناسبة وحظر التعديل.
**اللي اتعمل:**
- **تحديث `src/app/api/customers/export/route.ts`:**
  - استدعاء دالة `generateCustomersExcelWorkbook` مع تمرير قائمة العملاء وإحصائياتهم واسم المستخدم المصدّر.
  - إرجاع الاستجابة الثنائية مع الترويسات القياسية:
    - `Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
    - `Content-Disposition: attachment; filename="customers-YYYY-MM-DD.xlsx"`
    - `Cache-Control: no-store, no-cache, must-revalidate`
  - الحفاظ على حماية الصلاحيات (`OWNER`, `MANAGER`, `CASHIER`) وقواعد حظر العمليات المعدلة (405 على POST, PUT, PATCH, DELETE).
- **الاختبارات الآلية وبوابات الجودة:**
  - إضافة واجتياز اختبار `C7.26` في `tests/e2e/tier3-cross-feature.test.ts` للتحقق من استدعاء المحرك وتعيين الترويسات وامتداد `.xlsx`.
  - `npm run typecheck` (0 errors).
  - `npm run test:e2e` (239/239 passed 100%).
**الملفات المتأثرة:** `src/app/api/customers/export/route.ts`, `tests/e2e/tier3-cross-feature.test.ts`, `PROJECT_LOG.md`


## [2026-09-13] المرحلة 11 — محرك توليد شيت إكسل أصلي واحترافي (.xlsx) للعملاء (Task 1: Native .xlsx Customer Generator)
**النوع:** Pure Business & Export Engine (TDD, Red -> Green)
**الدافع والمشكلة:**
- استجابة لطلب العميل باستخراج شيت إكسل أصلي منظم واحترافي بامتداد `.xlsx` بدلاً من ملفات الـ CSV العادية.
- ملفات الـ CSV كانت تفقد تنسيق أرقام الهواتف (حذف الصفر الأول `010...` ليصبح `10...` بواسطة إكسل)، ولا تدعم اتجاه القراءة العربي الطبيعي (RTL)، وتفتقر لكروت المؤشرات التنفيذية وألوان الشرائح التي تخدم صاحب العمل فعلياً.
**اللي اتعمل:**
- **تثبيت مكتبة `exceljs`:** لدعم توليد ملفات Microsoft Excel الثنائية المتقدمة.
- **تطوير محرك التوليد النقي `src/lib/customersExcel.ts`:**
  - دالة `generateCustomersExcelWorkbook(customers, stats, options)` تُرجع `Buffer` أصلي لملف إكسل `.xlsx` يبدأ بتوقيع ZIP/Office القياسي (`PK\x03\x04`).
  - تفعيل الاتجاه العربي الأصلي `worksheet.views = [{ rightToLeft: isAr, showGridLines: true }]`.
  - ترويسة تنفيذية ببانر داكن (`#0F172A`) وميتا بيانات تفصيلية وتاريخ وساعة الاستخراج واسم المسؤول.
  - 6 كروت علوية لمؤشرات الأداء (KPI Cards) موزعة على 12 عموداً: إجمالي العملاء، كبار العملاء VIP، عملاء جدد هذا الشهر، العملاء المعرضون للفقد ⚠️، متوسط الإنفاق للعميل، وإجمالي الإيرادات المحققة.
  - جدول بيانات رئيسي بـ 12 عموداً منسقاً مع تلوين الشرائح التشغيلية (Pastel Badges) بألوان مميزة لكل شريحة (VIP عنبري، دائم زمردي، جديد سماوي، معرّض للفقد برتقالي تحذيري، خامل رمادي).
  - حفظ أرقام الهواتف كنصوص صريحة مع تنسيق `@` لمنع إكسل من حذف الصفر الأول.
  - صف الإجماليات (Totals Summary) في نهاية الجدول مع مجاميع الطلبات والإنفاق والمتوسط المرجح لقيمة الطلب.
  - ضبط ذكي وتلقائي لعرض الأعمدة بناءً على المحتوى لتجنب اقتطاع النصوص أو ظهور علامات `###`.
- **الاختبارات وبوابات الجودة (TDD):**
  - إضافة واجتياز اختبارات `F17.13` و `F17.14` في `tests/e2e/tier1-feature-coverage.test.ts`.
  - `npm run typecheck` (0 errors).
  - `npm run test:e2e` (238/238 passed 100%).
**الملفات المتأثرة:** `package.json`, `package-lock.json`, `src/lib/customersExcel.ts`, `tests/e2e/tier1-feature-coverage.test.ts`, `AGENTS.md`, `PROJECT_LOG.md`


## [2026-09-13] المرحلة 11 — إصلاح مفتاح ترجمة عدد الطلبات في كارت استمارة الأوردر (Fix: orders.ordersCount translation key)
**النوع:** Bugfix & Symmetrical i18n Resolution
**الدافع والمشكلة:**
- ظهور خطأ في الكونسول: `MISSING_MESSAGE: Could not resolve 'orders.ordersCount' in messages for locale 'ar'` عند عرض كارت رؤى العميل الفوري في شاشة إدخال الطلب (`/orders/new`).
- كان المفتاح `ordersCount` معرّفاً في مجالات أخرى (`customers` و `closing`) لكنه كان مفقوداً في مجال `orders`.
**اللي اتعمل:**
- إضافة المفتاح المتناظر `ordersCount` تحت نطاق `orders` في:
  - `src/messages/ar.json`: `"ordersCount": "طلب"`
  - `src/messages/en.json`: `"ordersCount": "orders"`
- إضافة فحص تأكيدي صريح في اختبار `C7.22` بملف `tests/e2e/tier3-cross-feature.test.ts` لضمان استمرارية وجود المفتاح في كلا اللغتين ومنع تكرار الخطأ مستقبلاً.
- اجتياز بوابات الجودة:
  - `npm run typecheck` (0 errors).
  - `npm run test:e2e` (236/236 passed 100%).
**الملفات المتأثرة:** `src/messages/ar.json`, `src/messages/en.json`, `tests/e2e/tier3-cross-feature.test.ts`, `PROJECT_LOG.md`

## [2026-09-13] المرحلة 11 — كارت رؤى العميل الفوري في نقطة البيع مع الإضافة السريعة للأصناف المفضلة (Task 6: POS Quick Customer Insight Card)
**النوع:** POS UI & Quick Insight, Customer Favorites 1-Click Addition & Allergy Alerts (TDD, Task 6)
**الدافع والمشكلة:**
- أثناء فترات الذروة وإدخال الطلبات السريعة على شاشة الكاشير (`/orders/new`)، يحتاج الكاشير لمعرفة شريحة العميل فور كتابة هاتفه، وأي ملاحظات خاصة أو تنبيهات حساسية/توصيل سابقة لتجنب المشاكل التشغيلية.
- تمكين الكاشير من إضافة الأصناف التي يفضلها العميل ويكرر طلبها بنقرة زر واحدة (`+ إضافة للطلب`) دون الحاجة للبحث الطويل في شجرة المنيو، مما يرفع سرعة الإدخال ويحسن تجربة العميل (Upsell & Speed).
**اللي اتعمل:**
- **ترقية مكوّن استمارة الطلب `src/components/orders/order-form.tsx`:**
  - توسيع واجهة `CustomerSearchResult` لتشمل: `notes`, `lifetimeSpent`, `segment`, `segmentInfo`, و `favoriteProducts`.
  - تحديث معالج البحث عن العملاء (`api/customers/search`) لالتقاط العميل المطابق تلقائياً وحفظ ملاحظاته في حالة الاستمارة.
  - تصميم كارت **رؤى العميل الفورية لنقطة البيع (POS Quick Customer Insight Panel)** يظهر تلقائياً أسفل حقول بيانات العميل:
    - شارة الشريحة السلوكية (`VIP`, `REGULAR`, `NEW`, `AT_RISK`, `INACTIVE`) مع ألوان وأيقونات مميزة.
    - ملخص سريع بالأرقام المجدولة: إجمالي الطلبات وإجمالي الإنفاق بالجنيه المصري.
    - تنبيه ملاحظات العميل والحساسية (`customerNotesAlert`) بشريط تحذيري بارز بالأيقونة التنبيهية في حالة وجود ملاحظات سابقة.
    - قائمة أكثر 3 أصناف مفضلة مع زر سريع `+ إضافة للطلب` يضيف المنتج وسعره إلى سلة الطلب الحالية فوراً بنقرة واحدة مع إشعار نجاح (`quickAdded`).
- **الاختبارات التلقائية والتأكد الصارم (TDD Red -> Green):**
  - إضافة واجتياز اختبار `C7.25` في `tests/e2e/tier3-cross-feature.test.ts` للتحقق من تضمين كارت الرؤى الفورية، تنبيه الملاحظات، وعملية الإضافة السريعة للأصناف المفضلة إلى السلة.
  - اجتياز بوابات الجودة الإلزامية:
    - `npm run typecheck` (0 errors).
    - `npm run test:e2e` (236/236 tests passed 100%).
**الملفات المتأثرة:** `src/components/orders/order-form.tsx`, `tests/e2e/tier3-cross-feature.test.ts`, `PROJECT_LOG.md`

## [2026-09-12] المرحلة 11 — ترقية شاشة الملف التعريفي للعميل مع الأصناف المفضلة وقنوات التوصيل (Task 5: Customer Profile Refinement)
**النوع:** UI & UX Precision, Dark Kitchen Delivery Insights & Customer Favorites Leaderboard (TDD, Task 5)
**الدافع والمشكلة:**
- استكمالاً لتطوير تجربة نظام إدارة العملاء (CRM 2.0) وضبط التناظر التنفيذي لشاشات النظام.
- ترقية شاشة الملف التعريفي للعميل (`/customers/[id]`) لتعكس نموذج عمل الدارك كيتشن السحابي (100% Delivery Only) مع إبراز قناة الطلب المفضلة ومنطقة التوصيل المعتادة.
- استبدال أوسمة فئات الولاء القديمة بشارة الشريحة السلوكية الخماسية (`VIP`, `REGULAR`, `NEW`, `AT_RISK`, `INACTIVE`) متوافقة مع الصفرية الصارمة لنظام النقاط والمكافآت (Zero Points & Zero Rewards).
- إبراز قسم متكامل لقائمة الأصناف الأكثر طلباً للعميل (Customer Favorites Leaderboard) مع عدد مرات الطلب وسعر كل صنف.
- توحيد الحاوية الخارجية مع المعيار المعتمد لباقي شاشات لوحة التحكم (`mx-auto flex w-full max-w-[1536px] flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8`).
**اللي اتعمل:**
- **ترقية المكوّن `src/components/customers/customer-profile-client.tsx`:**
  - ضبط الحاوية القياسية المتناظرة `max-w-[1536px]` مع هوامش متناسقة على الموبايل والديسكتوب.
  - استبدال شارة الولاء القديمة بشارة الشريحة التشغيلية الذكية (`renderSegmentBadge`) مستندة إلى `customer.segment` مع ألوان وأيقونات مميزة لكل شريحة (`VIP` عنبري بنجمة، `REGULAR` زمردي، `NEW` سماوي ببريق، `AT_RISK` برتقالي بتحذير، `INACTIVE` رمادي).
  - إضافة بطاقة **الأصناف الأكثر طلباً للعميل (Customer Favorites)** بأيقونة شوكة وسكين `Utensils`، تعرض ترتيب الأصناف المفضلة للمستخدم مع اسم الصنف، سعره، ووسام عدد مرات تكراره (`timesOrdered`). في حالة عدم وجود طلبات سابقة، تظهر رسالة خالية لطيفة (`noFavorites`).
  - إضافة بطاقة **تفضيلات التوصيل والدارك كيتشن (Dark Kitchen & Delivery Insights)** تبرز وسام التأكيد على نموذج التوصيل 100% (`deliveryOnlyNotice`)، والمنصة المفضلة للطلب (`preferredPlatform`)، ومنطقة التوصيل المعتادة (`usualDeliveryZone`) مع أيقونات توضيحية.
  - الحفاظ التام على المكونات التشغيلية الحساسة: شريط فحص مشاكل الطلبات السابقة (`CustomerProblemOrdersBanner`)، محرر ملاحظات وتفضيلات العميل (`CustomerNotesEditor`)، وجدول سجل الطلبات الكامل (`CustomerOrderHistoryTable`).
- **الاختبارات التلقائية والتأكد الصارم (TDD Red -> Green):**
  - إضافة واجتياز اختبار `C7.24` في `tests/e2e/tier3-cross-feature.test.ts` للتحقق من حاوية `1536px`، وعرض الأصناف المفضلة `favoriteProducts`/`favoritesTitle`، والمنصة المفضلة `preferredPlatform`، والشريحة `segment`.
  - التحقق من اجتياز البوابات الإلزامية:
    - `npm run typecheck` (0 errors).
    - `npm run test:e2e` (235/235 tests passed 100%).
**الملفات المتأثرة:** `src/components/customers/customer-profile-client.tsx`, `tests/e2e/tier3-cross-feature.test.ts`, `PROJECT_LOG.md`

## [2026-09-12] المرحلة 11 — ضبط تناظر وتوزيع عناصر شاشة العملاء وشبكة الأعمدة المتوازنة (Task 4: Customer Directory UI & Layout Precision)
**النوع:** UI & Layout Precision, Grid Balance & CRM 2.0 Directory (TDD, Task 4)
**الدافع والمشكلة:**
- تطبيق مبادئ التصميم الدقيقة والتناظر التنفيذي لشاشة دليل العملاء (`/customers`) وفق معايير النظام وقواعد التصميم الحديثة.
- توحيد الحاوية الخارجية مع بقية شاشات لوحة التحكم القياسية (`mx-auto flex w-full max-w-[1536px] flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8`).
- توحيد ارتفاع وضوابط شريط الفلاتر (`h-10`) بالكامل، وتحديث قائمة التصفية لتعتمد على الشرائح التشغيلية الخمس (`VIP`, `REGULAR`, `NEW`, `AT_RISK`, `INACTIVE`)، مع إضافة زر تصدير Excel وزر إعادة الضبط.
- إبراز 4 بطاقات KPI تنفيذية متطابقة ومتناظرة تحتوي على مؤشر العملاء المعرضين للفقد ⚠️ (`atRiskCount`) مع أرقام مجدولة (`tabular-nums font-mono text-2xl sm:text-3xl font-bold`).
- إعادة هندسة جدول العملاء بشبكة ثابتة (`table-fixed w-full`) مقسمة إلى 7 أعمدة بنسب مئوية دقيقة مجموعها 100%، متضمنة عمود الشريحة الملون وعمود إجمالي الإنفاق بالجنية المصري.
**اللي اتعمل:**
- **مكوّن العميل الرئيسي `src/components/customers/customers-client.tsx`:**
  - ضبط الحاوية القياسية المتناظرة `max-w-[1536px]` والـ padding المتجاوب.
  - استبدال حالة الفلترة القديمة (`tier`) بحالة الشريحة (`segment`) وتمريرها في استعلام الـ API.
  - ترويسة مرنة تحتوي على العنوان وزر تصدير ملف إكسل المباشر (`Download` icon) وزر التحديث (`RefreshCw` icon).
- **بطاقات المؤشرات التنفيذية `src/components/customers/customer-kpi-cards.tsx`:**
  - 4 بطاقات تنفيذية متناظرة ذات شبكة متساوية:
    1. إجمالي العملاء (`stats.totalCustomers`، أيقونة `Users`، لمسة زرقاء).
    2. عملاء جدد هذا الشهر (`stats.newThisMonth`، أيقونة `UserPlus`، لمسة زمردية).
    3. كبار العملاء VIP (`stats.vipCount`، أيقونة `Crown`، لمسة عنبرية).
    4. معرّضون للفقد ⚠️ (`stats.atRiskCount || 0`، أيقونة `AlertTriangle`، لمسة برتقالية).
  - استخدام خط monospace وأرقام مجدولة عريضة متناسقة.
- **شريط الفلاتر الموحد `src/components/customers/customer-filter-bar.tsx`:**
  - توحيد ارتفاع كافة عناصر التحكم إلى `h-10` بدقة تامة بدون أي تفاوت.
  - حقل بحث بالاسم ورقم الهاتف مع زر مسح فوري، وقائمة منسدلة لاختيار الشريحة بخياراتها الخمس، وزر تفعيل فلتر المشاكل بتصميم عالي التباين، وزر إعادة الضبط، وزر تصدير Excel، وزر التحديث.
- **جدول دليل العملاء `src/components/customers/customer-table.tsx`:**
  - تثبيت شبكة الأعمدة السبعة بنسب مئوية دقيقة مجموعها 100%:
    1. العميل: `w-[22%] min-w-[170px]` (أفاتار الحروف + الاسم + العنوان).
    2. الهاتف: `w-[16%] min-w-[140px]` (شريحة LTR مع زر النسخ السريع).
    3. الشريحة: `w-[14%] min-w-[120px]` (أوسمة ملونة مميزة: VIP عنبري بنجمة، دائم زمردي، جديد سماوي، معرض للفقد برتقالي بتحذير، خامل رمادي).
    4. الطلبات: `w-[11%] min-w-[95px]` (العدد المجدول متمركزاً مع وسام المشاكل إن وجد).
    5. إجمالي الإنفاق: `w-[14%] min-w-[120px]` (المبلغ منسقاً مع رمز العملة).
    6. آخر طلب: `w-[13%] min-w-[110px]` (التاريخ المحلي).
    7. الإجراءات: `w-[10%] min-w-[95px]` (زر فحص البروفايل "عرض الملف").
  - دعم التجاوب وتحديث تذييل الترقيم الصفحي لحساب 7 أعمدة.
- **الاختبارات التلقائية والتأكد الصارم (TDD Red -> Green):**
  - إضافة واجتياز اختبار `C7.23` في `tests/e2e/tier3-cross-feature.test.ts` للتحقق من حاوية `1536px`، ونسب الأعمدة السبعة، وعرض الإنفاق والشريحة ومؤشر المعرضين للفقد.
  - التحقق من اجتياز البوابات الإلزامية:
    - `npm run typecheck` (0 errors).
    - `npm run test:e2e` (234/234 tests passed 100%).
**الملفات المتأثرة:** `src/components/customers/customers-client.tsx`, `src/components/customers/customer-kpi-cards.tsx`, `src/components/customers/customer-filter-bar.tsx`, `src/components/customers/customer-table.tsx`, `tests/e2e/tier3-cross-feature.test.ts`, `PROJECT_LOG.md`

## [2026-09-12] المرحلة 11 — قواميس الترجمة المتناظرة لترقية إدارة العملاء ونقطة البيع (Task 3: Symmetrical i18n Translations)
**النوع:** i18n & Localization, Symmetrical Dictionaries (TDD, Task 3)
**الدافع والمشكلة:**
- استكمالاً لمتطلبات ترقية نظام إدارة العملاء (CRM 2.0) ودعم شاشات نقطة البيع (POS) وتصدير البيانات: يلزم وجود مفاتيح ترجمة متناظرة 100% بين اللغتين العربية والإنجليزية (`ar.json` و `en.json`) لتجنب أي نصوص ثابتة أو أخطاء رندرة أثناء التبديل بين اللغات.
- التزام صارم بقواعد النظام: منع أي إشارة إلى النقاط أو المكافآت (Zero Points & Zero Rewards) والتأكيد على نموذج التوصيل فقط 100% (100% Delivery Only، بدون استلام/صالون).
- تغطية تسميات الشرائح التشغيلية الخمس (`VIP`, `REGULAR`, `NEW`, `AT_RISK`, `INACTIVE`)، ومؤشر المعرضين للفقد (`atRiskCount`)، وأعمدة الجدول (`segment`, `spent`)، وزر تصدير إكسل (`exportExcel`, `exporting`)، وبطاقة التفضيلات والمنصة المفضلة، وبطاقة الرؤى السريعة للعميل في نقطة البيع (`quickInsight`, `quickAdd`, `customerNotesAlert`, `favoriteItems`).
**اللي اتعمل:**
- **قاموس العربية `src/messages/ar.json`:**
  - إضافة مفتاح `kpis.atRiskCount`: `"معرّضون للفقد ⚠️"`.
  - إضافة مفاتيح `filters.exportExcel`: `"تصدير إكسل"`, `filters.exporting`: `"جارٍ التصدير..."`, `filters.allSegments`: `"كافة الشرائح"`.
  - إضافة مفاتيح `table.segment`: `"الشريحة"`, `table.spent`: `"إجمالي الإنفاق"`.
  - إضافة كتلة `segments` الكاملة:
    - `all`: `"كافة الشرائح"`, `VIP`: `"عميل VIP"`, `REGULAR`: `"عميل دائم"`, `NEW`: `"عميل جديد"`, `AT_RISK`: `"معرّض للفقد ⚠️"`, `INACTIVE`: `"عميل خامل"`.
  - إضافة حقول تفضيلات العميل في `profile`:
    - `segment`: `"شريحة العميل"`, `favoritesTitle`: `"الأصناف الأكثر طلباً (المفضلة)"`, `noFavorites`: `"لا توجد أصناف مفضلة مسجلة بعد"`, `timesOrdered`: `"{count} مرة"`, `preferredPlatform`: `"المنصة المفضلة"`, `usualDeliveryZone`: `"منطقة التوصيل المعتادة"`, `deliveryOnlyNotice`: `"جميع الطلبات توصيل دليفري 100%"`.
  - إضافة حقول الرؤية الفورية في `orders`:
    - `quickInsight`: `"معلومات العميل الفورية"`, `quickAdd`: `"إضافة للطلب"`, `quickAdded`: `"تمت إضافة الصنف للطلب"`, `customerNotesAlert`: `"تنبيه ملاحظات العميل"`, `favoriteItems`: `"الأصناف المفضلة"`.
- **قاموس الإنجليزية `src/messages/en.json`:**
  - مطابقة متناظرة كاملة لكافة المفاتيح المضافة أعلاه باللغة الإنجليزية في `customers.kpis`, `customers.filters`, `customers.table`, `customers.segments`, `customers.profile`, و `orders`.
- **الاختبارات التلقائية والتأكد الصارم (TDD Red -> Green):**
  - كتابة وتمرير اختبار `C7.22` في `tests/e2e/tier3-cross-feature.test.ts` للتحقق التلقائي من التناظر الدقيق لجميع المفاتيح المضافة.
  - التحقق من اجتياز البوابات الإلزامية:
    - `npm run typecheck` (0 errors).
    - `npm run test:e2e` (233/233 tests passed 100%).
**الملفات المتأثرة:** `src/messages/ar.json`, `src/messages/en.json`, `tests/e2e/tier3-cross-feature.test.ts`, `PROJECT_LOG.md`

## [2026-09-12] المرحلة 11 — مسار تصدير بيانات العملاء إلى Excel وتحديث الاستعلامات (Task 2: Customer Export API & Query Enhancement)
**النوع:** API & Query Enhancement, Export Capability (TDD, Task 2)
**الدافع والمشكلة:**
- توفير ميزة تصدير قائمة وسجلات العملاء إلى ملف Excel/CSV للمالك والإدارة لدعم الحملات التسويقية وحملات الواتساب والتواصل المباشر مع العملاء.
- ضمان التوافق الكامل مع اللغة العربية في برنامج Microsoft Excel عبر تصدير ملف CSV بمقدّمة UTF-8 BOM (`\uFEFF`) والترويسات العربية السليمة والهروب الدقيق للفواصل وعلامات التنصيص.
- تحديث مخطط استعلام العملاء `customerQuerySchema` في مسار `GET /api/customers` لدعم فلترة الشرائح الخمس (`VIP`, `REGULAR`, `NEW`, `AT_RISK`, `INACTIVE`) مع التحقق الصارم عبر Zod ورفض أي شرائح غير صالحة.
**اللي اتعمل:**
- **مخطط استعلام العملاء `src/app/api/customers/route.ts`:**
  - إضافة حقل `segment: z.enum(["VIP", "REGULAR", "NEW", "AT_RISK", "INACTIVE"]).optional()` إلى `customerQuerySchema`.
- **دالة تصدير العملاء `src/lib/customers.ts`:**
  - بناء دالة `generateCustomersCsv(customers: any[]): string` النقية لتوليد CSV يبدأ بـ UTF-8 BOM (`\uFEFF`) مع عناوين الأعمدة العربية:
    `اسم العميل`, `رقم الهاتف`, `الشريحة`, `إجمالي الطلبات`, `إجمالي الإنفاق (ج.م)`, `آخر طلب`, `الملاحظات`.
  - تطبيق الهروب الآمن للحقول النصية (`"field"`, واستبدال `"` بـ `""`) وتنسيق التاريخ وتسميات الشرائح بالعربية.
- **مسار التصدير `src/app/api/customers/export/route.ts`:**
  - إنشاء نقطة نهاية `GET /api/customers/export` محمية بصلاحيات `OWNER`, `MANAGER`, `CASHIER` عبر `requireApiRole`.
  - معالجة معاملات التصفية (`search`, `segment`, `hasProblems`) واستدعاء `listCustomers({ page: 1, limit: 5000, ... })`.
  - إرجاع ترويسات الاستجابة المناسبة للتنزيل الفوري: `Content-Type: text/csv; charset=utf-8` واسم الملف `Content-Disposition: attachment; filename="customers-YYYY-MM-DD.csv"`.
  - تقييد المسار وإرجاع كود 405 `METHOD_NOT_ALLOWED` على أفعال التعديل (`POST`, `PUT`, `PATCH`, `DELETE`) التزاماً بحظر الحذف والتعديل المباشر.
- **طبقة الخدمات `src/services/customers.ts`:**
  - رفع الحد الأقصى لمعلمة `limit` في `listCustomers` لدعم تصدير حتى 10,000 سجل في الدفعة الواحدة.
- **الاختبارات التلقائية والتأكد الصارم (TDD Red -> Green):**
  - إضافة وتمرير اختبار `F17.11` للتحقق من قبول الشرائح الصالحة ورفض الشرائح غير الصالحة عبر Zod.
  - إضافة وتمرير اختبار `F17.12` للتحقق من تصدير CSV بـ UTF-8 BOM والترويسات العربية والهروب الصارم واختبار حظر الأفعال غير المسموحة (405).
  - اجتياز البوابات الإجبارية: `npm run typecheck` (0 errors) و `npm run test:e2e` (232/232 tests passed 100%).
**الملفات المتأثرة:** `src/app/api/customers/route.ts`, `src/app/api/customers/export/route.ts`, `src/lib/customers.ts`, `src/services/customers.ts`, `tests/e2e/tier1-feature-coverage.test.ts`, `PROJECT_LOG.md`

## [2026-09-12] المرحلة 11 — محرك تقسيم العملاء الذكي وحساب المفضلة للدارك كيتشن (Task 1: Customer Domain & Service Layer CRM 2.0)
**النوع:** Architecture, Domain Engine & Service Layer (TDD, Task 1)
**الدافع والمشكلة:**
- استجابةً لمتطلبات CRM 2.0 للدارك كيتشن: إلغاء نظام النقاط والمكافآت بالكامل (No Points & No Rewards) لعدم ملاءمتها لطبيعة عمل المطبخ السحابي، والاعتماد على تقسيم تشغيلي ذكي لشرائح العملاء قائم على نموذج RFM (Recency, Frequency, Monetary).
- تخصيص النظام ليعمل بنسبة 100% توصيل (Delivery Only — No Pickup/Takeaway)، مع استنتاج المنصة الأكثر طلباً (`determinePreferredPlatform`) ومنطقة التوصيل المعتادة (`determineUsualDeliveryZone`).
- تمكين نقطة البيع والـ CRM من معرفة الأصناف الأكثر تفضيلاً للعميل (`calculateCustomerFavorites`) وإجمالي إنفاقه وشريحته وملاحظاته لدعم الكاشير باتخاذ قرارات سريعة وتوفير تجربة استثنائية.
**اللي اتعمل:**
- **محرك النطاق `src/lib/customers.ts`:**
  - تعريف نوع وبيانات الشرائح `CustomerSegment = "VIP" | "REGULAR" | "NEW" | "AT_RISK" | "INACTIVE"` مع `CustomerSegmentInfo` وشارات الألوان والوصف العربي والإنجليزي.
  - بناء دالة `determineCustomerSegment` وفق القواعد التشغيلية الصارمة:
    - **VIP:** طلبات ≥ 15 أو إنفاق ≥ 3,000 ج.م.
    - **Regular:** طلبات ≥ 3 وآخر طلب خلال آخر 30 يوماً.
    - **New:** 1-2 طلب وآخر طلب خلال آخر 30 يوماً.
    - **At Risk:** طلبات ≥ 3 وانقطع منذ 30 إلى 60 يوماً (أهم شريحة لإعادة التنشيط).
    - **Inactive:** انقطع منذ > 60 يوماً أو 0 طلبات.
  - بناء خوارزمية تجميع الأصناف المفضلة `calculateCustomerFavorites` لفرز المنتجات تنازلياً حسب الكمية مع استبعاد الطلبات الملغية.
  - بناء دالتي استنتاج منصة التوصيل المفضلة `determinePreferredPlatform` ومنطقة التوصيل المعتادة `determineUsualDeliveryZone` لعمليات الدليفري 100%.
  - الحفاظ على دوال التوافق السابقة بدون نقاط: `determineLoyaltyTier`, `calculateCustomerStats`, `identifyProblemOrders`, `formatCustomerPhone`.
- **طبقة الخدمات `src/services/customers.ts`:**
  - دعم فلترة الشريحة `segment?: CustomerSegment` في `listCustomers` مع احتساب عدد المعرضين للفقد `atRiskCount` في المؤشرات وإرجاع `spent`, `segment`, `segmentInfo` في عناصر القائمة.
  - ترقية `searchCustomersByPhone` لجلب الأصناف المفضلة `favoriteProducts`، الشريحة `segment`، إجمالي الإنفاق `lifetimeSpent`، وملاحظات العميل `notes` لاستخدامها في شاشة الـ POS الفورية.
  - ترقية `getCustomerProfile` لإرجاع الشريحة والمفضلة والمنصة المفضلة ومنطقة التوصيل المعتادة.
- **الاختبارات التلقائية والتأكد الصارم (TDD Red -> Green):**
  - كتابة وتمرير اختبارات F17.7 و F17.8 و F17.9 و F17.10 في `tests/e2e/tier1-feature-coverage.test.ts`.
  - التحقق بنجاح من البوابات الإجبارية: `npm run typecheck` (0 errors) و `npm run test:e2e` (230/230 tests passed 100%).
**الملفات المتأثرة:** `src/lib/customers.ts`, `src/services/customers.ts`, `tests/e2e/tier1-feature-coverage.test.ts`, `PROJECT_LOG.md`

## [2026-09-12] اكتمال المرحلة 11 — قاعدة بيانات العملاء وسجل النشاط وبروفايل العميل (Phase 11: Customer Database, CRM & Customer Profile Completion)
**النوع:** Quality Engineering & CRM Verification Gate (Task 11.6)
**الدافع والمشكلة:**
- إتمام المرحلة 11 بالكامل وتأكيد مطابقة النظام لكافة متطلبات سجل العملاء وبروفايل العميل وإدارة علاقات العملاء (§FR-CUST: FR-CUST-01 through FR-CUST-08 و UC-12).
- إنشاء وتشغيل سكربت التحقق الآلي الشامل المخصص للمرحلة 11 (`scripts/verify-phase11.ts`) لاختبار كافة السيناريوهات التشغيلية والحسابية والأمنية بتناغم بين طبقة الخدمات وقاعدة البيانات ومسارات الـ API.
- التحقق الصارم من بوابات الجودة الإجبارية: خلو الأخطاء البرمجية من الـ Typescript (`npm run typecheck`)، اجتياز سويت اختبارات الـ E2E بنسبة 100%، ونجاح بناء الإنتاج عبر Turbopack (`npm run build`).
**اللي اتعمل:**
- **بناء وتشغيل سكربت التحقق الآلي المخصص للمرحلة 11 `scripts/verify-phase11.ts` (7/7 فحوصات بنجاح 100%):**
  1. **الخطوة 1: نظافة ما قبل التحقق وتجهيز البيئة (Setup & Pre-verification Cleanliness):** إنشاء مستخدم كاشير اختباري وكتالوج براند وفئة ومنتج ومنصة تجريبية، وتنظيف أي بيانات سابقة بدقة مع احترام قيود المفاتيح الأجنبية.
  2. **الخطوة 2: الإنشاء التلقائي ومنع التكرار (FR-CUST-01, FR-CUST-02, FR-CUST-03):** التحقق من دالة `findOrCreateCustomer` في إنشاء عميل جديد برقم فريد، وتحديث العنوان والملاحظات مع إعادة استخدام نفس معرف العميل `customerId` دون تكرار السجل، واختبار دالة البحث السريع ببادئة الهاتف `searchCustomersByPhone` وتطبيع الأرقام المصرية وعزلها بالاتجاه `dir="ltr"` عبر `formatCustomerPhone`.
  3. **الخطوة 3: شرائح الولاء وحسابات القيمة الدائمة (FR-CUST-06):** التحقق الدقيق من دالة `determineLoyaltyTier` عبر العتبات المحددة (1 أوردر -> NEW & BRONZE، 6 أوردرات -> RETURNING & SILVER، 20 أوردر -> RETURNING & GOLD، 35 أوردر -> RETURNING & PLATINUM)، وحساب إجمالي الإنفاق واستبعاد الأوردرات الملغية ومتوسط قيمة الطلب (AOV) وتاريخ آخر طلب والبراند المفضل عبر `calculateCustomerStats`.
  4. **الخطوة 4: رصد وتصنيف الطلبات المشاكل (FR-CUST-05):** إنشاء طلبات فعلية ملغية بسبب مشاكل التوصيل `DELIVERY_ISSUE` ومشاكل الجودة `QUALITY_ISSUE` وطلب مكتمل، والتأكد من دقة `identifyProblemOrders` في عزل المشاكل وحساب نسبتها (67%).
  5. **الخطوة 5: دليل العملاء والترقيم والفلترة (Customer Directory Service):** اختبار خدمة `listCustomers` مع الترقيم الفعلي (`page: 1, limit: 10`)، فلترة البحث بالاسم والهاتف، فلترة الشريحة الذهبية `tier: "GOLD"`، فلترة الطلبات المشاكل `hasProblems: true` وعزل العملاء المتضررين، واحتساب مؤشرات الأداء اللحظية (`totalCustomers`, `newThisMonth`, `vipCount`, `avgSpent`).
  6. **الخطوة 6: تعديل الملاحظات وسجل التدقيق المعاملي (FR-CUST-08, FR-AUD-01):** استدعاء `updateCustomerNotes` وحفظ تفضيلات العميل، والتحقق من تسجيل الحدث آلياً في جدول `AuditLog` داخل نفس المعاملة وتوثيق `oldValue` و `newValue` وربط العملية بهوية المستخدم.
  7. **الخطوة 7: أمان طبقة الـ API ومنع الحذف النهائي (FR-CUST Immutability):** اختبار مسارات `GET /api/customers` و `GET /api/customers/[id]` واسترجاع كود 200 والبيانات الكاملة للمستخدمين المصرح لهم، والتأكد من إرجاع كود 405 `METHOD_NOT_ALLOWED` عند استدعاء `DELETE /api/customers` أو `DELETE /api/customers/[id]`، والتأكد البرمجي من خلو خدمة العملاء من أي دالة حذف نهائي (Strict Immutability).
- **إضافة أمر التحقق في `package.json`:**
  - إضافة `"verify:phase11": "tsx scripts/verify-phase11.ts"`.
- **اجتياز بوابات الجودة الصارمة 100%:**
  - `scripts/verify-phase11.ts`: 7/7 فحوصات كاملة وناجحة 100%.
  - `npm run typecheck` (`tsc --noEmit`): 0 أخطاء.
  - `npm run test:e2e` (`run-all.ts`): 226/226 اختباراً بنسبة نجاح 100% عبر كافة المستويات (T1: 90, T2: 65, T3: 61, T4: 10).
  - `npm run build`: بناء إنتاج سليم وخالٍ من الأخطاء عبر Next.js 16 و Turbopack.
**الملفات المتأثرة:** `scripts/verify-phase11.ts`, `package.json`, `PROJECT_LOG.md`

## [2026-09-12] إدارة العملاء — ملف العميل الشامل وفاحص مشاكل الطلبات ومحرر الملاحظات (Customer Profile, Problem Orders Inspector & Notes Editor)
**النوع:** UI/UX Engineering & Customer Profile Architecture (TDD, Task 11.5)
**الدافع والمشكلة:**
- عند استقبال مكالمة هاتفية أو طلب جديد أو مراجعة شكوى عميل، يحتاج الكاشير والمدير إلى شاشة متكاملة تجمع كافة تفاصيل العميل في مكان واحد: سجل الإنفاق، شريحة الولاء، البراند المفضل، وملاحظات التوصيل والتفضيلات الخاصة.
- الأهمية القصوى لرصد وتنبيه المشغل بأي طلبات سابقة واجهت مشاكل تشغيلية (إلغاء، مشاكل توصيل، أو مشاكل جودة) لتقديم عناية خاصة وتفادي تكرار الأخطاء.
- توفير محرر ملاحظات فوري يدعم التحديثات المتفائلة وحفظ التعديلات في قاعدة البيانات وسجل التدقيق `AuditLog`.
**اللي اتعمل:**
- **بناء شريط تنبيه الطلبات المشاكل `src/components/customers/customer-problem-orders-banner.tsx`:**
  - عرض بطاقة تنبيه بارزة وعالية التباين تحذر الكاشير والمدير عند وجود طلبات سابقة ملغية أو بها مشاكل تشغيلية.
  - تحليل تفصيلي بالأوسمة الملونة لعدد المشاكل موزعة: أوردرات ملغية، مشاكل توصيل، ومشاكل جودة.
  - إبراز وسم السجل النظيف الإيجابي في حالة خلو سجل العميل من أي مشكلة.
- **بناء محرر ملاحظات وتفضيلات العميل `src/components/customers/customer-notes-editor.tsx`:**
  - حقل نصي مخصص لكتابة التعليمات والتفضيلات الدائمة مع زر حفظ تفاعلي ومؤشر حالة التحميل والتأكيد الفوري.
  - حفظ التعديلات عبر مسار `PATCH /api/customers/[id]` مع تسجيل الحدث في `AuditLog` داخل المعاملة.
- **بناء جدول سجل الطلبات التاريخي `src/components/customers/customer-order-history-table.tsx`:**
  - استعراض كامل للطلبات السابقة للعميل باستخدام `table-fixed w-full`.
  - أعمدة رقم الأوردر، البراند والمنصة بأوسمة ملونة، حالة الطلب، إجمالي الفاتورة، تاريخ وتوقيت الطلب، وسبب الإلغاء إن وجد.
- **بناء المكون العميل لبروفايل العميل `src/components/customers/customer-profile-client.tsx`:**
  - بطاقة رئيسية (Hero Banner) أنيقة تضم الحرف التعريفي للعميل واسمه وشريحة ولائه (Bronze, Silver, Gold, Platinum).
  - شريحة الهاتف معزولة الاتجاه `dir="ltr"` مع دعم النسخ السريع والاتصال الهاتفي الفوري (`tel:...`).
  - شبكة إحصائيات القيمة الإجمالية للعميل (إجمالي الطلبات، إجمالي الإنفاق، متوسط قيمة الطلب AOV، والبراند المفضل الأكثر طلباً).
  - دمج شريط تنبيه المشاكل ومحرر الملاحظات وجدول سجل الطلبات.
- **بناء صفحة الخادم `src/app/[locale]/(dashboard)/customers/[id]/page.tsx`:**
  - التحقق من صلاحيات الدخول عبر `requirePageUser()` للأدوار المعتمدة (OWNER, MANAGER, CASHIER).
  - جلب الملف الشامل للعميل عبر `getCustomerProfile(id)` والتعامل الآمن مع عدم وجود العميل `notFound()`.
- **الاختبارات وبوابات الجودة (TDD):**
  - إضافة الاختبار `C7.21` في `tests/e2e/tier3-cross-feature.test.ts`.
  - التحقق من طور الفشل (Red phase) ثم اجتياز الاختبار بنجاح (Green phase).
  - اجتياز فحص الأنواع `npm run typecheck` بنسبة 100% (0 أخطاء).
  - اجتياز سويت الاختبارات الشامل `npm run test:e2e` بنجاح (226/226 اختبار، 100%).
**الملفات المتأثرة:** `src/components/customers/customer-problem-orders-banner.tsx`, `src/components/customers/customer-notes-editor.tsx`, `src/components/customers/customer-order-history-table.tsx`, `src/components/customers/customer-profile-client.tsx`, `src/app/[locale]/(dashboard)/customers/[id]/page.tsx`, `tests/e2e/tier3-cross-feature.test.ts`, `PROJECT_LOG.md`

## [2026-09-12] إدارة العملاء — شاشة الدليل ولوحة مؤشرات الـ CRM والتنقل الثابت (Customer Directory Dashboard, Filter Bar, Fixed Table & Navigation)
**النوع:** UI/UX Architecture & Enterprise CRM Dashboard (TDD, Task 11.4)
**الدافع والمشكلة:**
- يحتاج فريق التشغيل (الكاشير، المدير، والمالك) إلى لوحة تحكم تنفيذية مركزية لاستعراض العملاء، تتبع نمو القاعدة الجماهيرية ونسب كبار العملاء VIP، والوصول الفوري لأي عميل بالاسم أو رقم الهاتف.
- الحاجة لتوفير فلترة ذكية لعزل "العملاء أصحاب المشاكل" لحل شكاواهم استباقياً، وفلترة العملاء حسب شرائح الولاء (Bronze/Silver/Gold/Platinum/New).
- ضمان ثبات تخطيط الجدول التشغيلي عبر `table-fixed` لمنع اهتزاز الأعمدة، وعزل اتجاه أرقام الهواتف عبر `dir="ltr"` لمنع أي تشوه بصري للأرقام في اتجاه الـ RTL.
- تضمين رابط العملاء في شريط التنقل العلوي (`/customers`) مع الحفاظ الصارم على معيار عدم تداخل شريط التنقل (Zero-Overlap Invariant).
**اللي اتعمل:**
- **بناء بطاقات المؤشرات التنفيذية `src/components/customers/customer-kpi-cards.tsx`:**
  - 4 بطاقات تفاعلية أنيقة: إجمالي العملاء، الجدد هذا الشهر، كبار العملاء (VIP)، ومتوسط إنفاق العميل بالجنيه المصري (EGP).
  - دعم كامل للوضع الداكن والتدرجات اللونية المعبرة وأرقام بخطوط `font-mono` و `tabular-nums`.
- **بناء شريط البحث والفلترة `src/components/customers/customer-filter-bar.tsx`:**
  - حقل بحث فوري يدعم الاسم ورقم الهاتف مع زر مسح سريع.
  - قائمة منسدلة لاختيار شريحة الولاء (كافة الشرائح، جدد، برونزي، فضي، ذهبي، بلاتيني).
  - زر تبديل بارز عالي التباين لعزل العملاء أصحاب المشاكل (`hasProblemsOnly`) مع أيقونة تنبيه ملفتة.
  - زري التحديث التلقائي وإعادة الضبط.
- **بناء جدول العملاء المتناظر `src/components/customers/customer-table.tsx`:**
  - استخدام `table-fixed w-full` مع نسب عرض محددة لكل عمود لمنع انكسار التخطيط.
  - وسم رقم الهاتف معزول الاتجاه `dir="ltr"` مع إمكانية النسخ بنقرة واحدة وتأكيد بصري فوري.
  - أوسمة ملونة لكل شريحة ولاء، وعدّاد الطلبات مع وسم تحذيري لأي عميل لديه طلبات مشاكل سابقة.
  - تذييل ترقيم مرن يدعم التنقل السريع بين الصفحات.
- **بناء المكون العميل الرئيسي `src/components/customers/customers-client.tsx`:**
  - تنظيم حالة البحث مع Debounce بمقدار 300ms لترشيد الاستعلامات نحو `/api/customers`.
  - إدارة متزامنة لحالات الفلترة والترقيم والتحميل.
- **بناء صفحة الخادم `src/app/[locale]/(dashboard)/customers/page.tsx`:**
  - حماية المسار عبر `requirePageUser()` مع التحقق من الأدوار (OWNER, MANAGER, CASHIER).
  - الجلب المسبق للبيانات الأولية عبر `listCustomers` مع تأمين التسلسل للـ App Router.
- **تحديث شريط التنقل `src/components/layout/dashboard-header.tsx`:**
  - إضافة أيقونة `Contact` وعنصر التنقل `/customers` في `coreDesktopNavItems` بعد الأوردرات مباشرة لكافة الأدوار التشغيلية.
  - الحفاظ التام على قيود `min-w-0`, `no-scrollbar`, `overflow-x-auto` وحماية الشاشات الصغيرة.
- **الاختبارات وبوابات الجودة (TDD):**
  - إضافة الاختبار `C7.20` في `tests/e2e/tier3-cross-feature.test.ts`.
  - التحقق من طور الفشل (Red phase) ثم اجتياز الاختبار بنجاح (Green phase).
  - اجتياز فحص الأنواع `npm run typecheck` بنسبة 100% (0 أخطاء).
  - اجتياز سويت الاختبارات الشامل `npm run test:e2e` بنجاح (225/225 اختبار، 100%).
**الملفات المتأثرة:** `src/components/customers/customer-kpi-cards.tsx`, `src/components/customers/customer-filter-bar.tsx`, `src/components/customers/customer-table.tsx`, `src/components/customers/customers-client.tsx`, `src/app/[locale]/(dashboard)/customers/page.tsx`, `src/components/layout/dashboard-header.tsx`, `tests/e2e/tier3-cross-feature.test.ts`, `PROJECT_LOG.md`

## [2026-09-12] إدارة العملاء — قواميس الترجمة ثنائية اللغة والتوطين المتناظر (Bilingual Customer CRM Translation Dictionaries)
**النوع:** Internationalization & UI Localization (TDD, Task 11.3)
**الدافع والمشكلة:**
- توفير تجربة مستخدم عربية كاملة وثرية مع تناظر دقيق باللغة الإنجليزية لوحدة إدارة العملاء وقاعدة بيانات الـ CRM، طبقاً لمعايير التصميم الرفيعة `/ui-ux-pro-max` و `/frontend-design`.
- توطين شامل لمؤشرات الأداء الرئيسية (KPIs)، فلاتر البحث والشرائح، جداول استعراض العملاء، وسام شرائح الولاء، تنبيهات الطلبات المشاكل، ومحرر ملاحظات العميل.
**اللي اتعمل:**
- **إضافة ترجمات شريط التنقل (`nav.customers`):**
  - إضافة `"customers": "العملاء"` في `src/messages/ar.json`.
  - إضافة `"customers": "Customers"` في `src/messages/en.json`.
- **بناء النطاق الكامل لترجمات العملاء (`customers` namespace):**
  - شمل المفاتيح الرئيسية للواجهة: `title`, `subtitle`.
  - مؤشرات الأداء: `kpis` (`totalCustomers`, `newThisMonth`, `vipCount`, `avgSpent`).
  - الفلاتر وأدوات التحكم: `filters` (`searchPlaceholder`, `allTiers`, `tierNew`, `tierBronze`, `tierSilver`, `tierGold`, `tierPlatinum`, `hasProblemsOnly`, `reset`, `refresh`).
  - جدول العملاء: `table` (`customer`, `phone`, `tier`, `ordersCount`, `lastOrder`, `actions`, `viewProfile`, `empty`, `showingResults`, `problemBadge`, `page`, `of`, `previous`, `next`).
  - وسوم شرائح الولاء: `tiers` (`NEW`, `BRONZE`, `SILVER`, `GOLD`, `PLATINUM`).
  - صفحة البروفايل وفاحص المشاكل: `profile` (`backToList`, `basicInfo`, `firstOrder`, `lastOrder`, `lifetimeSpent`, `totalOrders`, `aov`, `preferredBrand`, `notesTitle`, `notesPlaceholder`, `saveNotes`, `savingNotes`, `notesSaved`, `notesError`, `orderHistory`, `problemOrdersTitle`, `problemOrdersDesc`, `noOrders`, `call`, `copyPhone`, `phoneCopied`, `address`, `noAddress`, `orderNumber`, `brand`, `platform`, `status`, `total`, `date`, `cancelReason`, `deliveryNotes`, `items`, `noProblems`, `problemCancelled`, `problemDelivery`, `problemQuality`).
- **الاختبارات وبوابات الجودة (TDD):**
  - إضافة الاختبار `C7.19` في `tests/e2e/tier3-cross-feature.test.ts`.
  - التحقق من طور الفشل (Red phase) ثم اجتياز الاختبار بنجاح (Green phase).
  - اجتياز فحص الأنواع `npm run typecheck` بنسبة 100% (0 أخطاء).
  - اجتياز سويت الاختبارات الشامل `npm run test:e2e` بنجاح (224/224 اختبار، 100%).
**الملفات المتأثرة:** `src/messages/ar.json`, `src/messages/en.json`, `tests/e2e/tier3-cross-feature.test.ts`, `PROJECT_LOG.md`

## [2026-09-12] إدارة العملاء — مسارات الـ API المحمية وسجل التدقيق وحظر الحذف (Customer CRM API Routes, RBAC Protection & Deletion Immutability)
**النوع:** API Architecture & Role-Based Security (TDD, Task 11.2)
**الدافع والمشكلة:**
- توفير واجهات برمجية آمنة ومحمية بالصلاحيات تسمح للأدوار التشغيلية (المالك والمدير والكاشير) بالبحث في قاعدة بيانات العملاء واسترجاع الملف الشخصي الشامل وتحديث الملاحظات والبيانات.
- فرض الالتزام الصارم بقواعد عدم الحذف النهائي (No Hard Delete): منع أي محاولة لحذف سجلات العملاء عبر واجهة برمجة التطبيقات وإرجاع كود `405 Method Not Allowed`.
- التحقق الإجباري من مدخلات الاستعلام والتعديل باستخدام مخططات Zod لضمان سلامة البيانات وحماية النظام من القيم غير الصالحة.
**اللي اتعمل:**
- **بناء مسار مجموعة العملاء `src/app/api/customers/route.ts`:**
  - بناء وتصدير مخطط التحقق `customerQuerySchema`: يفرض قيود الترقيم الافتراضية (`page: 1`, `limit: 25`, بحد أقصى `100`) والتحقق من نصوص البحث وشرائح الولاء وحالة الطلبات المشاكل.
  - تأمين معالج `GET` بفحص الأدوار `requireApiRole("OWNER", "MANAGER", "CASHIER")` وتمرير الاستعلام لطبقة الخدمات `listCustomers`.
  - تطبيق معالجات الرفض الصارم `POST`, `PUT`, `PATCH`, و `DELETE` مع إرجاع كود `405 Method Not Allowed` ورسالة خطأ توضح حظر حذف أو تعديل المجموعة عشوائياً.
- **بناء مسار ملف العميل `src/app/api/customers/[id]/route.ts`:**
  - معالج `GET`: التحقق من صلاحية المستخدم واستدعاء `getCustomerProfile(id)`، وإرجاع كود `404` عند عدم وجود العميل أو `200` مع الملف الشامل للعميل وسجل طلباته ومؤشراته.
  - معالج `PATCH`: التحقق من الصلاحيات وتدقيق جسم الطلب عبر `updateCustomerBodySchema` (لتعديل الملاحظات أو العنوان أو الاسم)، واستدعاء خدمة التحديث مع تسجيل التغيير فورياً في `AuditLog` باسم المستخدم المنفذ.
  - معالج `DELETE`: إرجاع `405 Method Not Allowed` لضمان عدم حذف أي عميل نهائياً.
- **الاختبارات وبوابات الجودة (TDD):**
  - إضافة الاختبار `F17.6` في `tests/e2e/tier1-feature-coverage.test.ts` والتحقق من طور الفشل (Red phase) ثم النجاح التام (Green phase).
  - اجتياز فحص الأنواع `npm run typecheck` بنسبة 100% (0 أخطاء).
  - اجتياز سويت الاختبارات الشامل `npm run test:e2e` بنجاح (223/223 اختبار، 100%).
**الملفات المتأثرة:** `src/app/api/customers/route.ts`, `src/app/api/customers/[id]/route.ts`, `tests/e2e/tier1-feature-coverage.test.ts`, `PROJECT_LOG.md`

## [2026-09-12] إدارة العملاء — محرك حسابات النطاق وطبقة الخدمات وسجل التدقيق (Customer Domain Calculations, CRM Service Layer & Audit Trail)
**النوع:** Core Domain & Service Layer Architecture (TDD, Task 11.1)
**الدافع والمشكلة:**
- تتطلب إدارة مطبخ السوشي الداكن (Dark Kitchen) سجلاً مركزياً للعملاء يربط أرقام الهواتف الفريدة بسجل الطلبات والمشاكل التشغيلية، وحساب شرائح ولاء العميل بدقة (Bronze, Silver, Gold, Platinum) وتصنيف العميل (First-Time vs Returning).
- الحاجة لحساب مؤشرات القيمة الإجمالية للعميل (LTV و AOV والبراند المفضل) مع استبعاد الأوردرات الملغية مالياً من حسابات الإيراد، ورصد الطلبات التي واجهت مشاكل (إلغاء، مشاكل توصيل، أو جودة) لحماية تجربة العميل.
- الالتزام التام بقواعد المشروع: حظر الحذف النهائي للعملاء (No Hard Delete)، وتسجيل كافة التعديلات في جدول `AuditLog` داخل نفس المعاملة (Transaction).
**اللي اتعمل:**
- **إنشاء محرك حسابات النطاق في `src/lib/customers.ts` (دوال نقية بدون أثر جانبي):**
  - بناء `determineLoyaltyTier`: تحديد شريحة الولاء (Bronze: 1-4، Silver: 5-14، Gold: 15-29، Platinum: 30+) وتصنيف العميل كضيف جديد لأول مرة (`totalOrders <= 1`) أو عميل متكرر عائد (`totalOrders > 1`).
  - بناء `calculateCustomerStats`: حساب إجمالي إنفاق العميل Lifetime Spent ومتوسط قيمة الطلب AOV مع استبعاد الأوردرات الملغية، وتحديد تاريخ آخر طلب، وتحديد البراند المفضل الأكثر طلباً.
  - بناء `identifyProblemOrders`: فحص وتصنيف الطلبات التي واجهت مشاكل تشغيلية (الملغية، مشاكل التوصيل، مشاكل الجودة).
  - بناء `formatCustomerPhone`: تنميط أرقام الهواتف المصرية (إزالة الفواصل والأكواد الدولية وتوحيد البادئة) وعزل الاتجاه بواسطة محارف `\u202A` و `\u202C` لضمان التوافق التام مع اتجاه RTL دون أي انقلاب للأرقام.
- **توسيع طبقة الخدمات في `src/services/customers.ts`:**
  - بناء `listCustomers`: استعلام مرقم ومفلتر (بالبحث، والشريحة، والطلبات المشاكل) مع حساب الإحصائيات التنفيذية (إجمالي العملاء، الجدد هذا الشهر، كبار العملاء VIP، ومتوسط الإنفاق).
  - بناء `getCustomerProfile`: جلب الملف الشامل للعميل مع الأوردرات والمنتجات ومؤشرات النطاق والطلبات المشاكل وشريحة الولاء.
  - بناء `updateCustomerNotes` و `updateCustomer`: تحديث ملاحظات وبيانات العميل داخل `prisma.$transaction` مع تسجيل الحدث في `AuditLog` (action: "UPDATE", entityType: "Customer").
  - الحظر الصارم لأي دوال حذف لبيانات العميل (Zero delete exports).
- **الاختبارات وبوابات الجودة (TDD):**
  - إضافة الاختبارات `F17.1` حتى `F17.5` في `tests/e2e/tier1-feature-coverage.test.ts`.
  - التحقق من طور الفشل (Red phase) ثم النجاح التام (Green phase).
  - اجتياز فحص الأنواع `npm run typecheck` بنسبة 100% (0 أخطاء).
  - اجتياز سويت الاختبارات الشامل `npm run test:e2e` بنجاح (222/222 اختبار، 100%).
**الملفات المتأثرة:** `src/lib/customers.ts`, `src/services/customers.ts`, `tests/e2e/tier1-feature-coverage.test.ts`, `PROJECT_LOG.md`


## [2026-09-09] سجل المراقبة — تجاوز قيد العرض التجاوبي وتوسيع نافذة فحص الفوارق لشاشات سطح المكتب والتناظر التام (Audit Diff Modal Responsive Max-Width Override & Symmetrical Layout)
**النوع:** UI/UX Bugfix & Layout Engineering (TDD)
**الدافع والمشكلة:**
- بالرغم من تعيين `max-w-4xl` على `AuditDiffDialog` سابقاً، كانت النافذة تظل تترندر بحجم صغير ضيق (384px فقط) على شاشات الكمبيوتر والتابلت للمستخدم.
- التحليل الجذري كشف أن المكون الأساسي `DialogContent` في `src/components/ui/dialog.tsx` يحتوي على الصنف الافتراضي `sm:max-w-sm`. وبسبب قواعد أسبقية ميديا كويري في CSS وTailwind، فإن تعيين `max-w-4xl` بدون بادئة `sm:` لم يكن يلغي `sm:max-w-sm` عند نقاط توقف الشاشات الأكبر من 640px، مما أبقى النافذة محصورة في عرض 24rem (384px) فقط!
**اللي اتعمل:**
- **تجاوز قيد العرض التجاوبي في `src/components/audit/audit-diff-dialog.tsx`:**
  - تعيين `w-[95vw] sm:max-w-3xl md:max-w-4xl lg:max-w-5xl max-h-[88vh]`:
    - على الموبايل: عرض `w-[95vw]` لاستغلال المساحة المتاحة.
    - على أجهزة التابلت الصغيرة (`sm`): إلغاء `sm:max-w-sm` فورياً والتوسيع إلى `sm:max-w-3xl` (768px).
    - على التابلت والشاشات المتوسطة (`md`): التوسيع إلى `md:max-w-4xl` (896px).
    - على شاشات سطح المكتب (`lg` و`xl`): التوسيع إلى `lg:max-w-5xl` (1024px) لتوفير نافذة تنفيذية رحبة وواسعة جداً.
- **إعادة هندسة تناظر وتوازن بطاقات مقارنة الفوارق:**
  - تطبيق شبكة `grid grid-cols-1 md:grid-cols-[1fr,auto,1fr] items-stretch gap-3 sm:gap-4`:
    - تمدد البطاقتين (القيمة السابقة والقيمة الجديدة) بنفس الارتفاع الدقيق (`items-stretch`).
    - تساوي عرض العمودين بنسبة 50/50 على شاشات التابلت والكمبيوتر (`1fr` لكل بطاقة) مع توسيط أيقونة الانتقال في عقدة دائرية أنيقة.
    - إضافة بادج `-` و`+` مميز بألوان هادئة ومتناسقة مع تباين عالي للأرقام والنصوص.
    - تنسيق شريط ترويسة البيانات الوصفية (Metadata Summary Banner) بشبكة من 4 أعمدة متوازنة على `md+`.
- **الاختبارات وبوابات الجودة (TDD):**
  - إضافة الاختبار التراجعي `C7.18` في `tests/e2e/tier3-cross-feature.test.ts` والتحقق من طور الفشل (Red) ثم النجاح (Green).
  - اجتياز فحص الأنواع `npm run typecheck` بنسبة 100% (0 أخطاء).
  - اجتياز سويت الاختبارات الشامل `npm run test:e2e` بنجاح (217/217 اختبار، 100%).
  - اجتياز سكربت الفحص المخصص للمرحلة 10 `scripts/verify-phase10.ts` بنجاح (6/6 خطوات).
**الملفات المتأثرة:** `src/components/audit/audit-diff-dialog.tsx`, `tests/e2e/tier3-cross-feature.test.ts`, `PROJECT_LOG.md`

## [2026-09-09] سجل المراقبة — توسيع نافذة فحص الفوارق وإزالة فاحص JSON والمصطلحات التقنية (Spacious max-w-4xl Diff Modal & Elimination of Raw JSON & Tech Jargon)
**النوع:** UI/UX Excellence & Human-Centric Dialogue Design (TDD, Task 4)
**الدافع والمشكلة:**
- كانت نافذة فحص الفوارق السابقة ضيقة نسبيًا (`max-w-2xl`)، وتحتوي على مفتش بيانات JSON الخام مع أزرار نسخ ورموز برمجية غير موجهة لرجال الأعمال والإدارة.
- ظهور أسماء الحقول الإنجليزية البرمجية (`field`) كشرائح داخل بنود المقارنة وقيم الحالات والأدوار كأكواد غير مترجمة، مما يشتت المالك ويقلل من سلاسة التجربة التنفيذية.
**اللي اتعمل:**
- **توسيع أبعاد النافذة إلى `max-w-4xl` في `src/components/audit/audit-diff-dialog.tsx`:**
  - زيادة العرض إلى `max-w-4xl max-h-[85vh]` مع مساحات تنفس وحشوات واسعة `p-4 sm:p-7` وبطاقات مقارنة رحبة من عمودين بتصميم عالي التباين والأناقة.
- **إزالة مفتش بيانات JSON الخام بالكامل:**
  - التخلص من حالة `showRawJson` ودوال النسخ للحافظة `copyToClipboard` والأيقونات البرمجية والكتلة القابلة للطي.
- **تطهير واجهة المقارنة من الأكواد التقنية والمصطلحات البرمجية:**
  - إزالة شريحة اسم الحقل الإنجليزي (`diff.field`) والاكتفاء بالاسم العربي الفصيح (`diff.labelAr`).
  - تنسيق قيم الحالات (`status`) والأدوار (`role`) والقيم المنطقية (`isActive -> نشط / معطل`) والعملات النقدية باستخدام محرك `formatDomainValue` التلقائي.
- **تنسيق معرّف الكيان في الترويسة:**
  - استدعاء `formatHumanEntityId` وعرض المعرّف بشكل معزول الاتجاه `dir="ltr"` مع حفظ المعرّف الكامل في تلميح الفأرة `title`.
- **الاختبارات وبوابات الجودة (TDD):**
  - كتابة الاختبار التراجعي `C7.17` في `tests/e2e/tier3-cross-feature.test.ts` والتحقق من طور الفشل (Red) ثم النجاح (Green).
  - اجتياز فحص الأنواع `npm run typecheck` بنسبة 100% (0 أخطاء).
  - اجتياز سويت الاختبارات الشامل `npm run test:e2e` بنجاح (216/216 اختبار).
**الملفات المتأثرة:** `src/components/audit/audit-diff-dialog.tsx`, `tests/e2e/tier3-cross-feature.test.ts`, `PROJECT_LOG.md`

## [2026-09-09] سجل المراقبة — تصميم شبكي متناظر ومحكم للجدول مع حماية الاتجاه (Symmetric Table-Fixed Grid & Direction-Safe Entity Layout)
**النوع:** UI/UX Balance & Tabular Architecture Refinement (TDD, Task 3)
**الدافع والمشكلة:**
- جدول سجل التدقيق كان يعاني من عدم ثبات وتناظر عرض الأعمدة مع اختلاف طول النصوص (Column Drift)، وتكدس بعض الخلايا وانكماش أخرى على شاشات المراقبة.
- علامة الهاش `#` في معرّفات الكيانات والأوردرات كانت تنقلب إلى يسار المعرّف أو وسطه تحت اتجاه RTL العام للصفحة، مما يسبب إرباكًا بصريًا.
**اللي اتعمل:**
- **تطبيق الشبكة الثابتة المتناظرة `table-fixed w-full` في `src/components/audit/audit-table.tsx`:**
  - تثبيت أوزان ونسب الأعمدة الستة بدقة تامة لمنع أي انزلاق:
    1. الوقت والتاريخ: `w-[15%] min-w-[130px]` (تاريخ بارز + توقيت دقيق مع أيقونة `Clock` وأرقام مجدولة).
    2. المنفّذ / المستخدم: `w-[17%] min-w-[150px]` (أفاتار ملون برمزين + اسم المستخدم ودوره).
    3. نوع الإجراء: `w-[11%] min-w-[95px]` (وسام ملون موحد العرض `w-24 justify-center py-1` بنقطة حيوية).
    4. الكيان والمعرّف: `w-[17%] min-w-[150px]` (وسام الكيان المترجم + شريحة المعرّف المعزولة).
    5. ملخص التغيير: `w-[28%] min-w-[200px]` (استخدام محرك `formatHumanSummary` مع قص آمن وتلميح كامل `title`).
    6. زر فحص الفارق: `w-[12%] min-w-[100px] text-center` (توسيط الزر التفاعلي وتوحيد حجمه).
- **عزل اتجاه المعرّفات البرمجية (`dir="ltr"`):**
  - فرض اتجاه من اليسار لليمين `dir="ltr"` على شريحة المعرّف مع خط الرموز المجدولة `tabular-nums font-mono` لمنع انقلاب رمز `#` في النصوص العربية.
- **الاختبارات وبوابات الجودة (TDD):**
  - كتابة الاختبار التراجعي `C7.16` في `tests/e2e/tier3-cross-feature.test.ts` والتحقق من طور الفشل (Red) ثم النجاح (Green).
  - اجتياز فحص الأنواع `npm run typecheck` بنسبة 100% (0 أخطاء).
  - اجتياز سويت الاختبارات الشامل `npm run test:e2e` بنجاح (215/215 اختبار).
**الملفات المتأثرة:** `src/components/audit/audit-table.tsx`, `tests/e2e/tier3-cross-feature.test.ts`, `PROJECT_LOG.md`

## [2026-09-09] سجل المراقبة — محرك الصياغة البشرية باللغة العربية وتنسيق معرّفات الكيانات الآمن للاتجاه (Human-Centric Arabic Summary Engine & Direction-Safe Entity Formatter)
**النوع:** Core Domain Engine & Human Experience Architecture (TDD, Task 2)
**الدافع والمشكلة:**
- كانت شاشات المراقبة تعرض نصوصًا برمجية خام وقيم Boolean جافة (`true -> false`) وأسماء حقول ومعرّفات UUID طويلة تفيض خارج حدود الخلايا وتسبب تشوهات بصرية، بالإضافة إلى انقلاب علامة `#` في اتجاه RTL لعدم عزل اتجاه النصوص البرمجية (`dir="ltr"`).
- الحاجة إلى محرك ذكي يحوّل أحداث التدقيق التقنية فوراً إلى لغة عربية طبيعية فصيحة ومباشرة (مثل: "إيقاف النشاط (تعطيل الحساب)"، "تحديث الحالة: جديد ➔ مؤكد"، "تعديل الدور: كاشير ➔ مدير").
**اللي اتعمل:**
- **تحديث وتوسيع قاموس حقول النطاق `AUDIT_FIELD_DICTIONARY` في `src/lib/auditDiff.ts`:**
  - تعديل ترجمة `isActive` إلى "حالة الحساب" (`labelAr: "حالة الحساب"`).
  - إضافة كافة حقول النطاق الناقصة: `shift`, `driver`, `customer`, `shiftId`, `closedAt`, `openedAt`, `actualCash`, `expectedCash`, `difference`.
- **بناء دالة تحويل قيم النطاق `formatDomainValue`:**
  - ترجمة الحالات والأدوار والقيم المنطقية والعملات (`EGP` و `ج.م`) تلقائيًا مع منع تسرب أي مصطلحات برمجية.
- **بناء محرك الملخص البشري الطبيعي `formatHumanSummary`:**
  - صياغة سردية عربية ذكية لعمليات: `CREATE`, `STATUS_CHANGE`, `CANCEL`, `DISCOUNT_APPROVE`, `DISCOUNT_REJECT`, `DISCOUNT_REQUEST`, و `UPDATE`.
  - معالجة ذكية لتغييرات `isActive` (تفعيل الحساب / تعطيل الحساب) وتغييرات الحالات باستخدام الأسهم النظيفة `➔` دون أي تشوه في الترتيب (Zero BiDi flips).
- **بناء منسق معرّفات الكيانات الذكي `formatHumanEntityId`:**
  - التعرف على أرقام الطلبات وعرضها مسبوقة بـ `#`.
  - اختصار معرّفات UUID الطويلة (36 حرفاً) إلى شريحة موجزة `#8c0f2069` مع حفظ المعرّف الكامل في خاصية `full`.
- **الاختبارات وبوابات الجودة (TDD):**
  - إضافة الاختبار التراجعي `F16.7` في `tests/e2e/tier1-feature-coverage.test.ts` والتحقق من طور الفشل (Red) ثم النجاح (Green).
  - اجتياز فحص الأنواع `npm run typecheck` بنسبة 100% (0 أخطاء).
  - اجتياز سويت الاختبارات الشامل `npm run test:e2e` بنجاح (214/214 اختبار).
**الملفات المتأثرة:** `src/lib/auditDiff.ts`, `tests/e2e/tier1-feature-coverage.test.ts`, `PROJECT_LOG.md`

## [2026-09-09] سجل المراقبة — إزالة تصدير CSV وتوسيع ترجمات الكيانات الشاملة (Audit UI: Remove CSV Export & Expand Entity Translations)
**النوع:** UI Refinement & i18n Completeness (TDD, Task 1)
**الدافع والمشكلة:**
- بناءً على طلب المستخدم وإعادة تركيز واجهة سجل المراقبة كأداة مراقبة حية تنفيذية فورية للمالك، تم استبعاد ميزة تصدير CSV لتقليل التعقيد والحفاظ على نظافة وترتيب الشريط العلوي.
- وجود بعض الكيانات التشغيلية في النظام مثل الورديات (`Shift`)، مناديب التوصيل (`DeliveryDriver`)، العملاء (`Customer`)، البراندات (`Brand`)، والمنصات (`Platform`) تفتقر إلى ترجمات متناظرة مخصصة في قاموس سجل التدقيق، مما كان يسبب ظهور الأسماء البرمجية بالإنجليزية في شاشات المراقبة.
**اللي اتعمل:**
- **إزالة تصدير CSV بالكامل من `src/components/audit/audit-client.tsx`:**
  - إزالة أيقونة `Download` وحالة التحميل `isExporting` ودالة التصدير `handleExportCsv`.
  - إزالة زر التصدير من شريط الهيدر لتحقيق صفاء بصري متناسق يركز على مؤشرات الأداء الحيوية (KPIs) وجدول السجلات.
- **توسيع قاموس الكيانات في ملفات الترجمة `src/messages/ar.json` و `src/messages/en.json`:**
  - إضافة ترجمات متناظرة لجميع الكيانات الناقصة:
    - `"Shift"`: "وردية تشغيل" / "Shift"
    - `"DeliveryDriver"`: "سائق توصيل" / "Delivery Driver"
    - `"Customer"`: "عميل" / "Customer"
    - `"Brand"`: "براند" / "Brand"
    - `"Platform"`: "منصة" / "Platform"
- **الاختبارات وبوابات الجودة (TDD):**
  - كتابة الاختبار التراجعي `C7.15` في `tests/e2e/tier3-cross-feature.test.ts` والتحقق من طور الفشل (Red) ثم النجاح (Green).
  - اجتياز فحص الأنواع `npm run typecheck` بنسبة 100% (0 أخطاء).
  - اجتياز سويت الاختبارات الشامل `npm run test:e2e` بنجاح (213/213 اختبار).
**الملفات المتأثرة:** `src/components/audit/audit-client.tsx`, `src/messages/ar.json`, `src/messages/en.json`, `tests/e2e/tier3-cross-feature.test.ts`, `PROJECT_LOG.md`

## [2026-09-09] إصلاح التجاوز والتداخل في شريط التنقل العلوي وتصميم متجاوب محكم (Navbar Responsive Overflow & Zero-Overlap Architecture)
**النوع:** Bugfix & Responsive Architecture Refinement (TDD, UI/UX Pro Max)
**الدافع والمشكلة:**
- بعد اكتمال المرحلة 10 وإضافة التبويب الثامن (`سجل المراقبة`) لحسابات المالك (`OWNER`)، ظهر تداخل بصري حرج على شاشات الحواسب المحمولة والشاشات المتوسطة (عرض 1024px إلى 1440px) حيث تداخل زر الإجراء الدائم `+ طلب جديد` مع تبويب `المستخدمين` وأخفى جزءاً منه.
- السبب الجذري: حاوية التبويبات `<nav>` كانت تفتقر إلى `min-w-0` و `overflow-x-auto`، مع وجود نصوص اسم المستخدم والبراند الكاملة التي استهلكت أكثر من 250px إضافية من عرض الهيدر، مما دفع التبويبات للتمدد خارج حدود الفليكس وتخطي الحاوية لتتصادم فيزيائيًا مع عناصر التحكم اليمنى.
**اللي اتعمل:**
- **تصميم استجابي ذكي ومحكم للشاشات (UI/UX Pro Max & Frontend Design):**
  1. **حماية الفليكس المطلقة (Zero-Overlap Architectural Invariant):** إضافة `min-w-0 overflow-x-auto no-scrollbar scroll-smooth` لحاوية التبويبات `<nav>`، مع ضبط حاوية عناصر التحكم اليمنى بـ `shrink-0 z-10`. هذا يمنع رياضيًا وفيزيائيًا أي تداخل أو تجاوز لعناصر التحكم مهما بلغت كثافة التبويبات أو صغر عرض النافذة.
  2. **تحسين وترشيد استهلاك المساحة الأفقية (استعادة أكثر من 260px):**
     - تحويل عرض نص اسم المستخدم ودوره (`user.name` و `tRoles(user.role)`) إلى الظهور فقط على شاشات `2xl:flex` (1536px فما فوق). على الشاشات الأصغر (1024px إلى 1535px)، يظهر زر المستخدم كأيقونة رمزية مدمجة أنيقة (`YM` مع نقطة حالة الدور وسهم منسدل وتلميح `title={user.name}`)، مما يوفر ~120px كاملة!
     - إخفاء الشعار الفرعي للبراند (`brandTag`: "إدارة الطلبات والتشغيل") على الشاشات الأقل من `2xl` (`hidden 2xl:inline`)، مما يوفر ~65px.
     - ضبط مقاس وحشوات التبويبات إلى `px-2 xl:px-2.5 py-1 text-xs xl:text-[13px] h-8 xl:h-8.5 gap-1 xl:gap-1.5`، مما يوفر أكثر من 70px عبر التبويبات الثمانية.
  3. **القائمة المنسدلة الإدارية الذكية «الإدارة ▾» (Compact Viewports lg:max-xl):**
     - على الشاشات المدمجة من 1024px إلى 1279px (`lg:max-xl`)، يتم تجميع العناصر الإدارية والرقابية (`المستخدمين` و `سجل المراقبة`) تلقائيًا داخل زر منسدل أنيق «الإدارة ▾» بأيقونة `ShieldCheck` وحالة نشطة مدمجة، مما يسمح بعرض كافة التبويبات التشغيلية دون الحاجة لأي تمرير أفقي!
     - على الشاشات الكبيرة (1280px فما فوق `xl`)، يتم عرض كافة التبويبات الثمانية كأزرار مستقلة مع مساحة راحة وتنفس تتجاوز 150px إلى 250px.
  4. **إضافة فئة التمرير النظيف في CSS:** إضافة `@utility no-scrollbar` في `src/app/globals.css` لتمكين التمرير الأفقي فائق النعومة بدون إظهار أشرطة التمرير القبيحة.
  5. **الترجمة المتناظرة:** إضافة مفتاح `"management": "الإدارة"` في `src/messages/ar.json` و `"management": "Management"` في `src/messages/en.json`.
  6. **سويت اختبارات التراجع الموجه بالسلوك (TDD):** إضافة الاختبار `C7.14` في `tests/e2e/tier3-cross-feature.test.ts` للتحقق من وجود المفاتيح وقواعد الأمان الهندسية في ملف الهيدر.
- **بوابات الجودة الصارمة:**
  - اجتياز اختبار التراجع `npm run test:e2e` بنسبة 100% (212/212 اختبار ناجح).
  - اجتياز فحص الأنواع الصارم `npm run typecheck` بنجاح (0 أخطاء).
  - اجتياز سكربت بوابة التحقق الآلي للمرحلة العاشرة `npx tsx scripts/verify-phase10.ts` بنجاح 100%.
  - اجتياز بناء الإنتاج الكامل `npm run build` بنجاح لكافة المسارات الـ 46.
**الملفات المتأثرة:** `src/components/layout/dashboard-header.tsx`, `src/app/globals.css`, `src/messages/ar.json`, `src/messages/en.json`, `tests/e2e/tier3-cross-feature.test.ts`, `PROJECT_LOG.md`

## [2026-09-09] اكتمال المرحلة 10 — سجل تدقيق العمليات ومراقبة الأنشطة وبوابة التحقق الآلي (Phase 10: Audit Log UI & Activity Monitoring Completion)
**النوع:** Quality Assurance & Automated Gate Verification (TDD)
**اللي اتعمل:**
- إنشاء سكربت بوابة التحقق الآلي الشامل للمرحلة العاشرة `scripts/verify-phase10.ts` مع تنفيذ 6 خطوات فحص تكاملي وعدائي بنسبة نجاح 100%:
  1. **الخطوة 1: التهيئة والنظافة البيئية والتجهيز (Setup & Pre-verification Cleanliness):**
     - إنشاء وتأمين مستخدمي الاختبار الثلاثة: المالك (`owner-verify-phase10@sushi.local`)، المدير (`manager-verify-phase10@sushi.local`)، والكاشير (`cashier-verify-phase10@sushi.local`).
     - تهيئة التبعيات (البراند، التصنيف، المنتج، المنصة، ونوع المصروف).
  2. **الخطوة 2: توليد سجل التدقيق الذري لعمليات الأعمال الحقيقية (Atomic Audit Generation on Real Workflows):**
     - إنشاء طلب عبر خدمة `createOrder` بواسطة الكاشير مع طلب خصم (`PENDING`) والتحقق من حفظ سجل `CREATE` للطلب ذرّيًا.
     - تدرج حالة الطلب (`NEW -> CONFIRMED -> PREPARING`) عبر `transitionOrderStatus` والتحقق من تسجيل سجلين ذرّيين من نوع `STATUS_CHANGE` بالحالات السابقة والجديدة بدقة.
     - اعتماد الخصم بواسطة المالك عبر `decideDiscount` والتحقق من توليد سجل ذرّي من نوع `DISCOUNT_APPROVE`.
     - تسجيل مصروف بواسطة الكاشير عبر `createExpense` والتحقق من سجل التدقيق `CREATE` لمصروفات التشغيل.
     - ترقية دور الكاشير إلى مدير بواسطة المالك عبر `updateUser` والتحقق من سجل `UPDATE` مع الفوارق الدلالية (`CASHIER -> MANAGER`).
  3. **الخطوة 3: التحقق من استعلامات وفلاتر الخدمة متعددة المعايير (Multi-Criteria Service Filtering):**
     - فحص الفلترة بنوع الإجراء (`action: "STATUS_CHANGE"`).
     - فحص الفلترة بنوع الكيان (`entityType: "Order"` مقابل `entityType: "User"`).
     - فحص الفلترة بمعرّف المستخدم (`userId: cashierUserId`).
     - فحص الفلترة بالنطاق الزمني (`startDate`/`endDate`).
     - فحص الترقيم (`page: 1, limit: 2` مع `totalPages`).
     - فحص دقة إحصائيات `getAuditStats` التجميعية (`totalLogs`, `todayCount`, `statusChangeCount`, `criticalCount`).
  4. **الخطوة 4: التحقق الصارم من التحكم في الوصول والصلاحيات (FR-AUD-03 RBAC):**
     - التحقق من قبول `requireRole("OWNER")` لجلسة المالك.
     - التحقق من رفض `requireRole("OWNER")` لجلسات المدراء والكاشيرات ورمي استثناء `AuthError("FORBIDDEN")`.
     - التحقق من رفض الراوت `GET /api/audit` لغير المالكين وإرجاع HTTP 403 مع رمز `"FORBIDDEN"`.
     - التحقق من استجابة `GET /api/audit` بنجاح HTTP 200 وحمولة البيانات للمالك.
  5. **الخطوة 5: التحقق من عدم القابلية للتعديل بتاتاً (FR-AUD-02 Absolute Immutability):**
     - التحقق من خلو طبقة الخدمة `src/services/audit.ts` تماماً من أي دوال حذف أو تعديل (صفر دوال `delete`/`update`/`clear`/`purge`).
     - التحقق من حظر كافة طرق التعديل في واجهة البرمجة (`POST`, `PUT`, `PATCH`, `DELETE`) وإرجاع كود الاستجابة الموحد `405 Method Not Allowed` مع `"METHOD_NOT_ALLOWED"`.
  6. **الخطوة 6: دقة محرك الفوارق الدلالية (Semantic Diff Engine Precision):**
     - فحص دقة `computeAuditDiff` عبر حقول الحالة والخصومات وتغييرات الأدوار مع المعجم العربي الدقيق (`حالة الطلب`، `مبلغ الخصم`، `الدور الصلاحي`).
     - فصل محرك الفوارق والأدوات الآمنة للعميل في `src/lib/auditDiff.ts` لتفادي حزم حزم قاعدة البيانات (`pg` و `fs`) داخل متصفح العميل أثناء بناء الإنتاج.
  - التنظيف التلقائي الشامل لكافة بيانات وسجلات الاختبار في كتلة `finally`.
- **بوابات الجودة الصارمة:**
  - اجتياز سكربت الفحص الآلي `scripts/verify-phase10.ts` بنسبة 100%.
  - اجتياز الفحص النمطي `npm run typecheck` (`tsc --noEmit`) بنجاح (0 أخطاء).
  - اجتياز سويت الاختبارات الكامل `npm run test:e2e` بنسبة 100% (211/211 اختبار بنجاح تام).
  - اجتياز بناء الإنتاج `npm run build` لكافة المسارات الـ 46 بنجاح.
**الملفات المتأثرة:** `scripts/verify-phase10.ts`, `src/lib/auditDiff.ts`, `src/services/audit.ts`, `src/lib/auth.ts`, `src/components/audit/audit-diff-dialog.tsx`, `src/components/audit/audit-table.tsx`, `src/components/audit/audit-client.tsx`, `docs/plans/2026-09-09-phase10-audit-plan.md`, `PROJECT_LOG.md`

---

## [2026-09-09] المرحلة 10 — واجهة سجل المراقبة ومفتش الفوارق البصري والتنقل الحصري (Task 10.3: Audit UI, Diff Modal & Navigation)
**النوع:** UI/UX Excellence & Frontend Architecture (TDD)
**اللي اتعمل:**
- بناء واجهة سجل التدقيق والمراقبة الشاملة للمالك حصراً وفق معايير `ui-ux-pro-max` وتصميم الـ Dark Kitchen عالي التباين:
  - مفتش الفوارق البصري (`AuditDiffDialog` في `src/components/audit/audit-diff-dialog.tsx`):
    - مقارنة تفاعلية حقل بحقل بين الحالة القديمة والجديدة مستندة إلى `computeAuditDiff`.
    - تمييز لوني دقيق: بطاقة القيمة السابقة (`-`) باللون الأحمر الخافت، وسهم الانتقال الحركي المتجاوب مع اتجاه القراءة RTL، وبطاقة القيمة الجديدة (`+`) باللون الأخضر الزمرّدي البارز.
    - تنسيق ذكي مخصص حسب نوع الحقل: العملات (`EGP`)، الحالات (`Status Badges`)، الصلاحيات (`Role Badges`)، والمنطق (`Active/Inactive`).
    - نافذة متقدمة قابلة للطي لفحص حمولة JSON الأصلية (Raw JSON Disclosure) مع أزرار نسخ فوري للحافظة.
  - شريط الفلترة متعدد المعايير (`AuditFilterBar` في `src/components/audit/audit-filter-bar.tsx`):
    - أزرار الفترات الزمنية السريعة (اليوم، أمس، آخر 7 أيام، هذا الشهر، كل الأوقات).
    - قوائم منسدلة لاختيار نوع العملية (`AuditAction`)، نوع الكيان (`Order`, `Expense`, `User`, إلخ)، ومستخدم النظام.
    - حقل بحث فوري مع تأخير ذكي (Debounced Search بـ 300ms) للبحث بمعرّف الكيان أو رقم الأوردر.
    - أزرار إعادة ضبط الفلاتر والتحديث اللحظي مع مؤشر تحميل دوّار.
  - جدول السجلات عالي الاستجابة (`AuditTable` في `src/components/audit/audit-table.tsx`):
    - أعمدة: الوقت والتاريخ (مع التوقيت اللحظي بدقة الثواني)، المستخدم (الأيقونة، الاسم، وصلاحية الدور)، العملية (أوسمة ملونة)، الكيان والمعرّف، ملخص التغيير الدلالي، وزر فحص الفارق ("فحص الفارق" مع أيقونة `Eye`).
    - شريط تذييل وترقيم كامل (Pagination): مؤشر النطاق المعروض، محدد حجم الصفحة (15، 25، 50)، وأزرار التنقل بين الصفحات السابقة والتالية.
  - المنسق التفاعلي للعميل (`AuditClient` في `src/components/audit/audit-client.tsx`):
    - 4 بطاقات مؤشرات تنفيذية عليا (KPIs): إجمالي العمليات (`Activity`)، نشاط اليوم (`Clock`)، تغييرات الحالات (`ArrowRightLeft`)، والعمليات الحساسة (`ShieldAlert`).
    - زر تصدير CSV فوري بترميز UTF-8 مع BOM (`\uFEFF`) لضمان التوافق التام مع اللغة العربية في Microsoft Excel.
  - حماية صفحة الخادم (`src/app/[locale]/(dashboard)/audit/page.tsx`):
    - حراسة المسار عبر `requirePageUser()` وإعادة توجيه أي مستخدم غير مالك (`user.role !== "OWNER"`) فوراً إلى الصفحة الرئيسية `/`.
    - جلب البيانات الأولية من الخادم (`listAuditLogs`, `getAuditStats`, وقائمة المستخدمين).
  - تحديث شريط التنقل الرئيسي (`src/components/layout/dashboard-header.tsx`):
    - إضافة تبويب "سجل المراقبة" (`/audit`) بأيقونة `ShieldCheck` حصراً لدور المالك (`roles: ["OWNER"]`) في شريط الحواسيب والقائمة الجانبية للأجهزة المحمولة.
  - اكتمال المعجم اللغوي الثنائي المتطابق في `src/messages/ar.json` و `src/messages/en.json` تحت نطاق `audit`.
- إضافة اختبار TDD التوافقي `C7.13` في `tests/e2e/tier3-cross-feature.test.ts`.
- **بوابات الجودة:**
  - اجتياز `npm run typecheck` بنجاح (0 أخطاء).
  - اجتياز `npm run test:e2e` بنجاح 100% (211/211 اختبار — Red -> Green).
**الملفات المتأثرة:** `src/components/audit/audit-diff-dialog.tsx`, `src/components/audit/audit-filter-bar.tsx`, `src/components/audit/audit-table.tsx`, `src/components/audit/audit-client.tsx`, `src/app/[locale]/(dashboard)/audit/page.tsx`, `src/components/layout/dashboard-header.tsx`, `src/messages/ar.json`, `src/messages/en.json`, `tests/e2e/tier3-cross-feature.test.ts`, `PROJECT_LOG.md`

---

## [2026-09-09] المرحلة 10 — مسار API سجل المراقبة المحمي للمالك وفرض عدم التعديل (Task 10.2: Protected Audit API Route)
**النوع:** Core Feature & Security Architecture (TDD)
**اللي اتعمل:**
- إنشاء وتأمين مسار API لسجل المراقبة والتدقيق `src/app/api/audit/route.ts` وفق متطلبات المرحلة العاشرة (Audit Log UI & Activity Monitoring — FR-AUD-02 & FR-AUD-03):
  - حراسة المسار بصلاحيات المالك حصراً (`FR-AUD-03`):
    - فحص الصلاحية في أول سطر عبر `requireRole("OWNER")`.
    - إرجاع خطأ `401 Unauthorized` للمستخدمين غير المسجلين، و `403 Forbidden` (`Forbidden: Owner role required`) لغير المالكين (المدراء والكاشيرات).
  - التحقق الصارم من معايير الاستعلام (Query Validation Schema):
    - تصدير مخطط الفحص `auditQuerySchema` باستخدام Zod للتحقق من:
      - رقم الصفحة والحد الأقصى (`page` الافتراضي 1، و `limit` الافتراضي 25 ومقيد بحد أقصى 100).
      - نوع الإجراء المقبول (`action` من `AuditAction`).
      - نوع الكيان (`entityType`) ومعرّف الكيان أو البحث النصي (`search`/`entityId`).
      - معرّف المستخدم (`userId` كـ UUID).
      - التواريخ بتنسيق ISO صالح (`startDate`, `endDate` بتنسيق `YYYY-MM-DD`).
    - إرجاع `400 Validation Error` مع تفاصيل الأخطاء عند تمرير معايير غير صالحة.
  - تكامل طبقة الخدمة وإرجاع البيانات:
    - تفويض الاستعلام إلى `listAuditLogs(query)` و `getAuditStats(...)` بالتوازي عبر `Promise.all`.
    - إرجاع استجابة قياسية منسقة تتضمن: السجلات مع بيانات المستخدم، الإجمالي، رقم الصفحة، الحد، إجمالي الصفحات، والإحصائيات التجميعية للمؤشرات الرئيسية (`stats`).
  - فرض عدم القابلية للتعديل المطلقة (`FR-AUD-02` — Immutability Enforcement):
    - حظر كافة طلبات التعديل أو الحذف أو الإضافة عبر تصدير معالجات `POST` و `PUT` و `PATCH` و `DELETE` وإرجاع `405 Method Not Allowed` مع رسالة صريحة بأن سجل التدقيق إلحاقي فقط وغير قابل للتعديل برمجياً.
- إضافة اختبار TDD المعياري `F16.6` في `tests/e2e/tier1-feature-coverage.test.ts` للتحقق من صحة المخطط، والقيم الافتراضية، وقيد الحد الأقصى (clamp max 100)، ورفض الإجراءات غير المعرفة.
- **بوابات الجودة:**
  - اجتياز `npm run typecheck` بنجاح (0 أخطاء).
  - اجتياز `npm run test:e2e` بنجاح 100% (210/210 اختبار — Red -> Green).
**الملفات المتأثرة:** `src/app/api/audit/route.ts`, `tests/e2e/tier1-feature-coverage.test.ts`, `PROJECT_LOG.md`

---

## [2026-09-09] المرحلة 10 — طبقة خدمة سجل المراقبة ومحرك فحص الفوارق (Task 10.1: Audit Service Layer & Semantic Diff Engine)
**النوع:** Core Feature & Security Architecture (TDD)
**اللي اتعمل:**
- إنشاء طبقة خدمة سجل المراقبة والتدقيق `src/services/audit.ts` لدعم المرحلة العاشرة (Audit Log UI & Activity Monitoring — FR-AUD-01..05):
  - بناء محرك حساب الفوارق الدلالي (`computeAuditDiff`):
    - مقارنة كائني JSON القديم والجديد (`oldValue` و `newValue`) وتحليل التغييرات بدقة وتصنيفها.
    - دعم قاموس حقول النطاق العربي والإنجليزي (`AUDIT_FIELD_DICTIONARY`) لترجمة الحقول (`status`, `role`, `discountAmount`, `cancelReason`, `notes`, `subtotal`, `total`, `isActive`, إلخ) مع تحديد نوع العرض (`status`, `currency`, `boolean`, `role`, `text`, `json`).
    - معالجة الحقول المضافة (`oldValue: null`) والحقول المحذوفة ومطابقة الكائنات المتطابقة بإرجاع مصفوفة فارغة.
  - حساب الإحصائيات التجميعية الحية والمحاكاة (`getAuditStats` و `calculateMockAuditStats`):
    - إحصائيات المؤشرات التنفيذية: إجمالي السجلات (`totalLogs`)، سجلات اليوم (`todayCount`)، تغييرات الحالة (`statusChangeCount`)، والعمليات الحرجة (`criticalCount`: الإلغاء، واعتمادات ورفض الخصومات).
  - بناء منشئ شروط البحث والاستعلام (`buildAuditWhereClause`):
    - دعم الفلترة متعددة المعايير: المستخدم (`userId`)، نوع الإجراء (`action`)، نوع الكيان (`entityType`)، معرّف الكيان أو البحث النصي (`search`/`entityId`)، والمدى الزمني (`startDate`, `endDate`).
  - محرك جلب السجلات والترقيم (`listAuditLogs` و `getAuditLogById`):
    - دعم الـ Pagination (`page`, `limit`)، والترتيب التنازلي حسب الوقت (`timestamp: desc`)، وتضمين بيانات المستخدم صاحب الإجراء (`id`, `name`, `email`, `role`).
  - إثبات خاصية عدم القابلية للتعديل (Immutability — FR-AUD-02): سجل التدقيق إلحاقي فقط (Append-Only) بدون تصدير أي دوال تعديل أو حذف (`deleteAuditLog`, `updateAuditLog`, `clearAuditLogs`).
- إضافة حزمة اختبارات E2E للخاصية 16 (`F16.1` حتى `F16.5`) في `tests/e2e/tier1-feature-coverage.test.ts`.
- **بوابات الجودة:**
  - اجتياز `npm run typecheck` (0 أخطاء).
  - اجتياز `npm run test:e2e` بنجاح 100% (209/209 اختبار — Red -> Green).
**الملفات المتأثرة:** `src/services/audit.ts`, `tests/e2e/tier1-feature-coverage.test.ts`, `PROJECT_LOG.md`

---

## [2026-09-09] توسيع وضبط نافذة معاينة طباعة الـ PDF وأدوات التكبير والعرض (Enlarge & Polish PDF Preview Modal with Zoom & Viewport Controls)
**النوع:** UI/UX Excellence & Interactive Preview Tooling (TDD)
**اللي اتعمل:**
- حل مشكلة ضيق وتقييد نافذة المعاينة السابقة:
  - معالجة التقييد الافتراضي `sm:max-w-sm` الموروث من `DialogContent` عبر تطبيق استجابة عريضة فاخرة:
    `w-[96vw] sm:max-w-[95vw] md:max-w-[94vw] lg:max-w-6xl xl:max-w-7xl 2xl:max-w-[1480px] h-[94vh] max-h-[94vh]`
    مما يتيح مساحة قراءة رحبة وتنفيذية على كافة شاشات الحواسيب والأجهزة اللوحية دون أي انضغاط.
  - إضافة زر ملء الشاشة الفوري (Maximize/Restore Toggle) بنقرة زر واحدة للتمدد الكامل `100vw × 100vh`.
- بناء شريط أدوات تحكم تفاعلي ذكي في رأس نافذة المعاينة:
  - محوّل نمط عرض الصفحة: التبديل بين "حجم A4 قياسي" (`max-w-[880px]`) و"عرض عريض للقراءة" (`max-w-[1140px]`).
  - أدوات التكبير والتصغير المباشرة (Live Zoom Controls): تكبير وتصغير سلس بنطاق من 60% إلى 150% مع زر إعادة الضبط السريع `[ 100% ]` الذي يعتمد على خاصية الـ CSS `zoom` النظيفة لمنع تشويه النصوص أو قص الأطراف.
  - دعم اختصار لوحة المفاتيح السريع: الضغط على `Ctrl + P` (أو `Cmd + P`) أثناء فتح المعاينة يشغّل الطباعة فوراً.
- تحسين المظهر البصري لورقة التقرير: ظل ناعم عميق (`shadow-[0_20px_60px_-15px_rgba(0,0,0,0.18)]`) مع إطار خفيف يعكس تجربة مستند تنفيذي رسمي حقيقي.
- إضافة مفاتيح الترجمة المعيارية في `src/messages/ar.json` و `src/messages/en.json` (`zoomIn`, `zoomOut`, `zoomReset`, `standardWidth`, `fitWidth`, `maximize`, `restore`, `paperBadge`, `shortcutHint`).
- إضافة اختبار TDD المعياري `C7.12` في `tests/e2e/tier3-cross-feature.test.ts`.
- **بوابات الجودة:** اجتياز `npm run typecheck` (0 أخطاء)، واجتياز `npm run test:e2e` بنجاح 100% (204/204 اختبار).
**الملفات المتأثرة:** `src/components/reports/reports-print-modal.tsx`, `src/messages/ar.json`, `src/messages/en.json`, `tests/e2e/tier3-cross-feature.test.ts`, `PROJECT_LOG.md`

---

## [2026-09-09] إعادة تصميم رسم وترتيب أفضل الأصناف مبيعاً (Top Products Leaderboard & Chart Redesign)
**النوع:** UI/UX Excellence & Data Visualization Redesign (TDD)
**اللي اتعمل:**
- حل جذري لمشكلة تداخل النصوص العربية مع أعمدة الرسم البياني (SVG RTL Overlap bug في مكتبة Recharts عند استخدام `layout="vertical"` داخل بيئة RTL):
  - استبدال العرض القديم بـ **شريط الأداء التنفيذي (Executive Leaderboard)** كنمط افتراضي مطابق لأرقى لوحات بيانات الـ SaaS (Shopify/Stripe):
    - صفوف بيانية عصرية مزودة بأوسمة المراكز الذهبية والفضية والبرونزية (`#1`, `#2`, `#3`) مع حلقات تمييز ناعمة.
    - عرض الاسم العربي الكامل للصنف بوضوح تام دون أي اقتطاع قسري مع tooltip أصلي عند تمرير الماوس.
    - إحصائيات دقيقة ومحاذاة في أقصى اليسار: عدد الطلبات، وصافي الإيراد بالجنيه المصري (`formatCurrency`)، وشارة كبسولة مدمجة للكمية المباعة (`15 قطعة`).
    - مسارات تقدم انسيابية (Progress Tracks) بتدرج لوني جذاب `from-violet-600 via-purple-500 to-indigo-500` تتناسب بدقة مع حصة المنتج من المبيعات.
    - تفاعل سلس عند التمرير (`hover:bg-muted/40`) دون حجب المحتوى أو تشويه المظهر.
  - توفير محوّل أوضاع العرض (View Mode Switcher) في ترويسة البطاقة:
    - خيار 1: "شريط الأداء" (Leaderboard — الافتراضي).
    - خيار 2: "رسم بياني" (Upward Column Chart) بنمط أعمدة رأسية صاعدة (`layout="horizontal"`) تلغي نهائياً مشكلة تداخل النصوص في SVG تحت اتجاه RTL.
  - إصلاح صندوق التلميحات (Tooltip): تصميم بنية Flex متوافقة مع `dir="rtl"` تمنع قلب اتجاه النقطتين الرأسيتين (`:`) وتضمن قراءة احترافية للأرقام والمسميات.
- إضافة مفاتيح الترجمة المعيارية في `src/messages/ar.json` و `src/messages/en.json` (`leaderboard`, `barChart`, `item`, `soldCount`).
- إضافة اختبار TDD المعياري `C7.11` في `tests/e2e/tier3-cross-feature.test.ts`.
- **بوابات الجودة:** اجتياز `npm run typecheck` (0 أخطاء)، واجتياز `npm run test:e2e` بنجاح 100% (203/203 اختبار).
**الملفات المتأثرة:** `src/components/reports/charts/top-products-chart.tsx`, `src/messages/ar.json`, `src/messages/en.json`, `tests/e2e/tier3-cross-feature.test.ts`, `PROJECT_LOG.md`

---

## [2026-09-08] محرك الطباعة والـ PDF المعزول المثالي (Task 3: Perfect Isolated Iframe Print Engine for PDF Export)
**النوع:** Core Feature & Printable Document Architecture (TDD)
**اللي اتعمل:**
- إنشاء محرك الطباعة المستقل `src/lib/printReport.ts`:
  - دالة `generatePrintableReportHtml`: توليد مستند HTML تنفيذي متكامل بحجم A4 قياسي (`@page { size: A4 portrait; margin: 12mm 15mm; }`) يدعم خط Cairo العربي، وترويسة رسمية معتمدة لـ Sushi Flower، وشبكة بيانات الفلاتر، و 4 بطاقات إحصائية للمؤشرات الرئيسية، وجدول تفصيلي مع قواعد طباعة صارمة (`tr { page-break-inside: avoid; }`) تمنع قص الجداول عبر الصفحات المتعددة، ومساحة توقيعات للإدارة واعتماد مالي، وإشعار سرية في التذييل.
  - دالة `generateReportTableHtml`: بناء الجداول المتخصصة لكل تبويب (المبيعات، المنتجات، طرق الدفع، مصادر الطلبات، الموظفون، ساعات الذروة، النظرة العامة) دون أي منطق أعمال في واجهة المستخدم (Directives §2).
  - دالة `printHtmlViaIframe`: تشغيل الطباعة أو التصدير لملف PDF عبر إنشاء عنصر Iframe خفي ومؤقت، وكتابة المستند المعزول داخله واستدعاء `iframe.contentWindow.print()`، ثم تنظيف الـ iframe تلقائياً بعد اكتمال الطباعة. هذا يعزل التقرير تماماً عن قيود نافذة الـ Dialog وعن `overflow: hidden` و `position: fixed` التي كانت تتسبب في قص وتلف المستند.
- تحديث `src/components/reports/reports-print-modal.tsx`:
  - ربط زر الطباعة بدالة `handlePrint` التي تستدعي `printHtmlViaIframe` مع توليد المستند بالكامل.
  - إزالة قواعد `@media print` المشوهة السابقة والاحتفاظ بالمعاينة البصرية داخل المودال مطابقة تماماً لمخرجات الـ PDF.
- إضافة اختبار TDD `C7.10` في `tests/e2e/tier3-cross-feature.test.ts`.
- **بوابات الجودة:** اجتياز `npm run typecheck` (0 أخطاء)، واجتياز `npm run test:e2e` بنجاح 100% (202/202 اختبار).
**الملفات المتأثرة:** `src/lib/printReport.ts`, `src/components/reports/reports-print-modal.tsx`, `tests/e2e/tier3-cross-feature.test.ts`, `PROJECT_LOG.md`

---

## [2026-09-08] إصلاح اقتطاع أسماء المنتجات وتوسيع المحور Y في الرسم البياني لأعلى الأصناف (Task 2: Fix Top Products Chart Labels Truncation & Expand Y-Axis Width)
**النوع:** UI/UX Polish & Data Visualization
**اللي اتعمل:**
- تعديل مكوّن `src/components/reports/charts/top-products-chart.tsx`:
  - إزالة الاقتطاع القسري القديم (12 حرفاً) واستبداله بعرض الاسم كاملاً حتى 28 حرفاً مع نقط الحذف اللطيفة للأطول، مما يسمح بظهور أسماء الرولات المركبة ("سالمون كافيار كريمي", "فيلادلفيا رول كلاسيك", "كريسبي كاليفورنيا").
  - توسيع عرض المحور الرأسي `YAxis` من 90px إلى 165px مع تطبيق محاذاة النص العربية الصحيحة `textAnchor="end"` و `className="text-xs fill-foreground font-medium"`.
  - تحديث هوامش الرسم البياني `margin={{ top: 10, right: 35, left: 10, bottom: 5 }}` لمنع أي تداخل مع الأرقام الجانبية.
  - إضافة `LabelList` من `recharts` فوق أعمدة المبيعات مباشرة بموقع `position="right"` لإظهار عدد القطع المباعة بدقة بجوار كل شريط.
- **بوابات الجودة:** اجتياز `npm run typecheck` (0 أخطاء)، واجتياز `npm run test:e2e` بنجاح 100% (201/201 اختبار).
**الملفات المتأثرة:** `src/components/reports/charts/top-products-chart.tsx`, `PROJECT_LOG.md`

---

## [2026-09-08] تنظيف منصات وبراندات التيست وحصر التقارير على المنصات والبراندات الـ 6 القياسية (Task 1: Eliminate Test Platforms & Enforce Canonical Matrix)
**النوع:** Data Integrity & Reports Architecture (TDD)
**اللي اتعمل:**
- تحديث `src/lib/reports.ts`:
  - تصدير قوائم المنصات والبراندات الرسمية المعتمدة: `STANDARD_PLATFORM_NAMES` (Talabat, InstaShop, Harry App, Elmenus, Facebook, Phone) و `STANDARD_BRAND_NAMES` (Flower, Mastery, Niwa, Tobiko).
  - إضافة دوال توحيد التسميات `normalizePlatformName` و `normalizeBrandName` (توحيد `elmenus` إلى `Elmenus` القياسية).
  - تحديث دالة `groupSalesByPlatformBrand(orders, standardOnly = true)` لدعم الفلترة الحصرية وعزل أي منصات أو براندات تجريبية/اختبارية تلقائياً عن التقارير الإدارية والمالية.
- تحديث `src/services/reports.ts` لضمان إرسال `standardOnly: true` في مصفوفة مبيعات المنصات والبراندات.
- إنشاء وتشغيل سكربت التطهير لقاعدة البيانات `scripts/cleanup-test-platforms.ts`:
  - ترحيل 6 طلبات من `Verification Talabat` إلى منصة `Talabat` الرسمية وحذف منصة التيست.
  - ترحيل طلبات `Phase 5 Direct` و `Phase 7 Direct Platform` إلى منصة `Phone` الرسمية وحذف منصات التيست.
  - ترحيل 18 طلباً من منصة `elmenus` الصغيرة إلى `Elmenus` الرسمية وحذف المنصة المكررة.
  - ترحيل طلبات وأصناف براندات التيست (`Verification Brand Sushi`, `Phase 5 Brand Sushi`, `Phase 7 Verification Brand`, `Flower Sushi`, `وايت`) إلى براند `Flower` الرسمي وحذفها بالكامل.
- إضافة اختبار TDD `C7.9` في `tests/e2e/tier3-cross-feature.test.ts`.
- **بوابات الجودة:** اجتياز `npm run typecheck` (0 أخطاء)، واجتياز `npm run test:e2e` بنجاح 100% (201/201 اختبار).
**الملفات المتأثرة:** `src/lib/reports.ts`, `src/services/reports.ts`, `scripts/cleanup-test-platforms.ts`, `tests/e2e/tier3-cross-feature.test.ts`, `PROJECT_LOG.md`

---

## [2026-09-08] مستند ومعاينة التقرير الرسمي المطبوع للـ PDF (Task 4: Executive PDF Printable Report Modal)
**النوع:** Core Feature & Printable Document Architecture (TDD)
**اللي اتعمل:**
- إنشاء مكوّن المعاينة والطباعة المتقدم `src/components/reports/reports-print-modal.tsx`:
  - فتح نافذة معاينة رسمية فاخرة (Print Preview Modal) عند الضغط على زر "طباعة / PDF" في شريط الفلاتر.
  - عرض مستند تنفيذي متكامل بحجم صفحة A4 مخصص للإدارة وأصحاب المطعم:
    - ترويسة رسمية للمطعم `Sushi Flower — Dark Kitchen Management` مع شارة تقرير إداري معتمد ووقت وتاريخ الإصدار الدقيق.
    - شبكة بيانات الفلاتر (النطاق الزمني، البراند، المنصة، وجهة الإصدار والاعتماد).
    - 4 بطاقات إحصائية رئيسية (صافي الإيرادات، عدد الطلبات، المصروفات، وصافي الأرباح).
    - جدول بيانات متكامل ومتخصص بحسب التبويب النشط (المبيعات، المنتجات، طرق الدفع، ساعات الذروة، الكاشيرية، أو النظرة العامة) مع صف الإجمالي العام.
    - مساحة توقيعات رسمية معتمدة لإدارة التشغيل والإدارة المالية وختم المطعم.
    - حقن قواعد الطباعة `@media print` لعزل المستند الرسمي بدقة متناهية وإخفاء أزرار الواجهة والـ backdrop والـ sidebar لطباعة نقية 100% أو الحفظ كملف PDF عالي الجودة.
- ربط المكوّن في `src/components/reports/reports-client.tsx` وإضافة مفاتيح الترجمة في `src/messages/ar.json` و`src/messages/en.json`.
- إضافة اختبار TDD `C7.8` في `tests/e2e/tier3-cross-feature.test.ts` والتحقق من صحة مفاتيح الترجمة.
- **بوابات الجودة:** اجتياز `npm run typecheck` (0 أخطاء)، واجتياز `npm run test:e2e` بنجاح 100% (200/200 اختبار).
**الملفات المتأثرة:** `src/components/reports/reports-print-modal.tsx`, `src/components/reports/reports-client.tsx`, `src/messages/ar.json`, `src/messages/en.json`, `tests/e2e/tier3-cross-feature.test.ts`, `PROJECT_LOG.md`

---

## [2026-09-08] محرك تصدير Excel الاحترافي المنسق (Task 3: Professional Formatted Excel Export Engine)
**النوع:** Core Feature & Export Architecture (TDD)
**اللي اتعمل:**
- إنشاء محرك التصدير الاحترافي `src/lib/exportExcel.ts`:
  - استبدال التصدير البدائي النصي (Raw CSV) بتوليد مستند Excel رسمي غني (`.xls` بتنسيق XML/HTML Spreadsheet المتوافق مع Microsoft Excel و Google Sheets).
  - دعم التوجيه العربي `dir="rtl"` وتصدير UTF-8 BOM لحماية النصوص العربية من أي تشوه.
  - ترويسة رسمية للمطعم بشعار واسم البراند `Sushi Flower — Dark Kitchen Order Control System` وعنوان التقرير وزمن الاستخراج الدقيق.
  - شريط ميتا للفلاتر المطبقة (الفترة الزمنية المحددة، البراند، والمنصة).
  - بطاقات ملخص إحصائي (KPI Summary Cards) بأهم الأرقام في أعلى ورقة العمل.
  - جدول بيانات رئيسي بتصميم فاخر: رؤوس أعمدة كحلية أنيقة (`#0f172a`) بخط أبيض عريض، حدود خلايا واضحة، صفوف متبادلة الألوان (Zebra striping)، ومحاذاة مناسبة للمبالغ والأرقام والنصوص.
  - صف إجمالي سفلي بخط عريض وإطار مزدوج مميز (`border-bottom: 3px double #0f172a`).
- ربط المحرك في `src/components/reports/reports-client.tsx` لدعم كافة التبويبات (المبيعات اليومية، المنتجات، المنصات والبراندات، طرق الدفع، ساعات الذروة، الموظفون، والنظرة العامة).
- إضافة اختبار TDD `C7.7` في `tests/e2e/tier3-cross-feature.test.ts` والتحقق من صحة المستند المُولّد.
- **بوابات الجودة:** اجتياز `npm run typecheck` (0 أخطاء)، واجتياز `npm run test:e2e` بنجاح 100% (199/199 اختبار).
**الملفات المتأثرة:** `src/lib/exportExcel.ts`, `src/components/reports/reports-client.tsx`, `tests/e2e/tier3-cross-feature.test.ts`, `PROJECT_LOG.md`

---

## [2026-09-08] ضخ بيانات اختبارية واقعية لمطعم سوشي حقيقي (Task 2: Realistic Dark Kitchen Dataset Seeding)
**النوع:** Developer Tooling & Realistic Dataset
**اللي اتعمل:**
- إنشاء وتشغيل سكربت `scripts/seed-realistic-reports-data.ts`:
  - إضافة وتأكيد البراندات الأربعة: Flower, Mastery, Niwa, Tobiko.
  - إضافة وتأكيد المنصات الستة: Talabat, elmenus, InstaShop, Harry App, Facebook, Phone.
  - إضافة أصناف سوشي حقيقية كاملة بأسعارها وفئاتها (كاليفورنيا، فيلادلفيا، كريسبي سالمون، دراجون رول، كومبو 30 و50 قطعة، ساشيمي، سلطات، ومقبلات).
  - إضافة عملاء مصريين بأسماء وأرقام هواتف حقيقية، وكاشيرية حقيقيين بشفتات صباحية ومسائية وويك إند، ومناديب أسطول ومناطق توصيل.
  - ضخ 135+ طلباً واقعياً موزعاً على الـ 30 يوماً الماضية، مع توزيع ساعي يعكس ذروة الغداء والعشاء، وحالات تسليم وإلغاء واقعية وخصومات معتمدة ومرفوضة.
  - إضافة 20+ بند مصروفات واقعية لتوريدات الأسماك والسالمون والخامات وفواتير التشغيل.
- **بوابات الجودة:** اجتياز `npm run typecheck` (0 أخطاء)، واجتياز `npm run test:e2e` بنجاح 100% (198/198 اختبار).
**الملفات المتأثرة:** `scripts/seed-realistic-reports-data.ts`, `PROJECT_LOG.md`

---

## [2026-09-08] تمييز الفترة الزمنية المختارة في شريط فلاتر التقارير (Reports Quick Range Highlighting)
**النوع:** Frontend UX & UI Polish (TDD)
**اللي اتعمل:**
- إضافة دالة `isQuickRangeActive` في `src/components/reports/reports-filter-bar.tsx` لمطابقة التواريخ المحددة مع الفترات السريعة (اليوم، أمس، آخر 7 أيام، هذا الشهر، الشهر السابق).
- تطبيق تمييز بصري فوري للزر المختار (`bg-primary text-primary-foreground font-bold shadow-xs ring-1 ring-primary/40`) ليوضح للمستخدم بلمحة واحدة الفترة الزمنية النشطة حالياً.
- إضافة اختبار TDD `C7.6` في `tests/e2e/tier3-cross-feature.test.ts` والتحقق من دقته (198/198 اختبار).
- **بوابات الجودة:** اجتياز `npm run typecheck` (0 أخطاء)، واجتياز `npm run test:e2e` بنجاح 100% (198/198 اختبار).
**الملفات المتأثرة:** `src/components/reports/reports-filter-bar.tsx`, `tests/e2e/tier3-cross-feature.test.ts`, `PROJECT_LOG.md`

---

## [2026-09-08] تحديث مفاتيح الترجمة العربية والإنجليزية واختبارات التحقق (Task 8: Reports Translations & i18n E2E Tests)
**النوع:** Localization & i18n (TDD)
**اللي اتعمل:**
- تحديث شامل لمساحة أسماء التقارير في `src/messages/ar.json` و`src/messages/en.json`:
  - إضافة أسماء ومسميات التبويبات السبعة: `overview`, `sales`, `products`, `peakHours`, `orderSources`, `payment`, `employees`.
  - إضافة مفاتيح أزرار التصدير لـ Excel والطباعة لـ PDF ورسائل النجاح والخطأ.
  - إضافة نصوص ومسميات جداول وتحليلات المبيعات، المنتجات، ساعات الذروة، مصادر الطلبات، والمدفوعات.
  - إضافة نصوص ومسميات تقارير أداء الكاشيرية وسجل الخصومات (العادية والمعتمدة والمرفوضة).
- تحديث اختبارات `C2.[i18n Keys]` في `tests/e2e/tier3-cross-feature.test.ts` لتغطية جميع المفاتيح الجديدة وضمان عدم حدوث أي استثناءات `MISSING_MESSAGE`.
- **بوابات الجودة:** اجتياز `npm run typecheck` (0 أخطاء)، واجتياز `npm run test:e2e` بنجاح 100% (197/197 اختبار).
**الملفات المتأثرة:** `src/messages/ar.json`, `src/messages/en.json`, `tests/e2e/tier3-cross-feature.test.ts`, `PROJECT_LOG.md`

---

## [2026-09-08] إعادة هيكلة الحاوية الرئيسية لصفحة التقارير وميزة التصدير (Task 7: ReportsClient Rewrite & Export Engine)
**النوع:** Frontend Architecture & UI/UX Redesign
**اللي اتعمل:**
- إعادة كتابة `src/components/reports/reports-client.tsx` بالكامل:
  - تحويل الشاشة إلى مركز تحليلات منظم بـ 7 تبويبات متخصصة تفصل البيانات وتمنع التشتت والازدحام البصري.
  - دعم التحميل الكسول (Lazy Loading) لبيانات ساعات الذروة (`/api/reports/peak-hours`) والموظفين (`/api/reports/employees`) عند التبديل فقط لحفظ الذاكرة والسرعة.
  - دعم تصدير ملفات Microsoft Excel بتنسيق UTF-8 BOM لحماية الحروف العربية من التشوه، مع تصدير ديناميكي حسب محتوى التبويب النشط.
  - دعم الطباعة والتصدير كـ PDF عبر `window.print()` مع تنسيقات `@media print` واستثناء الأزرار وشريط الفلاتر.
- **بوابات الجودة:** اجتياز `npm run typecheck` (0 أخطاء)، واجتياز `npm run test:e2e` بنجاح 100% (197/197 اختبار).
**الملفات المتأثرة:** `src/components/reports/reports-client.tsx`, `PROJECT_LOG.md`

---

## [2026-09-08] مكونات التبويبات السبعة المتخصصة للتقارير (Task 6: Specialized Report Tab Components)
**النوع:** Frontend Architecture & UI Components
**اللي اتعمل:**
- تحديث `ReportsKpiGrid` لدعم شارات مقارنة الفترات (% deltas) مع مؤشرات صعود/هبوط ملونة.
- إنشاء 7 تبويبات مستقلة في `src/components/reports/tabs/`:
  - `overview-tab.tsx`: بطاقات المؤشرات المالية ومخططي الإيراد والمنصات.
  - `sales-tab.tsx`: بطاقات ملخص المبيعات الخام والخصومات، ومسار الإيراد، وجدول التحليل اليومي الشامل.
  - `products-tab.tsx`: مخطط أعلى 10 أصناف مبيعاً ومقارنة البراندات، وجدول تفصيلي بالحصص المئوية.
  - `peak-hours-tab.tsx`: دمج مصفوفة ومخطط ساعات الذروة والـ Heatmap.
  - `order-sources-tab.tsx`: الحصص السوقية للتطبيقات ومصفوفة المنصات × البراندات.
  - `payment-tab.tsx`: مخطط طرق الدفع الدائري مع جدول الإيراد والنقدية.
  - `employees-tab.tsx`: أداء فريق الكاشيرية وسجل الخصومات (Approved / Rejected) مع إمكانية التبديل السريع.
- **بوابات الجودة:** اجتياز `npm run typecheck` (0 أخطاء)، واجتياز `npm run test:e2e` بنجاح 100% (197/197 اختبار).
**الملفات المتأثرة:** `src/components/reports/reports-kpi-grid.tsx`, `src/components/reports/tabs/*`, `PROJECT_LOG.md`

---

## [2026-09-08] مخطط تحليل وتوزيع طرق الدفع (Task 5: Payment Breakdown Donut Chart)
**النوع:** Frontend Feature & Data Visualization
**اللي اتعمل:**
- إنشاء مكوّن `src/components/reports/charts/payment-breakdown-chart.tsx`:
  - مخطط دائري مجوف (Donut Chart) مبني بـ Recharts يوضح حصص الدفع: كاش (زمردي)، فيزا (أزرق)، وأونلاين (بنفسجي).
  - قائمة إحصائية مفصلة بالنسب المئوية وقيم المبالغ مع تلميحات بالعملة المترجمة `ج.م` / `EGP`.
- **بوابات الجودة:** اجتياز `npm run typecheck` (0 أخطاء)، واجتياز `npm run test:e2e` بنجاح 100% (197/197 اختبار).
**الملفات المتأثرة:** `src/components/reports/charts/payment-breakdown-chart.tsx`, `PROJECT_LOG.md`

---

## [2026-09-08] مخطط ساعات الذروة والـ Heatmap (Task 4: Peak Hours Heatmap Chart)
**النوع:** Frontend Feature & Data Visualization
**اللي اتعمل:**
- إنشاء مكوّن `src/components/reports/charts/peak-hours-heatmap.tsx`:
  - مصفوفة تفاعلية متجاوبة 7 أيام × 24 ساعة تعرض أعداد الطلبات بتدرجات لونية معبرة عن الكثافة (Heatmap intensity).
  - تحديد دقيق لساعة الذروة (Peak Hour) وأيام الضغط في الـ dark kitchen لمساعدة الإدارة في توزيع الشفتات والعمالة.
  - مخطط أعمدة إحصائي للساعات مع تلميحات (Tooltips) لقيمة الإيراد وأعداد الطلبات لكل ساعة.
- **بوابات الجودة:** اجتياز `npm run typecheck` (0 أخطاء)، واجتياز `npm run test:e2e` بنجاح 100% (197/197 اختبار).
**الملفات المتأثرة:** `src/components/reports/charts/peak-hours-heatmap.tsx`, `PROJECT_LOG.md`

---

## [2026-09-08] شريط فلاتر التقارير الموحد وتصدير البيانات (Task 3: Shared Reports Filter Bar & Export)
**النوع:** Frontend Feature & UI Components
**اللي اتعمل:**
- إنشاء مكوّن `src/components/reports/reports-filter-bar.tsx` المشترك:
  - تصفية التاريخ (من/إلى) مع أزرار الفترات السريعة (اليوم، أمس، آخر 7 أيام، هذا الشهر، الشهر السابق).
  - تصفية حسب البراند والمنصة.
  - دعم تصدير ملفات Excel/CSV والطباعة إلى PDF عبر زرين مخصصين بدعم الوضع الطباعي `print:hidden`.
- **بوابات الجودة:** اجتياز `npm run typecheck` (0 أخطاء)، واجتياز `npm run test:e2e` بنجاح 100% (197/197 اختبار).
**الملفات المتأثرة:** `src/components/reports/reports-filter-bar.tsx`, `PROJECT_LOG.md`

---

## [2026-09-08] خدمات ونقاط نهاية تقارير ساعات الذروة والموظفين ومقارنة الفترات (Task 2: Reports Services & API Routes)
**النوع:** Backend Feature & API Design
**اللي اتعمل:**
- تحديث `src/services/reports.ts`:
  - إضافة حساب مقارنة الفترة السابقة تلقائياً بالتوازي عبر `Promise.all` وحساب `% deltas` لبطاقات الـ KPI دون أي overhead إضافي.
  - إضافة خدمة `getPeakHoursData` لتجميع طلبات ساعات الذروة ومصفوفة الـ Heatmap.
  - إضافة خدمة `getEmployeesData` لتجميع أداء الموظفين وسجل الخصومات.
- إنشاء نقاط نهاية API آمنة تحت `requireApiRole("OWNER", "MANAGER")`:
  - `GET /api/reports/peak-hours`: لاسترجاع بيانات ساعات الذروة والـ heatmap.
  - `GET /api/reports/employees`: لاسترجاع بيانات أداء الكاشيرية وسجل الخصومات.
- **بوابات الجودة:** اجتياز `npm run typecheck` (0 أخطاء)، واجتياز `npm run test:e2e` بنجاح 100% (197/197 اختبار).
**الملفات المتأثرة:** `src/services/reports.ts`, `src/app/api/reports/peak-hours/route.ts`, `src/app/api/reports/employees/route.ts`, `PROJECT_LOG.md`

---

## [2026-09-08] محرك تحليلات التقارير — ساعات الذروة، الموظفون، ومقارنة الفترات (Task 1: Reports Engine Extensions)
**النوع:** Feature & Domain Modeling (TDD)
**اللي اتعمل:**
- إضافة دوال حسابية نقية (Pure Functions) في `src/lib/reports.ts`:
  - `buildHourlyBreakdown`: توزيع الطلبات والإيراد على 24 ساعة (مع استبعاد الملغى).
  - `buildDayHourHeatmap`: مصفوفة 7×24 (168 خلية) لتغذية Heatmap ساعات الذروة.
  - `calculateEmployeeReport`: إحصائيات كل كاشير (الطلبات، الإلغاء، الإيرادات، AOV، الخصومات المعتمدة وقيمتها).
  - `extractDiscountRows`: استخراج سجل الخصومات (APPROVED / REJECTED) مرتباً بالتاريخ.
  - `calculateSalesComparison`: حساب نسب التغير بين فترتين لبطاقات الـ KPI (% deltas).
- اتباع دورة TDD كاملة: إضافة اختبارات C7 في `tests/e2e/tier3-cross-feature.test.ts` واجتيازها بنجاح (197/197 اختبار).
- **بوابات الجودة:** `npm run typecheck` (0 أخطاء)، `npm run test:e2e` (197/197 ناجح).
**الملفات المتأثرة:** `src/lib/reports.ts`, `tests/e2e/tier3-cross-feature.test.ts`, `PROJECT_LOG.md`

---

## [2026-08-31] إصلاح مفاتيح ترجمة إغلاق الشيفت (Fix missing closing.cashier & closing.notesPlaceholder i18n keys)
**النوع:** Bug Fix (TDD)
**اللي اتعمل:**
- حل خطأ `MISSING_MESSAGE: Could not resolve closing.cashier in messages for locale ar` في مكوّن `reopen-shift-dialog.tsx`.
- حل خطأ `MISSING_MESSAGE: Could not resolve closing.notesPlaceholder in messages for locale ar` في مكوّن `edit-closing-notes-dialog.tsx`.
- إضافة المفاتيح `"cashier"` و`"notesPlaceholder"` في `src/messages/ar.json` و`src/messages/en.json` تحت مساحة الأسماء `"closing"`.
- اتباع دورة TDD كاملة: تحديث اختبار فحص مفاتيح الترجمة في `tests/e2e/tier3-cross-feature.test.ts` (Red ➔ Green).
- **بوابات الجودة:** اجتياز `npm run typecheck` (0 أخطاء)، واجتياز `npm run test:e2e` بنجاح 100% (192/192 اختبار).
**الملفات المتأثرة:** `src/messages/ar.json`, `src/messages/en.json`, `tests/e2e/tier3-cross-feature.test.ts`, `PROJECT_LOG.md`

---

## [2026-08-31] إصلاح مفتاح ترجمة هاتف العميل في معاينة الإيصال (Fix missing orders.phone i18n key)
**النوع:** Bug Fix (TDD)
**اللي اتعمل:**
- حل خطأ `MISSING_MESSAGE: Could not resolve orders.phone in messages for locale ar` في مكوّن `receipt-ticket-preview.tsx`.
- إضافة مفتاح `"phone": "رقم الهاتف"` في `src/messages/ar.json` و`"phone": "Phone"` في `src/messages/en.json` تحت مساحة الأسماء `"orders"`.
- اتباع دورة TDD كاملة: كتابة اختبار فحص مفاتيح الترجمة في `tests/e2e/tier3-cross-feature.test.ts` (Red ➔ Green).
- **بوابات الجودة:** اجتياز `npm run typecheck` (0 أخطاء)، واجتياز `npm run test:e2e` بنجاح 100% (192/192 اختبار).
**الملفات المتأثرة:** `src/messages/ar.json`, `src/messages/en.json`, `tests/e2e/tier3-cross-feature.test.ts`, `PROJECT_LOG.md`

---

## [2026-08-30] تخصيص لوحة التحكم الرئيسية حسب الدور والصلاحيات (Role-Based Customized Dashboard)
**النوع:** Feature & UI/UX Architecture
**اللي اتعمل:**
- **تخصيص لوحة التحكم حسب الدور:**
  - **الكاشير (`CashierDashboard`):** شاشة عمليات سريعة موجهة لتسجيل وتتبع طلبات الشيفت الجاري، بدون أي بيانات مالية تاريخية أو تحليلية مربكة، مع بطاقات مؤشرات الشيفت (إجمالي الطلبات، المسلم، كاش الخزينة، المصروفات) ولوحة مراحل السوشي (Pipeline).
  - **المدير (`ManagerDashboard`):** لوحة إشراف تشغيلي شاملة لمتابعة كافة الشيفتات المفتوحة، وتدفق الطلبات عبر القنوات، وإيرادات اليوم ومصروفات التشغيل، مع تفكيك حجم الطلبات حسب البراندات والمنصات.
  - **المالك (`OwnerDashboard`):** لوحة قيادة تنفيذية تتضمن مقارنة ذكية للأداء بين **اليوم والأمس** (Delta % ونسب التغير بالإيرادات والطلبات ونسب الإلغاء)، وحصص البراندات والمنصات بالنسبة المئوية ومخططات التقدم، ومؤشرات الطاقة التشغيلية للفريق والمناديب.
- **توسيع طبقة الخدمات (`getDashboardOverview`):**
  - حساب مؤشرات مقارنة الأمس (`yesterdayRevenue`, `yesterdayOrders`, `yesterdayCancelled`) وحصر المستخدمين والمناديب النشطين للـ Owner.
- **إعادة هيكلة العرض كـ Role Router:**
  - تحويل `DashboardOverviewClient` إلى موجه نظيف يختار المكون المناسب لكل مستخدم تلقائياً.
- **بوابات الجودة:** اجتياز `npm run typecheck` (0 أخطاء)، واجتياز `scripts/verify-phase9.ts` بنجاح 100%، واجتياز `npm run test:e2e` (191/191 اختبار بنجاح 100%).
**الملفات المتأثرة:** `src/services/orders.ts`, `src/components/dashboard/dashboard-overview.tsx`, `src/components/dashboard/cashier-dashboard.tsx`, `src/components/dashboard/manager-dashboard.tsx`, `src/components/dashboard/owner-dashboard.tsx`, `src/messages/ar.json`, `src/messages/en.json`, `PROJECT_LOG.md`

---

## [2026-08-30] تمكين إعادة تفعيل الحسابات المحذوفة وتوليد بيانات الدخول تلقائياً (User Reactivation & Credentials Provisioning)
**النوع:** Feature & Bug Fix
**اللي اتعمل:**
- **دعم إعادة التفعيل في طبقة الخدمات والـ API:**
  - تحديث دالة `updateUser` في `src/services/users.ts` ومسار `PATCH /api/users/[id]` لتوليد كلمة مرور مؤقتة عشوائية وإعادة إنشاء/تنشيط حساب الدخول في **Supabase Auth** تلقائياً عند تحويل حالة المستخدم من معطل (`isActive: false`) إلى نشط (`isActive: true`).
- **تحسين واجهة المستخدم وتجربة الاستعادة:**
  - إضافة زر إجراء صريح **"إعادة تفعيل" (`table.reactivate`)** في صفوف الحسابات المعطلة/المحذوفة باللون الأخضر المميز.
  - دعم إعادة التفعيل أيضاً عبر الـ Switch ونافذة تعديل المستخدم (`user-dialog.tsx`).
  - عند اكتمال إعادة التفعيل بنجاح، تظهر تلقائياً نافذة **"كلمة المرور المؤقتة الجديدة"** مع زر نسخ بنقرة واحدة لتسليمها للموظف، وتعود حالة الحساب لنشط فوراً في الواجهة والـ KPI.
- **بوابات الجودة:**
  - اجتياز `npm run typecheck` (0 أخطاء).
  - اجتياز `scripts/verify-phase9.ts` بنجاح 100% (شاملاً اختبار إعادة التفعيل وتوليد كلمات المرور وفحص الـ Audit Logs).
  - اجتياز `npm run test:e2e` (191/191 اختبار بنجاح 100%).
**الملفات المتأثرة:** `src/services/users.ts`, `src/app/api/users/[id]/route.ts`, `src/components/users/users-client.tsx`, `src/components/users/user-dialog.tsx`, `src/messages/ar.json`, `src/messages/en.json`, `scripts/verify-phase9.ts`, `PROJECT_LOG.md`

---

## [2026-08-30] ضبط الفلتر الافتراضي لصفحة المستخدمين على الحسابات النشطة فقط (Set Default User Filter to Active Only)
**النوع:** UX Enhancement & State Sync
**اللي اتعمل:**
- تعديل الحالة الابتدائية للفلتر `selectedStatus` في `src/components/users/users-client.tsx` لتكون `"ACTIVE"` (النشطين فقط) افتراضياً.
- تحديث دالة `handleDeleteUser` لتقوم بتعيين `isActive: false` في الذاكرة المحلية عند نجاح الحذف، مما يُسقط المستخدم المحذوف تلقائياً وفورياً من جدول النشطين مع تحديث بطاقات إحصائيات الـ KPI بدقة متناهية.
- ضمان عدم ظهور المستخدمين المحذوفين أو المعطلين بعد أي تحديث للصفحة (Refresh) إلا عند اختيار فلتر "المعطلين فقط" يدوياً.
- **بوابات الجودة:** اجتياز `npm run typecheck` (0 أخطاء)، واجتياز `scripts/verify-phase9.ts` بنجاح 100%، واجتياز `npm run test:e2e` (191/191 اختبار بنجاح 100%).
**الملفات المتأثرة:** `src/components/users/users-client.tsx`, `PROJECT_LOG.md`

---

## [2026-08-30] إصلاح تسجيل دخول المستخدمين الجدد وتوفير ميزة حذف الحسابات بالصلاحيات (User Provisioning Fix & Delete Feature)
**النوع:** Bug Fix & Feature
**اللي اتعمل:**
- **إصلاح تسجيل دخول المستخدمين الجدد (Supabase Auth Provisioning):**
  - إنشاء `src/lib/supabase/admin.ts` باستخدام `service_role` key لربط إضافة المستخدمين الجدد بإنشاء حساب في Supabase Auth تلقائياً مع توليد كلمة مرور مؤقتة آمنة عشوائياً.
  - عرض بطاقة "كلمة المرور المؤقتة" مرة واحدة في واجهة المالك/المدير مع زر نسخ وملاحظة توجيهية للموظف.
  - دعم إعادة تفعيل الحسابات المحذوفة سابقاً عند إعادة إضافتها بنفس البريد الإلكتروني.
- **ميزة حذف المستخدم (Delete User with Role-Based Guards):**
  - إضافة دالة `deleteUser` في `src/services/users.ts` ومسار `DELETE /api/users/[id]`.
  - حماية المالك من حذف حسابه الشخصي (`CANNOT_DELETE_SELF`).
  - السماح للمدير بحذف الكاشير فقط ومنعه من حذف أي مدير آخر أو مالك (`FORBIDDEN_DELETE`).
  - عند الحذف: إلغاء حساب Supabase Auth فوراً لمنعه من الدخول، وتعطيل الحساب محلياً (`isActive = false`) مع توثيق العملية ذرياً في جدول الـ `AuditLog`.
- **فتح وصول المدير لصفحة المستخدمين:**
  - إتاحة تبويب وصفحة المستخدمين للمدير مع تقييد نطاق العرض والإضافة والتعديل والحذف للكاشيرات فقط.
- **بوابات الجودة:**
  - اجتياز `npm run typecheck` (0 أخطاء).
  - اجتياز `scripts/verify-phase9.ts` بنجاح 100% (يشمل 7 خطوات اختبارية للحذف والصلاحيات وتوليد كلمات المرور).
  - اجتياز `npm run test:e2e` (191/191 اختبار بنجاح 100%).
**الملفات المتأثرة:** `src/lib/supabase/admin.ts`, `.env.example`, `src/services/users.ts`, `src/app/api/users/route.ts`, `src/app/api/users/[id]/route.ts`, `src/app/[locale]/(dashboard)/users/page.tsx`, `src/components/layout/dashboard-header.tsx`, `src/components/users/user-dialog.tsx`, `src/components/users/users-client.tsx`, `src/messages/ar.json`, `src/messages/en.json`, `scripts/verify-phase9.ts`, `PROJECT_LOG.md`

---

## [2026-08-30] إصلاح خطأ عدم تطابق الـ Hydration لتنسيق التاريخ في صفحة المستخدمين (Fix Locale Date Hydration Mismatch in Users Page)
**النوع:** Bug Fix
**اللي اتعمل:**
- استبدال `toLocaleDateString(undefined)` بـ `format.dateTime(...)` من `useFormatter()` التابع لـ `next-intl` لضمان توحيد لغة تنسيق التاريخ حتمياً بين السيرفر والمتصفح بحسب الـ Locale الفعلي للمستخدم.
- إضافة `suppressHydrationWarning` لعنصر عرض التاريخ في جدول المستخدمين.
- **بوابات الجودة:** اجتياز `npm run typecheck` (0 أخطاء) و `npm run test:e2e` (191/191 اختبار بنجاح 100%).
**الملفات المتأثرة:** `src/components/users/users-client.tsx`, `PROJECT_LOG.md`

---

## [2026-08-30] توحيد وموازنة أبعاد وعناصر صفحة إدارة المستخدمين (Users Page UI/UX & Layout Harmonization)
**النوع:** UI/UX & Refactoring
**اللي اتعمل:**
- **توحيد الحاوية وهوامش الصفحة:**
  - تعديل الحاوية الرئيسية لتتبع المعيار المعتمد بالنظام (`mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8`) لتتطابق في المحاذاة والهوامش مع باقي الشاشات.
- **ضبط شبكة كروت الإحصائيات (KPI Grid):**
  - توحيد ارتفاع وأبعاد الكروت الخمسة بحجم أيقونات معتمد `size-11` وأرقام عريضة متناسقة بخاصية `tabular-nums`.
- **تنسيق شريط البحث والفلاتر:**
  - إعادة توزيع حقل البحث ومجموعتي الأزرار المقسمة (أدوار المستخدمين وحالات التفعيل) لتتجاوب بسلاسة دون تداخل أو قص.
- **تحسين جدول المستخدمين:**
  - اعتماد أفاتار دائري مميز لكل مستخدم مع ألوان متدرجة بحسب الدور (أصفر للمالك، نيلي للمدير، زمردي للكاشير)، وتحسين مساحات الأعمدة وأزرار التفعيل والتعديل.
- **بوابات الجودة:**
  - اجتياز `npm run typecheck` (0 أخطاء)، `npm run test:e2e` (191/191 بنجاح 100%)، و `scripts/verify-phase9.ts` (100% بنجاح).
**الملفات المتأثرة:** `src/components/users/users-client.tsx`, `src/components/users/user-dialog.tsx`, `src/messages/ar.json`, `src/messages/en.json`, `docs/plans/2026-08-30-users-page-harmonization-plan.md`, `PROJECT_LOG.md`

---

## [2026-08-30] إعادة تصميم شريط التنقل العلوي وتحديث الهوية البصرية (Navigation Bar UI/UX Redesign & Brand Polish)
**النوع:** UI/UX & Refactoring
**اللي اتعمل:**
- **تحديث الهوية التجارية واسم النظام:**
  - اعتماد اسم براند واقعي وفاخر **Sushi Flower** (سوشي فلاور) ووصف تشغيلي دقيق: **إدارة الطلبات والتشغيل** / **OPERATIONS & ORDER CONTROL**.
- **إصلاح تشوه رابط الشعار والصفحة الرئيسية:**
  - إزالة الإطار الرمادي النشط والحدود المحيطة بالشعار في الصفحة الرئيسية، وبناء شعار نظيف وفاخر بأيقونة متدرجة ناعمة تبرز هوية البراند دون أي تشوه بصري عند التفعيل.
- **حل مشكلة اختفاء وقص زر "المستخدمين":**
  - إعادة موازنة مساحات الشريط العلوي وتعديل الـ padding والـ gap للتبويبات السبعة (`الأوردرات`، `المنيو`، `التوصيل`، `المصاريف`، `إغلاق اليوم`، `التقارير`، `المستخدمين`) لضمان ظهور كافة التبويبات بنصوصها وأيقوناتها كاملة على جميع مقاسات الشاشات من 1024px فما فوق وبدون أي قص.
- **تطوير شريحة المستخدم وقائمة الحساب المنسدلة (User Profile Dropdown):**
  - استبدال الصندوق الثقيل القديم بـ Avatar دائري عصري فائق الأناقة مع نقطة لونية ذكية توضح الدور (أصفر للمالك، نيلي للمدير، أخضر للكاشير).
  - إضافة قائمة منسدلة أنيقة تشمل بطاقة بيانات المستخدم، البريد، شارة الدور، روابط التنقل السريعة، وزر تسجيل الخروج السلس.
- **بوابات الجودة:**
  - اجتياز `npm run typecheck` (0 أخطاء) و `npm run test:e2e` (191/191 اختبار بنجاح 100%).
**الملفات المتأثرة:** `src/components/layout/dashboard-header.tsx`, `src/messages/ar.json`, `src/messages/en.json`, `docs/plans/2026-08-30-navbar-ui-ux-redesign-plan.md`, `PROJECT_LOG.md`

---

## [2026-08-30] إصلاح خطأ عدم تطابق الـ Hydration الناتج عن إضافات المتصفح (Fix Browser Extension Hydration Mismatch on Body Tag)
**النوع:** Bug Fix
**اللي اتعمل:**
- إضافة خاصية `suppressHydrationWarning` إلى وسم `<body ...>` في `src/app/[locale]/layout.tsx`.
- **السبب:** إضافات المتصفح (مثل Grammarly التي تحقن خصائص `data-new-gr-c-s-check-loaded` و `data-gr-ext-installed` على وسم `<body>` قبل اكتمال الـ Hydration في React 19) كانت تتسبب في إطلاق تحذير React Hydration Error. تم حل المشكلة نهائياً بتفعيل تجاهل تحذيرات المطابقة على عنصر `body` بجانب `html`.
- **بوابات الجودة:** اجتياز `npm run typecheck` (0 أخطاء) و `npm run test:e2e` (191/191 اختبار بنجاح 100%).
**الملفات المتأثرة:** `src/app/[locale]/layout.tsx`, `PROJECT_LOG.md`

---

## [2026-08-30] تعديل منظومة التوصيل: حذف استلام العميل وتبسيط تعيين طياري التطبيقات والشركات الخارجية (Delivery Refinement & Pickup Removal)
**النوع:** Feature & Refactoring
**اللي اتعمل:**
- **حذف استلام العميل من المطعم (`PICKUP`) بالكامل:**
  - بما أن النظام مخصص لمطبخ سحابي (Dark Kitchen) توصيل فقط، تم حذف خيار `PICKUP` نهائياً من كافة الواجهات والحقول والفلاتر ونوافذ الحوار وشاشات الطلبات والـ POS والـ State Machine والترجمات.
- **تبسيط طياري التطبيقات (`APP`) والشركات الخارجية (`EXTERNAL`):**
  - التفريق المعماري بين طيار المطعم الداخلي (`OWN`) وطياري المنصات والشحن (`APP` / `EXTERNAL`):
    - طيار المطعم (`OWN`): يسجل بالاسم كفرد وموظف لمتابعة كاش الشيفتات والتسليمات الفردية.
    - طيار المنصة (`APP`) وشركة الشحن (`EXTERNAL`): لا يتطلبان تسجيل اسم شخصي مسبقاً، ويتم تعيينهما بنوع الأسطول بضغطة زر واحدة.
  - إضافة دالة `getOrCreateSystemDriver` في `src/services/delivery.ts` لضمان وجود سجلات النظام لطياري التطبيقات والشركات الخارجية تلقائياً.
- **تحديث واجهات التعيين والـ POS (`AssignDriverDialog` & `OrderForm`):**
  - إعادة تصميم نافذة تعيين المندوب (`AssignDriverDialog`) لتشمل بطاقات سريعة بلمسة واحدة:
    - 🟣 **طيار التطبيق (APP Fleet)** (تصفير رسوم التوصيل المحصلة للمطعم).
    - 🔵 **شركة شحن خارجية (EXTERNAL Courier)** (احتساب رسوم المنطقة).
    - 🟢 **طياري أسطول المطعم (OWN Fleet)** مع بحث مخصص وقائمة للمناديب المسجلين بالاسم.
  - تنظيف قائمة اختيار المندوب في شاشة إنشاء الطلب السريع (`POS / OrderForm`) وتحديث شاشة تفاصيل الطلب (`OrderDetailsModal`).
- **اجتياز بوابات الجودة بالكامل:**
  - `npm run typecheck` (0 أخطاء).
  - `npm run test:e2e` (191/191 اختبار بنجاح 100%).
  - `scripts/verify-phase5.ts` و `scripts/verify-phase8.ts` (100% بنجاح).
**السبب:** تلبية طلب العميل بمطابقة السيستم لواقع تشغيل المطبخ السحابي وإلغاء الاستلام وتسهيل اختيار طياري المنصات.
**الملفات المتأثرة:** `src/lib/orderStateMachine.ts`, `src/services/delivery.ts`, `src/app/api/delivery/drivers/route.ts`, `src/components/delivery/driver-dialog.tsx`, `src/components/delivery/delivery-client.tsx`, `src/components/delivery/assign-driver-dialog.tsx`, `src/components/orders/order-form.tsx`, `src/components/orders/order-details-modal.tsx`, `src/messages/ar.json`, `src/messages/en.json`, `tests/fixtures/mock-data.ts`, `tests/helpers/receipt-oracle.ts`, `scripts/verify-phase5.ts`, `PROJECT_LOG.md`
**تأثير على أجزاء تانية:** منظومة الدليفري أصبحت أسرع بكثير في نقطة البيع والـ Kanban، وبلا أي تعقيد أو إدخال أسماء وهمية لطياري التطبيقات.

---

## [2026-08-28] المرحلة 9 — إدارة المستخدمين والصلاحيات وبوابة التحقق الآلي (Phase 9: User Management & Roles UI Completion)
**النوع:** Feature, Security & Quality Gate
**اللي اتعمل:**
- **طبقة خدمات المستخدمين (`src/services/users.ts`):**
  - بناء `listUsers` مع دعم الفلترة حسب الدور (`Role`)، وحالة التفعيل (`isActive`)، والبحث بالاسم أو البريد الإلكتروني.
  - بناء `createUser` مع التحقق من صحة البريد الإلكتروني ومنع تكراره، وتسجيل `AuditLog` ذري داخل نفس الـ `prisma.$transaction`.
  - بناء `updateUser` مع حماية ذاتية للمالك (`CANNOT_DEACTIVATE_SELF` و `CANNOT_DEMOTE_SELF`) وتسجيل تدقيق ذري بحالتي `oldValue` و `newValue`.
- **راوتات الـ API المحمية بـ OWNER فقط (`src/app/api/users/`):**
  - `GET /api/users`: استرجاع قائمة المستخدمين مع تطبيق الفلاتر.
  - `POST /api/users`: إنشاء مستخدم جديد بعد التحقق عبر Zod.
  - `PATCH /api/users/[id]`: تعديل الاسم أو الدور أو حالة التفعيل مع فحص Zod وحماية الصلاحيات.
- **واجهة المستخدم ثنائية اللغة (`/users`):**
  - صفحة السيرفر المحمية `src/app/[locale]/(dashboard)/users/page.tsx` مع تحويل غير المالك إلى `/`.
  - مكوّن العميل `src/components/users/users-client.tsx` بشبكة KPI (إجمالي المستخدمين، الحسابات النشطة، المالكين، المديرين، الكاشيرات)، شريط بحث وفلاتر تفاعلية، وجدول مستخدمين متجاوب مع تبديل حالة الحساب بلمسة واحدة.
  - مكوّن النافذة المنبثقة `src/components/users/user-dialog.tsx` لإضافة وتعديل المستخدمين واختيار الأدوار مع شروحات وظيفية ملونة.
  - إظهار رابط تبويب "المستخدمين" في شريط التنقل `dashboard-header.tsx` للمالك فقط (`OWNER`).
  - دعم كامل للترجمات في `src/messages/ar.json` و `src/messages/en.json`.
- **الاختبارات وبوابات الجودة:**
  - إضافة قسم F15 في `tests/e2e/tier1-feature-coverage.test.ts` واجتياز 191/191 اختبار.
  - إنشاء سكربت التحقق الآلي `scripts/verify-phase9.ts` واجتيازه بنسبة نجاح 100%.
  - `npm run typecheck` بنسبة نجاح 100% (0 أخطاء).
**السبب:** استيفاء متطلبات إدارة المستخدمين والصلاحيات بالكامل (`FR-USR-01` … `FR-USR-04`) وتأمين الوصول للنظام.
**الملفات المتأثرة:** `src/services/users.ts`, `src/app/api/users/*`, `src/components/users/*`, `src/app/[locale]/(dashboard)/users/page.tsx`, `src/components/layout/dashboard-header.tsx`, `src/messages/ar.json`, `src/messages/en.json`, `tests/e2e/tier1-feature-coverage.test.ts`, `scripts/verify-phase9.ts`, `PROJECT_LOG.md`
**تأثير على أجزاء تانية:** اكتملت المرحلة 9 بنجاح تام والنظام جاهز للمرحلة 10 (سجل تدقيق العمليات والمراقبة FR-AUD-03/04).

---

## [2026-08-28] دمج الشعار والصفحة الرئيسية وحل قص النصوص في شريط التنقل (Navbar Brand & Home Consolidation and Responsive Refinement)
**النوع:** UI/UX Polish & Refactoring
**اللي اتعمل:**
- **دمج الشعار والصفحة الرئيسية (Brand & Home Consolidation):**
  - دمج رابط الصفحة الرئيسية "الرئيسية" مع الشعار واسم النظام ("نظام إدارة الطلبات") في رابط تفاعلي موحد يقود إلى `/` مع تفعيل بصري مميز `isHomeActive` عند التواجد في الرئيسية.
  - إزالة زر "الرئيسية" المستقل من صف الأزرار في سطح المكتب لتوفير أكثر من 90px من العرض الأفقي ومنع تكرار الوظيفة.
  - الإبقاء على رابط "الرئيسية" في أعلى القائمة الجانبية للموبايل لضمان سهولة الوصول باللمس.
- **القضاء على مشكلة قص النصوص (Eliminating Text Truncation):**
  - ضبط المسافات الأفقية والهوامش للروابط (`gap-0.5 xl:gap-1.5` و `px-2 xl:px-3` و `text-xs xl:text-sm`).
  - إخفاء الوصف الفرعي للشعار ("4 براندات سوشي · مطبخ سحابي") في الشاشات المتوسطة والكبيرة (`hidden xl:inline`) وتفعيله في الشاشات العريضة جداً لضمان ظهور كامل أسماء التبويبات ("التقارير"، "إغلاق اليوم"، "المصاريف"، "التوصيل"، "المنيو"، "الأوردرات") بدون أي قص (Truncation) أو ظهور "التق...".
- **اجتياز بوابات الجودة:**
  - `npm run typecheck` (0 أخطاء).
  - `npm run test:e2e` (186/186 اختبار بنجاح 100%).
**السبب:** تحسين تجربة المستخدم وحل مشكلة قص نص "التقارير" وتوفير مساحة أفقية مريحة لاستيعاب التبويبات القادمة (المستخدمين والمراقبة).
**الملفات المتأثرة:** `src/components/layout/dashboard-header.tsx`, `docs/plans/2026-08-28-navbar-refinement-plan.md`, `PROJECT_LOG.md`
**تأثير على أجزاء تانية:** الواجهة أصبحت أنظف وأوسع وبأفضل ممارسات الـ UX المتوافقة مع كافة مقاسات الشاشات.

---

## [2026-08-28] تحسينات لوحة التقارير التحليلية والرسوم البيانية وحل تداخل شريط التنقل (Data Analyst Reports Redesign & Navigation Fix)
**النوع:** Feature & UI/UX Polish
**اللي اتعمل:**
- **إصلاح شريط التنقل (Navbar Overlap Fix):**
  - إضافة حماية الانكماش `shrink-0` لحاوية الشعار وأزرار التحكم اليمين (`+ طلب جديد`، محول اللغة والمظهر، ملف المستخدم).
  - تحويل قائمة الروابط في الشاشات المتوسطة والكبيرة إلى نمط متجاوب مرن مع `overflow-x-auto no-scrollbar` لمنع أي التفاف أو تداخل للأزرار على كافة مقاسات الشاشات.
- **إعادة تصميم لوحة التقارير والـ KPIs بمستوى Data Analyst محترف:**
  - بناء المكوّن `src/components/reports/reports-kpi-grid.tsx`:
    - 4 بطاقات KPI بألوان وتدرجات وهوية بصرية مميزة (صافي الإيرادات، صافي الأرباح التشغيلية، إجمالي المصروفات، حجم الطلبات و AOV).
    - حسابات تفصيلية لهامش الربح التشغيلي `% Margin` مع شارة تقييم الأداء المالي، ونسبة المصروفات من الإيرادات، ومعدل إلغاء الطلبات `% Cancellation`.
    - شريط بياني متدرج لتوزيع الدفع النقدي والإلكتروني (كاش مقابل فيزا + أونلاين) بنسب مئوية ومبالغ مالية دقيقة.
- **حزمة الرسوم البيانية التفاعلية الكاملة باستخدام Recharts (`src/components/reports/charts/`):**
  - `revenue-trend-chart.tsx`: رسم بياني مساحي وعمودي (Composed Area & Bar Chart) يوضح تطور صافي الإيرادات اليومية وعدد الطلبات عبر الزمن.
  - `platform-share-chart.tsx`: رسم بياني دائري مجوّف (Donut Chart) يوضح الحصة السوقية لكل منصة توصيل (طلبات، المنيوز، انستاشوب، هاري، فيسبوك، مباشر) بألوانها الرسمية.
  - `brand-performance-chart.tsx`: رسم بياني عمودي يقارن مبيعات وأوردرات براندات السوشي الأربعة (Flower, Mastery, Niwa, Tobiko) بهوية الكانجي والألوان الرسمية.
  - `top-products-chart.tsx`: ترتيب بياني أفقي لأعلى أصناف السوشي مبيعاً مع الكميات والإيرادات.
- **تكامل لوحة التحكم وجداول البيانات التفصيلية:**
  - دمج المكونات داخل `src/components/reports/reports-client.tsx` مع فلاتر التاريخ والبراند والمنصة والجداول التبويبية.
  - إضافة كافة مفاتيح الترجمة باللغتين العربية والإنجليزية في `src/messages/ar.json` و `src/messages/en.json`.
- **اجتياز جميع بوابات الجودة:**
  - `npm run typecheck` (0 أخطاء).
  - `npm run test:e2e` (186/186 اختبار بنجاح 100%).
  - `npx tsx scripts/verify-phase8.ts` بنجاح 100%.
**السبب:** تلبية طلب العميل لتوفير لوحة تحليلات ورسوم بيانية تفاعلية متقدمة على أعلى مستوى من الاحترافية وحل مشكلة تداخل الأزرار في الهيدر.
**الملفات المتأثرة:** `src/components/layout/dashboard-header.tsx`, `src/components/reports/reports-kpi-grid.tsx`, `src/components/reports/charts/*`, `src/components/reports/reports-client.tsx`, `src/messages/ar.json`, `src/messages/en.json`, `docs/plans/2026-08-28-phase8-analytics-charts-redesign-plan.md`, `PROJECT_LOG.md`
**تأثير على أجزاء تانية:** تحسين كبير في تجربة المستخدم والأداء البصري لشريط التنقل ولوحة التقارير، والنظام جاهز تماماً للانتقال للمرحلة 9 (إدارة المستخدمين).

---

## [2026-08-28] المرحلة 8 — مهمة 8.4: بوابة التحقق الآلي واكتمال نظام التقارير والتحليلات (Phase 8 Completion & Automated Verification Gate)
**النوع:** Verification & Release Gate
**اللي اتعمل:**
- إنشاء سكربت التحقق الآلي الشامل للمرحلة `scripts/verify-phase8.ts`:
  - بذر وحماية بيانات الاختبار (مدير، كاشير، براند، تصنيف، 3 منتجات، منصة، مندوب، منطقة توصيل، فئة مصروفات).
  - فتح شيفت كاشير وإنشاء 4 أوردرات تغطي حالات دورة الحياة وطرق الدفع والخصم (كاش مسلم مع خصم معتمد، فيزا مؤكد مع مندوب، أونلاين جاهز استلام مباشر، كاش ملغي).
  - تسجيل مصروفين بالشيفت (40 + 60 = 100 ج.م).
  - استدعاء خدمة التقارير `getReportsData` والتحقق الدقيق من مطابقة الأرقام بالسنت:
    - الملخص: 4 أوردرات، 1 ملغي، 3 نشطة، 1 مسلم، إجمالي مبيعات 330، خصومات 20، رسوم توصيل 60، صافي إيراد 370، وتوزيع طرق الدفع (كاش 210، فيزا 80، أونلاين 80).
    - مصفوفة المنصات × البراندات ومطابقة عدد الأوردرات وصافي المبيعات.
    - تقرير تحصيل كاش المناديب (المندوب أحمد 210 ج.م وطلبات الاستلام المباشر 0 ج.م).
    - ترتيب أعلى المنتجات مبيعاً واستبعاد أصناف الأوردر الملغي.
    - التحليل اليومي للتواريخ وتجميع الأرقام المالية.
  - إغلاق الشيفت وتنظيف جميع السجلات والأوردرات وسجلات المراقبة في كتلة `finally`.
- اجتياز جميع بوابات الجودة بنجاح تام:
  - `npx tsx scripts/verify-phase8.ts` بنسبة نجاح 100%.
  - `npm run typecheck` (0 أخطاء).
  - `npm run test:e2e` (186/186 اختبار بنجاح 100%).
- تحديث وثيقة خطة المرحلة `docs/plans/2026-08-28-phase8-reports-plan.md` باكتمال جميع المهام.
**السبب:** استيفاء متطلبات المرحلة 8 بالكامل (FR-RPT-01 … FR-RPT-07) وبوابات الجودة الإجبارية.
**الملفات المتأثرة:** `scripts/verify-phase8.ts`, `docs/plans/2026-08-28-phase8-reports-plan.md`, `PROJECT_LOG.md`
**تأثير على أجزاء تانية:** المرحلة 8 مكتملة وجاهزة 100%. المرحلة القادمة هي المرحلة 9 (إدارة المستخدمين والصلاحيات User Management).

---

## [2026-08-28] المرحلة 8 — مهمة 8.3: واجهة لوحة التقارير والتحليلات والتبويب (Reports UI & Dashboard Navigation)
**النوع:** Feature & UI/UX
**اللي اتعمل:**
- إنشاء صفحة السيرفر المحمية `src/app/[locale]/(dashboard)/reports/page.tsx`:
  - حماية المسار `requirePageUser` وتحويل الكاشير تلقائياً إلى صفحة الطلبات.
  - جلب بيانات الشهر الحالي الأولية وقائمة البراندات والمنصات وتمريرها لمكوّن العميل.
- بناء مكوّن واجهة التقارير `src/components/reports/reports-client.tsx`:
  - شريط ترويسة ذكي مع نطاق التواريخ وزر التحديث الفوري.
  - بطاقة فلاتر التواريخ مع أزرار النطاق السريع (اليوم، أمس، آخر 7 أيام، هذا الشهر، الشهر السابق) وفلاتر البراندات والمنصات.
  - 4 بطاقات KPI لمؤشرات الأداء اللحظية (صافي الإيرادات، صافي الأرباح، إجمالي المصروفات، إجمالي الطلبات ومتوسط قيمة الطلب AOV).
  - شريط توزيع طرق الدفع (كاش، فيزا، أونلاين) بنسب مئوية وألوان مميزة.
  - 4 جداول تبويب تفصيلية: التحليل المالي اليومي، مصفوفة المنصات × البراندات، تحصيل كاش المناديب، وأعلى 10 منتجات مبيعاً.
- تحديث ترويسة النظام `dashboard-header.tsx` بإضافة تبويب "التقارير" مع أيقونة `BarChart3` للمالك والمدير فقط.
- إضافة ترجمات قسم `reports` كاملة في `src/messages/ar.json` و `src/messages/en.json`.
- اجتياز فحص الأنواع `npm run typecheck` بنجاح (0 أخطاء).
**السبب:** تنفيذ المهمة 8.3 من خطة التقارير والتحليلات (Directives §2, §3).
**الملفات المتأثرة:** `src/app/[locale]/(dashboard)/reports/page.tsx`, `src/components/reports/reports-client.tsx`, `src/components/layout/dashboard-header.tsx`, `src/messages/ar.json`, `src/messages/en.json`, `PROJECT_LOG.md`
**تأثير على أجزاء تانية:** الواجهة جاهزة بالكامل للتحقق النهائي في المهمة 8.4.

---

## [2026-08-28] المرحلة 8 — مهمة 8.2: طبقة خدمة ونقاط نهاية تقارير المبيعات والتحليلات (Reports Service & API)
**النوع:** Feature & Backend
**اللي اتعمل:**
- إنشاء طبقة خدمة التقارير `src/services/reports.ts` (قراءة فقط بدون كتابة تدقيق):
  - `getReportsData`: فحص النطاق الزمني والتأكد من صحة التواريخ وقصر النطاق على سنتين كحد أقصى للحماية من الاستعلامات المفتوحة.
  - استعلامان متوازيان لقاعدة البيانات (`prisma.order.findMany` و `prisma.expense.findMany`) مع فلترة البراندات والمنصات وتضمين بنود المنتجات والمناديب.
  - تغذية محرك الحسابات `src/lib/reports.ts` بالبيانات وإرجاع الكائن التجميعي الكامل للتقارير.
- بناء مسار الـ API `GET /api/reports` في `src/app/api/reports/route.ts`:
  - حماية صارمة `requireApiRole("OWNER", "MANAGER")` وإرجاع 403 للكاشير.
  - قراءة واستخراج معايير الفلترة (`startDate`, `endDate`, `brandId`, `platformId`).
- اجتياز فحص الأنواع `npm run typecheck` بنجاح (0 أخطاء).
**السبب:** تنفيذ المهمة 8.2 من خطة التقارير والتحليلات (Directives §2, §3).
**الملفات المتأثرة:** `src/services/reports.ts`, `src/app/api/reports/route.ts`, `PROJECT_LOG.md`
**تأثير على أجزاء تانية:** تجهيز الـ API لربطه بالواجهة في المهمة 8.3.

---

## [2026-08-28] المرحلة 8 — مهمة 8.1: محرك حسابات التقارير والتحليلات واختبارات F14
**النوع:** Feature & Tests (TDD)
**اللي اتعمل:**
- بناء محرك حسابات التقارير `src/lib/reports.ts` كدوال pure آمنة مع التحويلات المالية (`DecimalLike` و `roundCurrency`):
  - `calculateSalesSummary`: حساب مؤشرات المبيعات والطلبات، استبعاد الأوردرات الملغاة والخصومات المرفوضة، وتوزيع مبالغ الكاش والفيزا والأونلاين ومتوسط قيمة الطلب (AOV).
  - `groupSalesByPlatformBrand`: تجميع ومصفوفة مبيعات المنصات × البراندات مرتبة تنازلياً.
  - `buildDailyBreakdown`: تحليل مالي يومي لكل يوم في النطاق الزمني المحدد.
  - `calculateDriverCashCollection`: تجميع تحصيلات المناديب الكاش مع سطر مخصص للطلبات بدون مندوب.
  - `calculateTopProducts`: ترتيب المنتجات الأكثر مبيعاً حسب الكميات والإيرادات.
- إضافة قسم الاختبارات F14 في `tests/e2e/tier1-feature-coverage.test.ts` وتحديث اختبار هاري آب F6.4 وإضافة فيسبوك F6.6.
- اجتياز جميع اختبارات السويت بالكامل (186/186 اختباراً أخضر بنسبة 100%) و `npm run typecheck` بنجاح (0 أخطاء).
**السبب:** تنفيذ المهمة 8.1 من خطة التقارير والتحليلات بأسلوب TDD وفق معايير المشروع (Directives §2, §3).
**الملفات المتأثرة:** `src/lib/reports.ts`, `tests/e2e/tier1-feature-coverage.test.ts`, `PROJECT_LOG.md`
**تأثير على أجزاء تانية:** لا يوجد أي تغيير في الـ schema، وتغذية طبقة الخدمة والـ API في المهمة 8.2.

---

## [2026-08-28] بدء المرحلة 8 — لوحة التقارير والتحليلات (Reports & Analytics Dashboard) — تثبيت الترقيم
**النوع:** Decision
**اللي اتعمل:**
- تثبيت ترقيم المراحل المتبقية حسب توجيه المستخدم و`ENGINEERING_DIRECTIVES.md` §5: **المرحلة 8 = التقارير والتحليلات (FR-RPT)**، **المرحلة 9 = إدارة المستخدمين والصلاحيات (FR-USR)**، وبعدهما عارض الـ Audit (FR-AUD-03/04).
- جولة الـ UI/UX المسجلة تاريخيًا باسم "المرحلة 8 / 8.5 / 8.6" تبقى كما هي في السجل (تسمية وقتها)، والمرحلة الجديدة 8 هي التقارير حسب ترتيب الـ Directives.
- كتابة خطة المرحلة في `docs/plans/2026-08-28-phase8-reports-plan.md` — بدون أي تغيير على الـ schema، وبأسلوب مهمات صغيرة متسلسلة (كل مهمة ببوابة اختبار قبل الانتقال للي بعدها).
**السبب:** توجيه صريح من المستخدم بالترقيم وبأسلوب التنفيذ التدريجي لتقليل الأخطاء والهلوسة، وضمان اختبار كل مهمة قبل المرحلة التالية.
**الملفات المتأثرة:** `docs/plans/2026-08-28-phase8-reports-plan.md`, `PROJECT_LOG.md`
**تأثير على أجزاء تانية:** لا يوجد.

---

## [2026-08-28] تنظيف توثيقي — مزامنة AGENTS.md وPROJECT.md مع واقع الكود
**النوع:** Decision
**اللي اتعمل:**
- `PROJECT.md`: تحديث حالة Milestone 5 (سويت الاختبارات E2E والتحصين العدائي) من PLANNED إلى COMPLETED بعد اجتياز السويت 179/179، وتصحيح قائمة المنصات إلى 6 (بإضافة Facebook)، وتحديث وصف الثيمات بعد إزالة ثيم `.kitchen` الليلي في المرحلة 8.6.
- `AGENTS.md`: تصحيح عدد المنصات (6 بدل 5)، واستبدال وصف التحقق الوظيفي القديم (اختبارات Playwright/Python) بالواقع الفعلي: `npm run test:e2e` (سويت tsx منطقي في `tests/e2e/run-all.ts`) + سكربتات بوابة المراحل `scripts/verify-phase*.ts`، وتحديث فخ السيرفرات اليتيمة ليكون عام (مش مرتبط بـ Playwright).
**السبب:** الدوكيومنتيشن كان متأخر عن جولتي 8.5 و8.6 وبيضلل أي مطور أو وكيل AI جديد عن أدوات التحقق الحقيقية وعدد المنصات المعتمد.
**الملفات المتأثرة:** `AGENTS.md`, `PROJECT.md`, `PROJECT_LOG.md`
**تأثير على أجزاء تانية:** لا يوجد.

---

## [2026-08-27] المرحلة 8.6 — التحكم في أنواع المصروفات، بحث المناديب والمناطق الذكي، السحب والإفلات بالمطبخ، وتبسيط الواجهات (Expense Types Management, Multi-Token Search, Kitchen Drag & Drop, Official Logos, & UI De-cluttering)
**النوع:** Feature & UI/UX / Operational Refinements & Core Usability
**اللي اتعمل:**
1. التحكم الكامل في أنواع المصروفات (إضافة، تعديل الاسم، الحذف الآمن) للمالك والمدير:
   - إضافة دالتي `updateExpenseType` و `deleteExpenseType` في `src/services/expenses.ts` مع توثيق سجل المراقبة الذري `AuditLog`.
   - مسار الـ API `PATCH` (تعديل الاسم) و `DELETE` في `src/app/api/expenses/types/[id]/route.ts` مع فحص الصلاحيات `requireApiRole("OWNER", "MANAGER")`، وحماية صارمة تمنع حذف أي نوع مرتبط بمصروفات مسجلة في النظام.
   - بناء نافذة `ManageExpenseTypesDialog` في `src/components/expenses/manage-expense-types-dialog.tsx` تتيح للمدير والمالك تعديل مسميات الأنواع أو حذفها مع تأكيد الحذف وتنبيهات الاستخدام.
   - دمج زر "إدارة أنواع المصاريف" داخل شاشة المصروفات `src/components/expenses/expenses-client.tsx`.
2. خوارزمية بحث سريع متعدد الكلمات والتطبيع اللغوي واختيار المناطق والمناديب:
   - إنشاء محرك التطبيع اللغوي والبحث `src/lib/search.ts` (`normalizeArabic` لإزالة التشكيل، توحيد الهمزات والتاء المربوطة والألف المقصورة، ومطابقة الأسماء المركبة، و `matchesMultiToken` لمطابقة جميع كلمات الاستعلام في أي موضع وترتيب).
   - بناء مكوّن `SearchableSelect` في `src/components/ui/searchable-select.tsx` كـ Combobox بحث فوري يدعم التركيز التلقائي، الإغلاق بـ Escape، مسح الاختيار، وشارات الأسعار والأسطول.
   - دمجه في شاشة إنشاء الطلب `/orders/new` لمناطق التوصيل والمناديب.
   - ترقية البحث في مودال تعيين المندوب `AssignDriverDialog` لدعم المطابقة متعددة الكلمات لنوع الأسطول واسم السائق بالعربية والإنجليزية.
3. ميزة السحب والإفلات (Drag & Drop) في لوحة المطبخ الحية (Live Kitchen Kanban):
   - تفعيل السحب على بطاقات الطلبات النشطة في `src/components/orders/kitchen-kanban.tsx` مع إضافة مقبض سحب `GripVertical`.
   - تفعيل استقبال الإفلات على أعمدة المراحل الخمسة مع مؤشر بصري تفاعلي لمنطقة الإفلات (`dropzone highlight`).
   - التحقق الصارم من صحة الانتقال عبر `ALLOWED_TRANSITIONS` لحظر الانتقالات غير الشرعية أو العكسية.
   - التوجيه الذكي: عند سحب طلب إلى مرحلة "في الطريق" (`OUT_FOR_DELIVERY`) دون وجود مندوب مسند، يفتح النظام تلقائيًا مودال تعيين المندوب لإتمام الإسناد فورًا.
   - إضافة معالج الانتقال المباشر `handleTransitionToStatus` في `src/components/orders/orders-table.tsx`.
4. تبسيط الواجهات وتقليل التزاحم البصري (De-cluttering):
   - تخفيف الخطوط الخارجية والظلال الكثيفة في بطاقات الكانبان لتوفير رؤية واضحة ومريحة لعمال المطبخ أثناء ضغط العمل.
   - تبسيط محددات الدفع والتوصيل في نموذج إنشاء الطلب.
5. اعتماد شعارات الشركات الرسمية من مجلد `/public`:
   - استخدام `/Talabat_logo.svg`, `/Elmenus_logo.svg`, `/instashop-logo.svg`, `/HurryApp_logo.jpeg` مع فيكتور فيسبوك والهاتف في `src/components/ui/platform-logo.tsx`.
6. إزالة ثيم المطبخ الليلي وحل خطأ الكونسول:
   - حذف كلاس `.kitchen` من `src/app/globals.css` وقصر الثيمات على الفاتح والداكن وتلقائي النظام في `theme-switcher.tsx`.
   - معالجة خطأ الكونسول الكاذب لـ React 19 المرتبط بوسم script في `theme-provider.tsx` عند التنقل بين اللغات.
7. تصحيح زر الطلب الجديد وإزالة الزائد المكرر:
   - تعديل نصوص الترجمة في `ar.json` و `en.json` لتفادي ظهور `++`.
8. الاختبارات والتحقق الشامل:
   - إنشاء واجتياز اختبارات السكربتات المخصصة: `test-logos-and-theme.ts`، `test-expense-types-crud.ts`، `test-search-algo.ts`، `test-kanban-dnd.ts` بنسبة 100%.
   - اجتياز اختبارات محاكاة المراحل: `verify-phase4.ts`, `verify-phase5.ts`, `verify-phase6.ts`, `verify-phase7.ts` بنسبة 100%.
   - اجتياز `npm run typecheck` و `npm run lint` بدون أي خطأ أو تحذير (0 errors, 0 warnings).
   - اجتياز بناء الإنتاج الكامل `npm run build` لـ 35 مساراً.
10. توحيد مقاسات وأشكال أيقونات المنصات وحذف بوكس رقم الطلب الخارجي (Platform Logo Standardization & External ID Box Removal):
    - توحيد مكوّن `PlatformLogo` ليعرض أيقونات تطبيقات مربعة قياسية موحدة الأبعاد (`size-5` / `size-6` مع `rounded-md` وظلال متناسقة) لكافة المنصات الست (طلبات، المنيوز، إنستاشوب، هاري آب، فيسبوك، هاتف)، مستخرجة من أصول المتجهات الرسمية بدون أي تشوه أو تكرار للنصوص.
    - ضبط ارتفاعات وشارات `PlatformBadge` لتكون متناسقة ومتطابقة رأسياً وأفقياً بجميع البطاقات.
    - إعادة تصميم قائمة اختيار المنصة في شاشة إنشاء الطلب `/orders/new` لتعرض صفوفاً أنيقة ونظيفة وموحدة بدلاً من الحبوب العائمة غير المتناسقة.
    - حذف بوكس رقم الطلب الخارجي المساعد (`externalIdPlaceholder`) نهائياً بجوار اختيار التطبيق استجابة لتوجيه المستخدم.
11. تحويل الصفحة الرئيسية إلى لوحة تحكم ومتابعة مركزية متكاملة (Operations Control Center Dashboard):
    - استبدال صفحة الترحيب البدائية القديمة من المرحلة 2 في `src/app/[locale]/(dashboard)/page.tsx` بلوحة تحكم تشغيلية عصرية وشاملة للمطعم.
    - إنشاء دالة `getDashboardOverview` في `src/services/orders.ts` لحساب وجمع كافة مؤشرات الأداء الحية (الشيفت النشط، الطلبات النشطة، مبيعات اليوم، صافي النقدية، المصروفات، والطلبات الأخيرة) في استعلامات موحدة متوازية دون أي منطق في الـ UI التزاماً بالقواعد المعمارية.
    - بناء مكوّن `DashboardOverviewClient` في `src/components/dashboard/dashboard-overview.tsx` بتصميم Dark Kitchen ياباني رفيع المستوى:
      - ترويسة ترحيبية ذكية مع شارة الرتبة (مالك/مدير/كاشير) ومؤشر الشيفت النابض.
      - 4 بطاقات KPI تفاعلية لمؤشرات الأداء اللحظية (الطلبات النشطة، الإيرادات، صافي كاش الخزنة، المصروفات).
      - بطاقة أحدث طلبات الشيفت مع شارات الحالات والمبالغ النقدية وتفاصيل العميل والمندوب.
      - شريط مراحل تحضير السوشي (جديد، قيد التحضير، جاهز، في الطريق، تم التسليم).
      - محور العمليات السريعة للوصول لإنشاء الطلبات، لوحة المطبخ، إغلاق الشيفت، المصروفات، المناديب، والمنيو.
      - بطاقات مراقبة براندات السوشي الأربعة (Flower, Mastery, Niwa, Tobiko) والمنصات الست.
12. توحيد مقاسات وأبعاد العناصر وتناسق حاويات الصفحات على مستوى التطبيق بالكامل (System-Wide UI Sizing, Alignment, & Container Standardization):
    - توحيد المكوّنات الأساسية (Primitives) في `src/components/ui/`:
      - زر `Button`: اعتماد مقياس متناسق (`default: h-10 px-4 text-sm rounded-lg`, `sm: h-8 px-3 text-xs rounded-md`, `lg: h-11 px-5 font-semibold rounded-xl`, `icon: size-10 rounded-lg`, `icon-sm: size-8 rounded-md`).
      - حقل الإدخال `Input`: توحيد الارتفاع الأساسي على `h-10 text-sm px-3 py-2 rounded-lg` ليتطابق مع الأزرار والقوائم في كل النماذج والمودالات.
      - القائمة المنسدلة `SelectTrigger`: ضبط القياس الافتراضي ليكون `h-10 text-sm px-3 rounded-lg` مع دعم `sm: h-8`.
      - البحث الفوري `SearchableSelect`: توحيد زر التفعيل ليكون `h-10 text-sm px-3 rounded-lg` متطابقاً هندسياً مع حقول الإدخال المجاورة.
    - ضبط ترويسة النظام `DashboardHeader`:
      - ضبط ارتفاع شريط النافبار على `h-16` (64px) ثابت بدون أي تذبذب.
      - إضافة رابط "الرئيسية" مع أيقونة `Home` وتفعيل مؤشر المسار النشط وتوجيه شعار البراند إليها مباشرة.
      - توحيد ارتفاع كافة العناصر التفاعلية في الترويسة (حبوب التبويب، زر "+ طلب جديد"، محول الثيم `size-10`، محول اللغة `h-10`، شارة البروفايل، وزر تسجيل الخروج `h-10`) لتحقيق التناغم البصري الكامل.
    - توحيد أبعاد حقول شاشة إنشاء الطلب `/orders/new`:
      - توحيد أزرار البراندات وقائمة المنصة وحقول الهاتف والاسم والعنوان وبحث المنتجات والخصم على مقاس `h-10` (40px) بدون أي حواف متعرجة.
    - توحيد حاويات الصفحات (Page Containers) بالكامل:
      - توحيد عرض وتجاوب وهوامش جميع الصفحات (`/`, `/orders`, `/menu`, `/delivery`, `/expenses`, `/closing`) على `max-w-[1440px] flex flex-col gap-6 p-4 sm:p-6 lg:p-8 mx-auto` للقضاء التام على أي قفزة أو اهتزاز عند التنقل بين الشاشات.
13. إصلاح وتنسيق شريط المنصات وعمود حالة الطلبات (Platform Hub Grid & Order Status Polish):
    - إعادة تصميم بطاقات المنصات الـ 6 في الداشبورد `DashboardOverviewClient` لتكون في شبكة متناسقة `grid grid-cols-2 sm:grid-cols-3 gap-2.5` بدلاً من الصناديق المتفرقة، مع خلفيات وحدود متدرجة من ألوان المنصات الرسمية وعداد رقمي مرتفع أنيق.
    - إخفاء مؤقت التحضير `PrepTimerBadge` نهائياً عن الطلبات المسلمة (`DELIVERED`) والملغاة (`CANCELLED`) لمنع ظهور أوقات مضللة (مثل `1370:22`) على طلبات منتهية بالفعل، وقصره على الطلبات النشطة فقط في المطبخ والتوصيل.
    - تنسيق عرض المندوب تحت حالة الطلب في جدول الطلبات ككبسولة مخصصة وأنيقة تحتوي على أيقونة الشاحنة `Truck` دون أي تشويه أو نقاط اقتطاع مزعجة.
**السبب:** تلبية الملاحظات والتعديلات التشغيلية والواجهية التي طلبها المستخدم مع الالتزام بأعلى معايير الأداء والتبسيط المعماري وسجل التدقيق (Directives §0, §2, §3).
**الملفات المتأثرة:** `src/components/dashboard/dashboard-overview.tsx`, `src/components/orders/orders-table.tsx`, `src/components/orders/prep-timer-badge.tsx`, `src/hooks/use-prep-timer.ts`, `PROJECT_LOG.md`
**تأثير على أجزاء تانية:** تحسين ملحوظ في سرعة وسلاسة الاستخدام، وجاهزية النظام بالكامل للتشغيل الفعلي.

---

## [2026-08-27] المرحلة 8.5 — المنصات الـ 6 الرسمية بلوجوهات SVG، ضبط المسافات، صلاحيات المصروفات وإعادة فتح الشيفتات (6 Standard Platforms with Vector SVG Logos, Spacing Polish, Expense Full CRUD, & Shift Reopening Workflows)
**النوع:** Feature & UI/UX / Platforms, Layout, Expenses, & Shift Lifecycle
**اللي اتعمل:**
1. حصر المنصات الـ 6 القياسية واعتماد لوجوهات فيكتور رسمية:
   - تحديث `src/services/lookups.ts` و `src/lib/visualTokens.ts` لضبط المنصات الرسمية الست: `Talabat`، `InstaShop`، `Harry App`، `Elmenus`، `Facebook`، `Phone`.
   - إنشاء مكوّن لوجوهات الفيكتور `src/components/ui/platform-logo.tsx` لتوليد SVG أصيل لكل منصة مع التباين اللوني الصحيح.
   - دمج `PlatformLogo` داخل `PlatformBadge` وشاشات إنشاء الطلبات وعرضها.
2. تحسين وضبط المسافات والتنفس البصري (Spacing Polish):
   - إعادة ضبط ترويسة النظام `src/components/layout/dashboard-header.tsx`: توسيع الهيدر لارتفاع مريح `h-17`، زيادة الحشو الأفقي `px-4 sm:px-6 lg:px-8` مع أقصى عرض `max-w-[1440px]`.
   - تباعد متزن بين شعار البراند وقوائم التنقل `gap-5 lg:gap-7` ومسافات أوسع لأزرار التنقل `px-4 py-2` وفواصل واضحة لمنطقة المستخدم.
   - تحسين أبعاد وتجاوب القائمة الجانبية للشاشات المحمولة.
3. تمكين الـ Owner والـ Manager من التحكم الكامل في المصروفات (Full CRUD):
   - دعم التعديل والحذف والإضافة مع أزرار بارزة ومودال تأكيد في `src/components/expenses/expenses-client.tsx`.
   - حماية المسارات برمجياً عبر `requireApiRole("OWNER", "MANAGER")` في `src/app/api/expenses/[id]/route.ts`.
4. تمكين الـ Owner والـ Manager من إعادة فتح الشيفت وتعديل ملاحظات الإغلاق:
   - إنشاء دالة `reopenShift` في `src/services/closing.ts` تقوم بإلغاء سجل `DailyClosing` وتصفير `closedAt` مع تسجيل `AuditLog` ذرياً.
   - إنشاء دالة `updateDailyClosing` لتعديل الملاحظات وتسويات العجز مع تسجيل `AuditLog`.
   - إضافة مسار `POST /api/shifts/[id]/reopen` ومسار `PATCH /api/closing/[id]`.
   - إنشاء نافذة `ReopenShiftDialog` ونافذة `EditClosingNotesDialog` وإدماجهما في شاشة الإغلاق اليومي.
5. الاختبارات والتحقق:
   - نجاح اختبار المنصات `scripts/test-platforms.ts`.
   - نجاح اختبار المصروفات `scripts/test-expenses-crud.ts`.
   - نجاح اختبار إعادة فتح الشيفت `scripts/test-shift-reopen.ts`.
   - اجتياز جميع فحوصات الـ E2E الـ 179/179 بنسبة 100%.
   - اجتياز `npm run typecheck` و `npm run lint` بنجاح تام 0 أخطاء و 0 تحذيرات.
   - اجتياز بناء الإنتاج الكامل `npm run build` لـ 35 مساراً.
**السبب:** تلبية الملاحظات الأربعة المباشرة للعميل لدعم تطبيقات التوصيل الستة الفعلية، وتناسق المسافات، ومنح صلاحيات التعديل والحذف وإعادة فتح الشيفتات (Directives §0, §1, §2).
**الملفات المتأثرة:** `src/lib/visualTokens.ts`, `src/services/lookups.ts`, `src/components/ui/platform-logo.tsx`, `src/components/ui/platform-badge.tsx`, `src/components/layout/dashboard-header.tsx`, `src/services/closing.ts`, `src/app/api/shifts/[id]/reopen/route.ts`, `src/app/api/closing/[id]/route.ts`, `src/components/closing/reopen-shift-dialog.tsx`, `src/components/closing/edit-closing-notes-dialog.tsx`, `src/components/closing/closing-details-modal.tsx`, `src/components/closing/closing-history-table.tsx`, `src/components/closing/closing-client.tsx`, `src/messages/ar.json`, `src/messages/en.json`, `PROJECT_LOG.md`
**تأثير على أجزاء تانية:** استقرار كامل لعمليات الورديات والمصروفات والمنصات وتحديث كامل للتوثيق الداخلي.

---

## [2026-08-27] المرحلة 8 (Milestone 4) — لوحة المطبخ الحية، نظام كانبان الطلبات، محول طرق العرض، ومؤقتات التحضير مع تنبيهات التأخير (Live Kitchen Kanban Board, Orders View Switcher, & Prep Timers with Delay Alerts)
**النوع:** Feature / Live Kitchen Kanban & Prep Timer
**اللي اتعمل:**
1. إنشاء خطاف ومكوّن مؤقت التحضير الحي `src/hooks/use-prep-timer.ts` و`src/components/orders/prep-timer-badge.tsx`:
   - حساب الوقت المنقضي الفعلي بالأمتار الثوانية والدقائق بتحديث حي كل ثانية وبشكل متوافق تمامًا مع بيئة العرض المزدوج وتجنب ومضات الهيدريشن.
   - تفعيل وضع الحرجية `isCritical = true` وشارة التأخير الحمراء النابضة (`animate-pulse` و`animate-ping`) مع أيقونة الشعلة عند تجاوز الطلب 15 دقيقة (>= 900 ثانية) في مراحل التحضير (`PREPARING` / `NEW` / `CONFIRMED`).
   - عرض الوقت بصيغة رقمية أحادية العرض `tabular-nums font-mono` (`MM:SS`) مع دعم أحجام مختلفة وأنماط هادئة وتحذيرية.
2. إنشاء لوحة المطبخ الحية الخماسية `src/components/orders/kitchen-kanban.tsx`:
   - 5 أعمدة تفاعلية لمراحل تدفق الطلبات في المطبخ:
     1. `جديد ومؤكد` (`NEW` / `CONFIRMED`)
     2. `قيد التحضير` (`PREPARING`) — مزود بـ `PrepTimerBadge` البارزة وتنبيهات التأخير المتوهجة.
     3. `جاهز للتسليم` (`READY`)
     4. `في الطريق` (`OUT_FOR_DELIVERY`) — يعرض المندوب المكلف ومنطقة التوصيل وزر تعيين الطيار السريع.
     5. `تم التسليم` (`DELIVERED`)
   - بطاقات الطلبات داخل الأعمدة:
     - الترويسة: رقم الطلب الأحادي العرض، شارة البراند بالكانجي، شارة المنصة، ومؤقت التحضير الحي.
     - جسم البطاقة: اسم وهاتف العميل، ملخص كميات وأسماء الأصناف، شريط تنبيهات الحساسية وملاحظات المطبخ، ومنطقة التوصيل.
     - التذييل: الإجمالي المالي مع طريقة الدفع وشارة المندوب والخصومات المعلقة.
     - إجراءات النقرة الواحدة للتقدم بالحالة (1-click State Advancement) وفقًا لـ `orderStateMachine.ts` مع استدعاء تلقائي لنافذة تعيين الطيار `AssignDriverDialog` عند الانتقال إلى `OUT_FOR_DELIVERY`.
     - أزرار سريعة لإلغاء الطلب `CancelDialog` وعرض التفاصيل `OrderDetailsModal`.
3. ترقية شاشة الطلبات وإضافة محول طرق العرض `src/components/orders/orders-table.tsx`:
   - إضافة محول العرض الثنائي في الشريط العلوي `[ Table View ⊞ ]` ⟷ `[ Kitchen Kanban ▤ ]`.
   - الاحتفاظ الكامل بكافة خيارات البحث والتصفية (البراند، المنصة، التاريخ، البحث النصي، والتبويبات) ومشاركتها بسلاسة عبر كلا العرضين.
   - إدماج `PrepTimerBadge` الحية في جدول الطلبات وبطاقات الموبايل.
4. تحديث ملفات الترجمة `src/messages/ar.json` و`src/messages/en.json` بإضافة فضاءات أسماء `viewSwitcher`، `prepTimer`، و`kanban`.
5. اجتياز الفحص المكتبي الصارم لـ TypeScript (`npm run typecheck`) بدون أي أخطاء.
6. اجتياز الفحص النحوي (`npm run lint`) بنجاح تام 0 أخطاء و 0 تحذيرات.
**السبب:** تنفيذ متطلبات Milestone 4 (R4: Features 10, 11, 12) لتمكين طاقم المطبخ والإدارة من المتابعة الحية للطلبات والتحكم السريع في حالاتها ومراقبة أوقات وتأخيرات التحضير (ENGINEERING_DIRECTIVES.md §0, §2).
**الملفات المتأثرة:** `src/hooks/use-prep-timer.ts`, `src/components/orders/prep-timer-badge.tsx`, `src/components/orders/kitchen-kanban.tsx`, `src/components/orders/orders-table.tsx`, `src/messages/ar.json`, `src/messages/en.json`, `PROJECT_LOG.md`
**تأثير على أجزاء تانية:** اكتمال Milestone 4 بنجاح وجاهزية النظام لتنفيذ Milestone 5 (حزمة الاختبارات الشاملة والتثبت النهائي).

---

## [2026-08-27] المرحلة 8 (Milestone 3) — شاشة نقطة البيع السريعة، محاكاة الإيصال الحراري POS، بطاقات الدفع المريحة باللمس، وشارات ولاء العملاء (Fast POS Order Creation Screen, Receipt Ticket Preview, Touch Payment Selectors, & Customer Loyalty Badges)
**النوع:** Feature / POS UI & Ergonomics
**اللي اتعمل:**
1. إنشاء مكوّن محاكاة الإيصال الحراري POS الأصيل `src/components/orders/receipt-ticket-preview.tsx`:
   - تصميم تذكرة إيصال حراري ياباني أصيل مع حواف مقطوعة ومشرشرة أعلى وأسفل (Jagged sawtooth tear borders).
   - ترويسة متكاملة بهوية البراند والكانجي وشعار المطبخ السحابي وشارة المنصة الموحدة ورقم الأوردر والتاريخ والوقت والكاشير.
   - قسم بيانات العميل مع شارة مستوى ولاء العميل `LoyaltyTierBadge` المحتسبة تلقائيًا بناءً على إجمالي طلباته السابقة، والعنوان ومنطقة وطيار التوصيل.
   - جدول بنود الطلب مع الكميات، الأسماء، سعر الوحدة، والإجمالي لكل صنف بخط رقمي أحادي العرض `font-mono tabular-nums`.
   - التفصيل المالي الدقيق: المجموع الفرعي، رسوم التوصيل، الخصم المطبق مع سببه، والإجمالي الكلي المميز ببرواز عريض وخط عريض `tabular-nums`.
   - مؤشر طريقة الدفع البصري (كاش، فيزا، أونلاين) وملاحظات المطبخ.
   - تذييل ياباني أصيل ("毎度ありがとうございます / شكراً لاختياركم سوشي دارك كيتشن 🍣") مع محاكاة باركود الفاتورة الإلكترونية.
   - شريط أدوات تحكم تفاعلي مع إجراء "طباعة الإيصال" المجهز لطابعات 80mm وإجراء "نسخ نص الإيصال" بصيغة ASCII إلى الحافظة مع إشعار Toast.
2. إنشاء مكوّن شارات مستويات ولاء العملاء `src/components/ui/loyalty-badge.tsx`:
   - مكوّن UI موحد يعتمد على `getLoyaltyTier(totalOrders)` من `src/lib/visualTokens.ts` لتمييز (ضيف جديد 🆕، عميل دائم 🍣، عميل ذهبي VIP 👑، أسطورة بلاتيني 💎) مع أيقونات ملونة ودعم الأحجام والأنماط وعداد الطلبات السابقة باللغتين العربية والإنجليزية.
3. ترقية وتطوير نموذج إنشاء الطلب السريع `src/components/orders/order-form.tsx`:
   - إدماج `ReceiptTicketPreview` داخل نظام التبويب التفاعلي بالعمود الأيمن للـ POS للتبديل بين سلة الطلبات ومعاينة الإيصال الحراري الحي في الوقت الفعلي.
   - بطاقات اختيار طريقة الدفع المريحة للمس (Touch-Optimized Payment Selector Cards) بارتفاع مريح وأهداف لمسية >= 44x44px مع حدود لونية نشطة وحلقات تركيز وإشعارات تحقق ونصوص توضيحية.
   - دمج شارة الولاء `LoyaltyTierBadge` في حقل البحث السريع بالهاتف، وفي قائمة الاقتراحات التلقائية لكل عميل، وللعملاء الجدد والمسجلين.
   - تعميم التنسيق الرقمي المحكم `font-mono` و`tabular-nums` على كافة الأسعار والإجماليات والكميات وحقول الخصم والعملة.
   - ترقية نافذة نجاح إنشاء الأوردر لعرض الإيصال الحراري للطلب المنشأ مباشرة مع خيارات الطباعة والنسخ والبدء في طلب جديد.
4. تحديث ملفات الترجمة `src/messages/ar.json` و`src/messages/en.json` بإضافة فضاءات أسماء `receipt`، `loyalty`، وتوصيفات طرق الدفع.
5. اجتياز الفحص المكتبي الصارم لـ TypeScript (`npm run typecheck`) بدون أي أخطاء.
6. اجتياز الفحص النحوي (`npm run lint`) بنجاح تام 0 أخطاء و 0 تحذيرات.
7. اجتياز بناء الإنتاج الكامل بنجاح فائق (`npm run build`) وتوليد كافة المسارات والصفحات.
**السبب:** تنفيذ متطلبات Milestone 3 (R3: Features 7, 8, 9) لتمكين الكاشير من إنشاء الطلبات بسرعة فائقة ولمسات مريحة ومعاينة وطباعة إيصال الـ POS بدقة عالية (ENGINEERING_DIRECTIVES.md §0, §2).
**الملفات المتأثرة:** `src/components/orders/receipt-ticket-preview.tsx`, `src/components/ui/loyalty-badge.tsx`, `src/components/orders/order-form.tsx`, `src/messages/ar.json`, `src/messages/en.json`, `PROJECT_LOG.md`
**تأثير على أجزاء تانية:** اكتمال Milestone 3 بنجاح وجاهزية النظام لتنفيذ Milestone 4 (لوحة الكانبان الحية للمطبخ، مؤقتات التحضير، وشارات التنبيه النابضة).

---

## [2026-08-27] المرحلة 8 (Milestone 2) — الهويات البصرية الموحدة للبراندات الأربعة والمنصات الخمسة ومستويات الولاء (Brand & Platform Visual Signatures & Badges)
**النوع:** Feature / Visual Design System & Badges
**اللي اتعمل:**
1. إنشاء المصدر الموحد للرموز البصرية `src/lib/visualTokens.ts`:
   - تعريف واجهات الأنواع `BrandVisualToken`, `PlatformVisualToken`, `LoyaltyTierInfo`, و`LoyaltyTier`.
   - تعريف الرموز البصرية للبراندات الأربعة (Flower Sakura Pink وكانجي 花، Mastery Artisan Gold وكانجي 匠، Niwa Matcha Emerald وكانجي 庭، Tobiko Coral Orange وكانجي 魚子) بالإضافة للرمز الافتراضي السحابي وكانجي 鮨.
   - تعريف الرموز البصرية لمنصات التوصيل الخمسة (Talabat Orange `#ff5a00`، elmenus Crimson `#e21b1b`، InstaShop Teal `#00a699`، HarryApp Indigo `#4f46e5`، Phone Sky Blue `#0284c7`) والرمز الافتراضي للطلبات المباشرة.
   - دوال التمييز والتحويل الذكية `getBrandToken` و`getPlatformToken` مع دعم المطابقة غير الحساسة لحالة الأحرف والمطابقة الجزئية باللغتين العربية والإنجليزية ومعالجة الفراغات والقيم الفارغة.
   - دالة احتساب مستويات ولاء العملاء `getLoyaltyTier` للتمييز الفوري (ضيف جديد، عميل دائم، عميل ذهبي VIP، وأسطورة بلاتيني) مع معالجة الحالات الحدية والسالبة.
2. إنشاء مكوّن الشارة الموحدة للبراند `src/components/ui/brand-badge.tsx`:
   - يعرض كبسولة ملونة بهوية البراند مع كانجي ياباني أصيل واسم البراند ودعم كامل للأحجام (`sm`, `md`, `lg`) والأنماط (`subtle`, `solid`, `outline`).
3. إنشاء مكوّن الشارة الموحدة للمنصة `src/components/ui/platform-badge.tsx`:
   - يعرض كبسولة المنصة مع نقطة مؤشر ملونة بألوان المنصة الرسمية ودعم الأحجام والأنماط.
4. دمج الشارات البصرية في واجهات النظام:
   - `src/components/orders/orders-table.tsx`: استبدال النصوص والشارات العادية بـ `BrandBadge` و`PlatformBadge` في كل من جدول سطح المكتب وبطاقات الموبايل.
   - `src/components/orders/order-details-modal.tsx`: ترقية ترويسة نافذة تفاصيل الطلب بشارات البراند والمنصة الموحدة.
   - `src/components/orders/order-form.tsx`: ترقية أزرار اختيار البراند بحروف الكانجي وتأثيرات الإحاطة اللونية النشطة، وترقية قائمة اختيار المنصات بـ `PlatformBadge`.
5. تحديث `tests/helpers/visual-token-oracle.ts` لإعادة التصدير من `src/lib/visualTokens.ts` كـ Single Source of Truth.
6. اجتياز الفحص المكتبي الصارم لـ TypeScript (`npm run typecheck`) بدون أي أخطاء.
7. اجتياز الفحص النحوي (`npm run lint`) بنجاح تام 0 أخطاء و 0 تحذيرات.
**السبب:** تنفيذ متطلبات Milestone 2 (R2: Features 5 & 6) لتمكين الكاشير وطاقم المطبخ من التمييز البصري الفوري للطلبات بين البراندات والمنصات (ENGINEERING_DIRECTIVES.md §0, §2).
**الملفات المتأثرة:** `src/lib/visualTokens.ts`, `src/components/ui/brand-badge.tsx`, `src/components/ui/platform-badge.tsx`, `src/components/orders/orders-table.tsx`, `src/components/orders/order-details-modal.tsx`, `src/components/orders/order-form.tsx`, `tests/helpers/visual-token-oracle.ts`, `scripts/verify-challenger-m1.ts`, `tests/stress/m1-adversarial.test.ts`, `PROJECT_LOG.md`
**تأثير على أجزاء تانية:** اكتمال Milestone 2 بنجاح وجاهزية النظام لتنفيذ Milestone 3 (معاينة إيصال POS، بطاقات الدفع، وشارات الولاء).

---

## [2026-08-26] المرحلة 8 (Milestone 1) — شريط التنقل الحديث، هوية مطبخ السوشي السحابي، سمة المطبخ الليلي عالي التباين، وبيئة اللمس المريحة
**النوع:** Feature / UI & Theme System
**اللي اتعمل:**
1. إنشاء مكوّن شريط التنقل الرئيسي للعميل `src/components/layout/dashboard-header.tsx`:
   - شعار وهوية المطبخ السحابي للسوشي (4 براندات) مع أيقونة الشعلة المتوهجة.
   - أزرار التنقل التفاعلية بالأقراص المميزة للراوت النشط (Active-route pills) باستخدام `usePathname()` من `@/i18n/navigation`.
   - زر إجراء سريع دائم عالي الوضوح "+ أوردر جديد" (`+ New Order`) يربط مباشرة بـ `/orders/new` عبر كافة شاشات لوحة التحكم.
   - فلترة روابط التنقل حسب دور المستخدم (الكاشير يرى الأوردرات، المصاريف، الإغلاق؛ والمدير والمالك يريان أيضًا المنيو والتوصيل).
   - قسم الملف الشخصي للمستخدم وشارة الدور الملونة (Owner: ذهبي، Manager: بنفسجي، Cashier: زمردي).
   - درج متجاوب للشاشات الصغيرة والمتوسطة (Mobile/Tablet Drawer) لسهولة الاستخدام والوصول لكافة الوظائف.
2. بناء نظام السمات متعدد الأنماط:
   - إنشاء `src/components/theme-provider.tsx` مغلفًا لـ `next-themes` وداعمًا للأنماط (`light`, `dark`, `kitchen`).
   - إنشاء `src/components/theme-switcher.tsx` مع قائمة تفاعلية وأيقونات (شمس للفاتح، قمر للداكن، شعلة لشيفت المطبخ، وشاشة للنظام) مع توافق كامل للغات RTL/LTR.
   - تحديث `src/app/globals.css` بتعريف متغيرات ومحددات سمة المطبخ الليلي عالي التباين `.kitchen` (خلفية سبجية عميقة `oklch(0.08 0.015 250)`، نص أبيض فائق التباين `oklch(0.99 0 0)`، ولون توهج عنبري سوشي عالي التشبع `oklch(0.72 0.22 45)`، وتحديث `@custom-variant dark (&:is(.dark *, .kitchen *))`).
   - إضافة `suppressHydrationWarning` و`<ThemeProvider>` في `src/app/[locale]/layout.tsx`.
3. ترقية مكوّن الأزرار `src/components/ui/button.tsx` بإضافة النمط المريح لنقاط البيع وشاشات اللمس `size="touch"` بأبعاد >= 44x44px (`min-h-11 min-w-11 px-5 text-base`).
4. ترقية ملفات الترجمة `src/messages/ar.json` و`src/messages/en.json` بإضافة فضاء أسماء `theme` ومفاتيح نصوص التنقل والوسم والنداء السريع.
5. اجتياز الفحص المكتبي الصارم لـ TypeScript (`npm run typecheck`) بدون أي أخطاء.
6. اجتياز الفحص النحوي (`npm run lint`) بنجاح تام 0 أخطاء و 0 تحذيرات.
7. اجتياز بناء الإنتاج الكامل بنجاح فائق (`npm run build`) وتوليد 35 صفحة ومسار API.
**السبب:** تنفيذ متطلبات Milestone 1 (R1, R5, R6) وتوفير تجربة مستخدم عصرية ومحكمة لشاشات المطبخ الليلي والـ POS (ENGINEERING_DIRECTIVES.md §0, §2).
**الملفات المتأثرة:** `src/components/theme-provider.tsx`, `src/components/theme-switcher.tsx`, `src/components/layout/dashboard-header.tsx`, `src/app/globals.css`, `src/app/[locale]/layout.tsx`, `src/app/[locale]/(dashboard)/layout.tsx`, `src/components/ui/button.tsx`, `src/components/language-switcher.tsx`, `src/messages/ar.json`, `src/messages/en.json`, `PROJECT_LOG.md`
**تأثير على أجزاء تانية:** اكتمال Milestone 1 وجاهزية النظام لتطبيق Milestone 2 (الهويات البصرية للبراندات والمنصات).

## [2026-08-26] المرحلة 7 — اكتمال وبوابة التحقق المؤتمتة لنظام إدارة الشيفتات والإغلاق اليومي ومطابقة الخزينة (Phase 7 Shift Closing Subsystem Verification & Completion)
**النوع:** Verification / Milestone Completion
**اللي اتعمل:**
1. إنشاء سكريبت التحقق والمحاكاة الشامل لنظام الشيفتات والإغلاق اليومي `scripts/verify-phase7.ts`:
   - التحقق من بيانات التبعيات (Cashier, Brand, Products, Platform, Delivery Zones, Driver, Expense Types) وتجهيز بيئة الاختبار المعزولة.
   - التحقق من فتح الشيفت للكاشير وإنشاء سجل `Shift` وتوثيق سجل المراقبة `AuditLog` من نوع `CREATE`.
   - التحقق من حارس منع تكرار الشيفت المفتوح لنفس الكاشير برمي خطأ `SHIFT_ALREADY_OPEN`.
   - محاكاة تسجيل طلبات الشيفت:
     - طلب كاش: 2 منتج (200 ج) + رسوم توصيل منطقة 30 ج = 230 ج.
     - طلب فيزا: 1 منتج (100 ج) + رسوم توصيل منطقة 20 ج = 120 ج.
     - طلب كاش ملغي: 1 منتج (50 ج) وتم إلغاؤه بنجاح.
   - محاكاة تسجيل مصروفات الشيفت:
     - مصروف 1: "مشروبات" بقيمة 40 ج.
     - مصروف 2: "أدوات نظافة" بقيمة 30 ج.
   - التحقق من المعاينة المالية الحية للشيفت `getShiftPreview`:
     - إجمالي الطلبات = 3، الملغاة = 1، النشطة = 2.
     - إجمالي الكاش = 230 ج (الطلب 1 فقط).
     - إجمالي الفيزا = 120 ج (الطلب 2).
     - إجمالي رسوم التوصيل = 50 ج (30 + 20).
     - إجمالي المصروفات = 70 ج (40 + 30).
     - صافي الكاش في الدرج = 160 ج (230 - 70).
   - التحقق من إغلاق الشيفت مع الملاحظات ("تم مطابقة الخزنة ولا يوجد عجز")، تحديث `closedAt`، إنشاء سجل `DailyClosing` بمطابقة كاملة للقيم، وتوثيق سجل المراقبة `AuditLog` من نوع `CREATE`.
   - التحقق من الاستعلامات التاريخية `listDailyClosings` و`getDailyClosingById`.
   - تنظيف بيانات الاختبار المعزولة تلقائيًا.
2. تشغيل واجتياز اختبار التحقق الشامل `npm run verify:phase7` بنسبة 100% (8/8 خطوات).
3. اجتياز الفحص المكتبي الصارم لـ TypeScript (`npm run typecheck`) بدون أي أخطاء.
4. اجتياز الفحص النحوي (`npm run lint`) بدون أي أخطاء أو تحذيرات.
5. اجتياز بناء الإنتاج الكامل بنجاح فائق (`npm run build`) وتوليد 35 صفحة ومسار API ثابتة وديناميكية.
**السبب:** التحقق الشامل والأوتوماتيكي من صحة تكامل محرك الحسابات المالية، وطبقة الخدمات الذرية، والـ AuditLog، وتخزين لقطات الإغلاق اليومي المجمدة (ENGINEERING_DIRECTIVES.md §0, §2, §3, SRS §FR-CLOSE, USE_CASES UC-10).
**الملفات المتأثرة:** `scripts/verify-phase7.ts`, `package.json`, `docs/plans/2026-08-26-phase7-closing-plan.md`, `PROJECT_LOG.md`
**تأثير على أجزاء تانية:** اكتمال المرحلة 7 بالكامل بنجاح 100%، وجاهزية النظام للانتقال إلى المرحلة التالية.

## [2026-08-26] المرحلة 7 — واجهات إدارة الشيفتات والإغلاق اليومي ومطابقة الخزينة (Phase 7 Shift Management & Daily Closing UI)
**النوع:** Feature / UI & Dashboard
**اللي اتعمل:**
1. إنشاء شاشات ومكونات إدارة الشيفتات والإغلاق اليومي في `src/components/closing/` وصفحة `/closing`:
   - `OpenShiftCard`: بطاقة تفاعلية لحالة عدم وجود شيفت مفتوح للكاشير، تعرض اسم الكاشير وزر فتح شيفت جديد متصل بـ `POST /api/shifts/open` مع التغذية الراجعة التلقائية.
   - `ActiveShiftSummary`: شاشة مطابقة الخزينة الحية والتفصيل المالي متضمنة:
     - شريط حالة الشيفت النشط مع مؤقت حي لمدة الشيفت وزر التحديث والطباعة.
     - بطاقة المطابقة الكبرى: "صافي الكاش للتسليم (الخزينة)" و"إجمالي الكاش في الدرج".
     - بطاقات تفصيل الدفع: الفيزا، الأونلاين، رسوم التوصيل المحصلة، ومصروفات الشيفت.
     - ملخص أعداد الطلبات (الإجمالي، الناجحة، الملغاة).
     - تفصيل قوائم الطلبات والمصروفات المسجلة خلال الشيفت.
     - حوار تأكيد إغلاق الشيفت النهائي مع حقل إدخال ملاحظات وتبرير الفروقات المالية متصل بـ `POST /api/shifts/[id]/close`.
   - `ClosingHistoryTable`: جدول تاريخي للإغلاقات السابقة مع فلاتر سريعة للفترات، بحث باسم الكاشير، وبطاقات عرض مخصصة للهواتف مع دعم الترقيم والعد الإجمالي.
   - `ClosingDetailsModal`: نافذة منبثقة تفاعلية تعرض تقرير لقطة معتمدة ومجمدة للإغلاق اليومي والمطابقة المالية مع إمكانية الطباعة.
   - `ClosingClient`: مكوّن إدارة التبويبات المتجاوب للتبديل السلس بين الشيفت الحالي وسجل الإغلاقات.
   - صفحة `src/app/[locale]/(dashboard)/closing/page.tsx`: Server Component محمي بـ `requirePageUser()` مع التحميل المسبق للشيفت المفتوح والمعاينة وسجلات الإغلاق السابقة.
2. تحديث ملفات الترجمة `src/messages/ar.json` و`src/messages/en.json` بنطاق الترجمة الكامل `closing`.
3. تحديث شريط التنقل في `src/app/[locale]/(dashboard)/layout.tsx` لإضافة رابط `/closing`.
4. اجتياز الفحص المكتبي الصارم لـ TypeScript (`npm run typecheck`) والـ Linting (`npm run lint`) بنجاح تام 100%.
**السبب:** تمكين الكاشير والمديرين من متابعة الخزينة النقدية اللحظية، فتح وإغلاق الشيفتات، وتسجيل الإغلاقات اليومية وأرشفتها بسهولة وموثوقية (ENGINEERING_DIRECTIVES.md §2, §3, SRS §FR-CLOSE, USE_CASES UC-10).
**الملفات المتأثرة:** `src/components/closing/open-shift-card.tsx`, `src/components/closing/active-shift-summary.tsx`, `src/components/closing/closing-details-modal.tsx`, `src/components/closing/closing-history-table.tsx`, `src/components/closing/closing-client.tsx`, `src/app/[locale]/(dashboard)/closing/page.tsx`, `src/app/[locale]/(dashboard)/layout.tsx`, `src/messages/ar.json`, `src/messages/en.json`, `src/services/closing.ts`, `docs/plans/2026-08-26-phase7-closing-plan.md`, `PROJECT_LOG.md`
**تأثير على أجزاء تانية:** اكتمال واجهات الشيفت والإغلاق اليومي، والانتقال لبوابة التحقق الآلية الشاملة للمرحلة 7 (Task 5: Automated Verification Gate).

## [2026-08-26] المرحلة 7 — مسارات الـ API المحمية لإدارة الشيفتات والإغلاق اليومي (Phase 7 Shift & Daily Closing API Routes)
**النوع:** Feature / API Routes
**اللي اتعمل:**
1. إنشاء وتأمين مسارات الـ API المحمية للشيفتات والإغلاق اليومي بالكامل تحت الحارس الصارم للأدوار `requireApiRole("OWNER", "MANAGER", "CASHIER")` والمعالجة الموحدة للأخطاء `wrapApi`:
   - `GET /api/shifts/current`: استرجاع بيانات الشيفت المفتوح حاليًا للكاشير (`cashierId` من query أو التلقائي `user.id`).
   - `POST /api/shifts/open`: فتح شيفت جديد للكاشير والتحقق من صحة المعرف عبر Zod والرد بـ 201 `{ shift }`.
   - `GET /api/shifts/[id]/preview`: استرجاع المعاينة المالية الحية للشيفت المفتوح أو المغلق متضمنة ملخص المبيعات، المصروفات، وأرصدة الدفع وصافي النقدية `{ shift, ordersCount, expensesCount, summary, orders, expenses }`.
   - `POST /api/shifts/[id]/close`: إغلاق الشيفت وتسجيل الإغلاق اليومي `DailyClosing` مع التحقق من الملاحظات الاختيارية عبر Zod `closeShiftSchema` والرد بـ 200 `{ shift, closing }`.
   - `GET /api/closing`: استرجاع وتصفية سجلات الإغلاق اليومي التاريخية عبر معايير الفلترة (`startDate`, `endDate`, `date`, `cashierId`, `limit`, `offset`) والرد بـ `{ closings, totalCount }`.
   - `GET /api/closing/[id]`: استرجاع تفاصيل سجل إغلاق محدد بالـ ID أو الرد بـ 404 في حال عدم وجوده.
2. تحديث `src/lib/api.ts` لمعالجة أخطاء الشيفتات المسبوقة بـ `SHIFT_` وتحويلها لردود HTTP 400 دلالية منسقة.
3. إنشاء سكريبت التحقق والاختبار للمخططات وقواعد التحقق `scripts/test-closing-api-schemas.ts`.
4. اجتياز الفحص المكتبي الصارم لـ TypeScript (`npm run typecheck`) والـ Linting (`npm run lint`) بنجاح تام 100%.
**السبب:** توفير واجهات RESTful API مؤمنة وقوية وذات معايير تدقيق وتدقيق موحد للأخطاء لدعم شاشات كاشير الورديات والإغلاق اليومي وتقارير المالك (ENGINEERING_DIRECTIVES.md §2, §3, SRS §FR-CLOSE, USE_CASES UC-10).
**الملفات المتأثرة:** `src/app/api/shifts/current/route.ts`, `src/app/api/shifts/open/route.ts`, `src/app/api/shifts/[id]/preview/route.ts`, `src/app/api/shifts/[id]/close/route.ts`, `src/app/api/closing/route.ts`, `src/app/api/closing/[id]/route.ts`, `src/lib/api.ts`, `scripts/test-closing-api-schemas.ts`, `docs/plans/2026-08-26-phase7-closing-plan.md`, `PROJECT_LOG.md`
**تأثير على أجزاء تانية:** جاهزية مسارات الـ API لربط وبناء واجهات المستخدم للشاشات وإغلاق الخزينة (Task 4: Daily Closing UI).

## [2026-08-26] المرحلة 7 — طبقة خدمات إدارة الشيفتات والإغلاق اليومي الذرية (Phase 7 Shift & Daily Closing Service Layer)
**النوع:** Feature / Service Layer
**اللي اتعمل:**
1. إنشاء طبقة خدمات إدارة الشيفتات والإغلاق اليومي `src/services/closing.ts`:
   - `getCurrentOpenShift(cashierId)`: استرجاع الشيفت المفتوح حاليًا للكاشير المحدد إن وُجد.
   - `openShift(cashierId)`: فتح شيفت جديد مع التحقق من عدم وجود شيفت مفتوح مسبقًا لمنع التكرار (`SHIFT_ALREADY_OPEN`) وتوثيق الـ `AuditLog` لنوع `Shift` كـ `CREATE` داخل transaction ذرّية.
   - `getShiftPreview(shiftId)`: جلب المعاينة المالية الحية للشيفت (الطلبات والمصروفات المحصلة خلال فترة الشيفت) واستدعاء `calculateShiftSummary` لحساب الإحصائيات وصافي الكاش اللحظي.
   - `closeShift(userId, shiftId, notes)`: التحقق من وجود الشيفت وعدم إغلاقه مسبقًا، حصر كافة المعاملات المالية، تحديث توقيت إغلاق الشيفت `closedAt`، وإنشاء سجل الإغلاق اليومي `DailyClosing` مع توثيق سجل المراقبة `AuditLog` لنوع `DailyClosing` كـ `CREATE` بالكامل داخل `prisma.$transaction`.
   - `listDailyClosings(filters)`: استرجاع وسجل التصفية للإغلاقات السابقة بالتاريخ والكاشير مع العد الإجمالي والترتيب الزمني التنازلي.
   - `getDailyClosingById(closingId)`: استرجاع تفاصيل إغلاق محدد مع بيانات الكاشير والشيفت.
2. إنشاء سكريبت الاختبارات والتكامل الشامل `scripts/test-closing-service.ts`:
   - تغطية التحقق من صحة المدخلات والحراس ضد المعاملات غير الصالحة.
   - تغطية دورة حياة فتح الشيفت والتحقق من منع فتح أكثر من شيفت نشط لنفس الكاشير.
   - محاكاة تسجيل طلبات نقدية، إلكترونية، وملغية ومصروفات تشغيلية أثناء الشيفت ومطابقة المعاينة الحية.
   - محاكاة إغلاق الشيفت الذري وإنشاء سجل الإغلاق اليومي وتوثيق الـ `AuditLog`.
   - اختبار الاستعلام والفلترة على سجل الإغلاقات التاريخية.
**السبب:** توفير Single Source of Truth متكامل لإدارة الورديات والإغلاق اليومي ومطابقة الخزينة النقدية بما يضمن الحسابات الذرية والتوثيق الرقابي التام (ENGINEERING_DIRECTIVES.md §2, §3, SRS §FR-CLOSE, USE_CASES UC-10).
**الملفات المتأثرة:** `src/services/closing.ts`, `scripts/test-closing-service.ts`, `docs/plans/2026-08-26-phase7-closing-plan.md`, `PROJECT_LOG.md`
**تأثير على أجزاء تانية:** جاهزية طبقة الخدمات لبناء مسارات الـ API المحمية للشيفتات والإغلاق (Task 3: Shift & Closing API Routes).

## [2026-08-26] المرحلة 7 — محرك الحسابات المالية المجردة للشيفتات والإغلاق اليومي (Phase 7 Pure Shift & Daily Closing Engine)
**النوع:** Feature / Pure Logic Engine
**اللي اتعمل:**
1. إنشاء محرك الحسابات المالية المجرد `src/lib/closing.ts`:
   - تعريف واجهات البيانات: `OrderSummaryItem`, `ExpenseSummaryItem`, `ShiftFinancialSummary`, `DecimalLike`.
   - دالة `calculateShiftSummary(orders, expenses)` لحساب الإحصائيات والمجاميع المالية:
     - أعداد الطلبات: `totalOrders` (كافة الطلبات)، `cancelledOrders` (الطلبات الملغية)، `activeOrders` (الطلبات النشطة والمسلمة).
     - تفصيل المبيعات حسب طريقة الدفع للطلبات غير الملغية: `totalCash`, `totalVisa`, `totalOnline` بدقة واحتساب (المجموع الفرعي - الخصم + رسوم التوصيل).
     - إجمالي رسوم التوصيل المحصلة: `totalDeliveryFees` للطلبات النشطة.
     - إجمالي المصروفات التشغيلية: `totalExpenses` كحاصل ضرب (الكمية × القيمة).
     - صافي الكاش في الدرج: `netCash = totalCash - totalExpenses` مع دعم القيم السالبة إن زادت المصاريف عن الكاش.
   - دوال مساعدة لمعالجة دقة الفاصلة العائمة `roundCurrency` وتحويل كائنات `Prisma.Decimal` والمدخلات النصية `toNumber`.
2. إنشاء سكريبت الاختبارات الوحدوية الشامل `scripts/test-closing-logic.ts` وتغطية 7 سيناريوهات حاسمة (المدخلات الفارغة، توزيع طرق الدفع، استبعاد الطلبات الملغية، تجميع المصروفات، حالات صافي الكاش، الدقة الرقمية مع Prisma Decimal).
3. اجتياز كافة الاختبارات الوحدوية بنسبة 100% (7/7).
4. اجتياز الفحص المكتبي الصارم لـ TypeScript (`npm run typecheck`) والـ Linting (`npm run lint`).
**السبب:** بناء النواة الحسابية الخالصة والمجردة لإغلاق الشيفتات ومطابقة الخزينة وحظر أي منطق أعمال في واجهات المستخدم (ENGINEERING_DIRECTIVES.md §2, SRS §FR-CLOSE, USE_CASES UC-10).
**الملفات المتأثرة:** `src/lib/closing.ts`, `scripts/test-closing-logic.ts`, `docs/plans/2026-08-26-phase7-closing-plan.md`, `PROJECT_LOG.md`
**تأثير على أجزاء تانية:** جاهزية المحرك الحسابي لبناء طبقة خدمات الشيفتات والإغلاق اليومي الذرية مع الـ AuditLog (Task 2: Shift & Closing Service Layer).

## [2026-08-26] المرحلة 6 — اكتمال وبوابة التحقق المؤتمتة لنظام إدارة وتسجيل وتتبع المصروفات (Phase 6 Expense Subsystem Verification & Completion)
**النوع:** Verification / Milestone Completion
**اللي اتعمل:**
1. إنشاء سكريبت التحقق والمحاكاة الشامل لدورة حياة المصروفات `scripts/verify-phase6.ts`:
   - التحقق من بيانات المستخدمين (Owner, Cashier) وتجهيز بيئة الاختبار المعزولة.
   - التحقق من بذر والتحقق من الفئات العشرين القياسية المسبقة (`DEFAULT_EXPENSE_TYPES`) مع وسم `isDefault = true`.
   - قيام المالك بإنشاء نوع مصروف مخصص ("صيانة أجهزة كمبيوتر") والتحقق من `isDefault = false` وتوثيق سجل المراقبة `AuditLog` من نوع `CREATE`.
   - قيام الكاشير بتسجيل المصروف الأول (نوع "كهرباء"، وصف "فاتورة كهرباء شهر 8"، كمية 1، قيمة 1500 ج.م كـ `Decimal`) وتوثيق الـ `AuditLog` من نوع `CREATE`.
   - قيام الكاشير بتسجيل المصروف الثاني (نوع "مشروبات"، وصف "شاي وقهوة للمطبخ"، كمية 2، قيمة 120 ج.م) وتوثيق الـ `AuditLog` من نوع `CREATE`.
   - اختبار وتأكيد محرك التصفية `listExpenses` بالفلترة بالتاريخ، الفلترة بالفئة، والبحث النصي في البيان، وحساب التجميعات المالية `totalAmount` و`totalCount` بدقة 100%.
   - قيام المالك بتعديل المصروف الثاني (رفع القيمة من 120 إلى 150 ج.م) وتوثيق سجل المراقبة `AuditLog` من نوع `UPDATE` بالقيم السابقة والجديدة.
   - قيام المالك بحذف المصروف الثاني والتحقق من حذفه من قاعدة البيانات وتوثيق `AuditLog` من نوع `CANCEL`.
2. اجتياز اختبارات التحقق المؤتمتة بنسبة 100% (6/6).
3. اجتياز بوابات الجودة بالكامل:
   - `npm run typecheck` (`tsc --noEmit`): نجاح 0 أخطاء.
   - `npm run lint` (`eslint`): نجاح 0 أخطاء.
   - `npm run build` (`next build`): نجاح وبناء كافة الصفحات والراوتات الـ 30 والـ Proxy بنجاح تام.
**السبب:** إتمام المرحلة 6 وضمان كفاءة وصحة النظام الفرعي لإدارة المصروفات التشغيلية واليومية وتوثيق كل العمليات في سجل المراقبة قبل الانتقال للمرحلة التالية (SRS §FR-EXP, USE_CASES UC-12, Directives §0-5).
**الملفات المتأثرة:** `scripts/verify-phase6.ts`, `docs/plans/2026-08-26-phase6-expenses-plan.md`, `PROJECT_LOG.md`
**تأثير على أجزاء تانية:** اكتمال المرحلة 6 بنجاح تام 100% وجاهزية قاعدة الكود للمرحلة 7 (تقارير الإغلاق اليومي والشيفتات).

## [2026-08-26] المرحلة 6 — واجهة إدارة وتسجيل وتتبع المصروفات وتصنيفاتها (Phase 6 Expense Management UI)
**النوع:** Feature / UI & Dashboard
**اللي اتعمل:**
1. إضافة ترجمات مساحة أسماء المصروفات `expenses` في ملفات اللغات `src/messages/ar.json` و`src/messages/en.json` (العناوين، كروت المؤشرات، خيارات الفلاتر والتواريخ، أعمدة الجدول، شاشات الحوار، رسائل التحقق والإشعارات).
2. بناء مكون نافذة إضافة وتعديل المصروف `src/components/expenses/expense-dialog.tsx`:
   - اختيار نوع المصروف من القائمة المتاحة مع زر سريع لإضافة فئة جديدة للمديرين/المالك.
   - حقول الإدخال: البيان (الوصف)، الكمية (افتراضي 1)، القيمة النقدية (> 0)، وتاريخ المصروف (افتراضي اليوم).
   - التحقق من المدخلات عبر Zod ومعالجة الإرسال عبر `POST /api/expenses` أو `PATCH /api/expenses/[id]` مع إشعارات toast الفورية.
3. بناء مكون نافذة إنشاء نوع مصروف مخصص `src/components/expenses/expense-type-dialog.tsx`:
   - متاح للمديرين والمالك لإنشاء تصنيفات مخصصة إضافية.
   - التحقق ومعالجة الإرسال عبر `POST /api/expenses/types` وتحديث القوائم ديناميكيًا.
4. بناء مكون العميل التفاعلي لإدارة المصروفات `src/components/expenses/expenses-client.tsx`:
   - شريط التحكم العلوي وأزرار تسجيل المصروف وإضافة الأنواع والتحديث.
   - كروت المؤشرات المالية الحية (KPI Cards): إجمالي قيمة المصروفات (مُنسقة بالعملة)، عدد القيود المسجلة، ومتوسط قيمة المصروف.
   - شريط الفلاتر السريعة للفترات الزمنية (اليوم، أمس، آخر 7 أيام، هذا الشهر، كل الأوقات)، وتصنيف المصروفات، والبحث النصي في الوصف، وزر مسح الفلاتر.
   - جدول متجاوب للشاشات الكبيرة وكروت مخصصة لشاشات الموبايل تعرض التاريخ، الشارة، البيان، الكمية، القيمة، المسجل، وأزرار التعديل والحذف مع نافذة تأكيد الحذف.
5. إنشاء صفحة السيرفر `/expenses` في `src/app/[locale]/(dashboard)/expenses/page.tsx` مع حماية الصلاحيات بـ `requirePageUser()` وتمرير البيانات المبدئية للشهر الحالي.
6. إضافة رابط المصروفات `/expenses` في شريط التنقل الرئيسي `src/app/[locale]/(dashboard)/layout.tsx`.
7. اجتياز الفحص الصارم لـ TypeScript (`npm run typecheck`) والـ Linting (`npm run lint`).
**السبب:** تمكين الكاشير والمديرين والمالك من تسجيل ومتابعة كافة المصروفات التشغيلية واليومية ومراقبة المؤشرات المالية مع الحفاظ على تجربة مستخدم سريعة ومتجاوبة وتوثيق كل العمليات في سجل المراقبة (SRS §FR-EXP, USE_CASES UC-12, Directives §2, §3, §8).
**الملفات المتأثرة:** `src/messages/ar.json`, `src/messages/en.json`, `src/components/expenses/expense-dialog.tsx`, `src/components/expenses/expense-type-dialog.tsx`, `src/components/expenses/expenses-client.tsx`, `src/app/[locale]/(dashboard)/expenses/page.tsx`, `src/app/[locale]/(dashboard)/layout.tsx`, `PROJECT_LOG.md`
**تأثير على أجزاء تانية:** اكتمال واجهات المصروفات وجاهزيتها للتحقق النهائي المؤتمت للمرحلة 6 (Task 4: Automated Verification Gate).

## [2026-08-26] المرحلة 6 — راوتات الـ API لإدارة وتتبع المصروفات وأنواعها وفرض الصلاحيات (Phase 6 Expenses API Endpoints)
**النوع:** Feature / API
**اللي اتعمل:**
1. إنشاء راوت أنواع المصروفات `src/app/api/expenses/types/route.ts`:
   - `GET`: متاح لـ (`OWNER`, `MANAGER`, `CASHIER`) لجلب كافة أنواع المصروفات (`listExpenseTypes`).
   - `POST`: متاح حصرًا لـ (`OWNER`, `MANAGER`) مع رفض الكاشير بـ 403، والتحقق عبر Zod (`name: min(1).max(100)`).
2. إنشاء راوت قائمة وتسجيل المصروفات `src/app/api/expenses/route.ts`:
   - `GET`: متاح لـ (`OWNER`, `MANAGER`, `CASHIER`) لاستخراج معاملات الفلترة (`startDate`, `endDate`, `date`, `expenseTypeId`, `createdBy`, `search`, `limit`, `offset`) وجلب النتائج مع الإجمالي المالي والعدد.
   - `POST`: متاح لـ (`OWNER`, `MANAGER`, `CASHIER`) لتسجيل مصروف جديد بعد التحقق الصارم عبر Zod من `expenseTypeId` كـ UUID و`value` موجبة و`quantity` كعدد صحيح موجب و`description`.
3. إنشاء راوت تفاصيل وتعديل وحذف المصروف `src/app/api/expenses/[id]/route.ts`:
   - `GET`: متاح لـ (`OWNER`, `MANAGER`, `CASHIER`) لجلب تفاصيل مصروف محدد (`getExpenseById`) والرد بـ 404 عند عدم الوجود.
   - `PATCH`: متاح لـ (`OWNER`, `MANAGER`) فقط لتعديل بيانات المصروف بعد التحقق عبر Zod.
   - `DELETE`: متاح لـ (`OWNER`, `MANAGER`) فقط لحذف المصروف مع توثيق الـ AuditLog.
4. تغليف كافة المعالجات بـ `wrapApi` وتوحيد استجابات الأخطاء `{ code, message }` وترقية `wrapApi` في `src/lib/api.ts` لدعم أخطاء تكرار الأسماء `DUPLICATE_`.
5. إنشاء سكريبت فحص واختبار مخططات التحقق `scripts/test-expenses-api-schemas.ts`.
**السبب:** توفير واجهات برمجية آمنة ومحمية بالصلاحيات تفصل منطق الأعمال وتسمح للواجهات الأمامية بتسجيل وحصر وتعديل المصروفات والأنواع بسلاسة (SRS §FR-EXP, USE_CASES UC-12, Directives §2, §3, §8).
**الملفات المتأثرة:** `src/app/api/expenses/types/route.ts`, `src/app/api/expenses/route.ts`, `src/app/api/expenses/[id]/route.ts`, `src/lib/api.ts`, `scripts/test-expenses-api-schemas.ts`, `PROJECT_LOG.md`
**تأثير على أجزاء تانية:** جاهزية الـ Endpoints لبناء واجهات إدارة المصروفات (Task 3: Expense Management UI).

## [2026-08-26] المرحلة 6 — بناء طبقة خدمات المصروفات والتسجيل الذري مع الـ Audit (Phase 6 Expenses Service Layer)
**النوع:** Feature / Service Layer
**اللي اتعمل:**
1. إنشاء طبقة خدمات المصروفات `src/services/expenses.ts`:
   - تعريف القائمة المسبقة للـ 20 نوع مصروف افتراضي `DEFAULT_EXPENSE_TYPES` المستخرجة من شيت الإكسيل التشغيلي.
   - دالة `seedDefaultExpenseTypes()` لبذر الأنواع العشرين الافتراضية مع وسم `isDefault = true` بشكل ذري وتجنب التكرار (`skipDuplicates`).
   - دالة `listExpenseTypes()` لجلب أنواع المصروفات مرتبة بالافتراضي أولاً ثم أبجديًا بعد ضمان بذرها.
   - دالة `createExpenseType(userId, name)` لإنشاء أنواع مصروفات مخصصة (`isDefault = false`) مع منع التكرار وتسجيل AuditLog بنوع `CREATE`.
   - دالة `createExpense(userId, input)` للتحقق من صحة القيمة والكمية والتاريخ ووجود الفئة، وإنشاء سجل المصروف وتسجيل AuditLog بنوع `CREATE` داخل transaction واحدة.
   - دالة `updateExpense(userId, expenseId, data)` للتحقق والتعديل الذري مع تسجيل القيم القديمة والجديدة في الـ AuditLog بنوع `UPDATE`.
   - دالة `deleteExpense(userId, expenseId)` لحذف سجل المصروف وتسجيل AuditLog بنوع `CANCEL`.
   - دالة `listExpenses(filters)` لدعم الفلترة المرنة بالتاريخ، النطاق الزمني، نوع المصروف، منشئ السجل، والبحث النصي في الوصف، مع حساب الإجمالي المالي `totalAmount` والعدد الكلي `totalCount`.
   - دالة `getExpenseById(id)` لجلب تفاصيل مصروف محدد.
2. إنشاء سكريبت اختبارات التحقق الشامل `scripts/test-expenses-service.ts` لاختبار كافة سيناريوهات التحقق والعمليات والـ Audit.
**السبب:** تأسيس طبقة الخدمات الحاكمة لإدارة وتتبع المصروفات التشغيلية للمطعم وفق قواعد العمل الصارمة (SRS §FR-EXP, USE_CASES UC-12, Directives §2, §3).
**الملفات المتأثرة:** `src/services/expenses.ts`, `scripts/test-expenses-service.ts`, `PROJECT_LOG.md`
**تأثير على أجزاء تانية:** جاهزية طبقة الخدمات لبناء راوتات الـ API المحمية في Task 2.


## [2026-08-26] المرحلة 5 — اكتمال وبوابة التحقق المؤتمتة لنظام إدارة التوصيل والمناديب والمناطق (Phase 5 Delivery Subsystem Verification & Completion)
**النوع:** Verification / Milestone Completion
**اللي اتعمل:**
1. إنشاء سكريبت التحقق والمحاكاة الشامل لدورة حياة التوصيل `scripts/verify-phase5.ts`:
   - التحقق من بيانات البحث والمستخدمين (Owner, Cashier) والبراند والفئات والمنتجات والمنصات.
   - التحقق من عمليات CRUD لمناطق التوصيل (إنشاء، تعديل السعر، إيقاف التفعيل، وفلترة القوائم، وإعادة التفعيل) وتوثيق الـ AuditLog.
   - التحقق من عمليات CRUD لكافة أنواع أساطيل المناديب (`OWN`, `APP`, `PICKUP`, `EXTERNAL`) وفلترة النشط والموقوف حسب النوع وتوثيق الـ AuditLog.
   - التحقق من إسناد المناديب وإعادة الاحتساب الديناميكي لرسوم التوصيل:
     - إنشاء طلب وتعيين منطقة (60 ج.م) ومندوب `OWN` -> رسوم التوصيل 60 ج.م وتسجيل Audit CREATE.
     - تغيير المندوب إلى `APP` -> تصفير رسوم التوصيل إلى 0 ج.م وتسجيل Audit UPDATE.
     - إعادة المندوب إلى `OWN` -> استعادة رسوم التوصيل إلى 60 ج.م تلقائيًا وتسجيل Audit UPDATE.
     - تغيير المندوب إلى `PICKUP` -> تصفير رسوم التوصيل إلى 0 ج.م.
   - محاكاة دورة حياة الطلب الكاملة مع تعيين المندوب (`NEW` -> `CONFIRMED` -> `PREPARING` -> `READY` -> `OUT_FOR_DELIVERY` -> `DELIVERED`) والتحقق من حفظ الطوابع الزمنية وهوية المندوب.
2. اجتياز اختبارات التحقق المؤتمتة بنسبة 100% (5/5).
3. اجتياز بوابات الجودة بالكامل:
   - `npm run typecheck` (`tsc --noEmit`): نجاح 0 أخطاء.
   - `npm run lint` (`eslint`): نجاح 0 أخطاء.
   - `npm run build` (`next build`): نجاح وبناء كل الصفحات والراوتات الديناميكية و الـ Proxy بنجاح تام.
**السبب:** إتمام المرحلة 5 وضمان كفاءة وصحة النظام الفرعي لإدارة التوصيل والمناطق والمناديب قبل الانتقال للمرحلة التالية (SRS §FR-DEL, Directives §0-5).
**الملفات المتأثرة:** `scripts/verify-phase5.ts`, `docs/plans/2026-08-26-phase5-delivery-plan.md`, `PROJECT_LOG.md`
**تأثير على أجزاء تانية:** اكتمال المرحلة 5 بنجاح تام 100% وجاهزية قاعدة الكود للمرحلة 6.

## [2026-08-26] المرحلة 5 — تكامل إسناد وتعيين المناديب مع دورة تسليم الطلبات (Order Dispatch Driver Assignment Integration)
**النوع:** Feature / UI & Workflow Integration
**اللي اتعمل:** دمج وتكامل عملية تعيين وتغيير المناديب مباشرة في تدفق العمليات وجداول تفاصيل الطلبات:
1. بناء مودال إسناد المندوب `src/components/delivery/assign-driver-dialog.tsx`:
   - جلب المناديب النشطين مع إمكانية البحث الفوري بالاسم.
   - عرض أنواع الأساطيل بشارات ملونة (`OWN`, `APP`, `EXTERNAL`, `PICKUP`) وعرض المندوب الحالي إن وجد.
   - دعم خيار التوصيل الفوري (Dispatch Switch) لتحديث حالة الطلب تلقائيًا إلى `OUT_FOR_DELIVERY` عند إسناد المندوب للطلبات الجاهزة (`READY`).
   - استدعاء `PATCH /api/orders/[id]/driver` وإشعار المستخدم عبر Sonner toast.
2. ترقية جدول وبطاقات الطلبات الحية `src/components/orders/orders-table.tsx`:
   - عند محاولة نقل الطلب من جاهز (`READY`) إلى في الطريق (`OUT_FOR_DELIVERY`):
     - إذا كان الطلب مسندًا لمندوب بالفعل: الانتقال مباشرة بشكل طبيعي.
     - إذا لم يكن مسندًا لمندوب: فتح مودال `AssignDriverDialog` تلقائيًا لإسناد المندوب والخروج للتوصيل بنقرة واحدة.
   - إضافة زر إجراء سريع / أيقونة شاحنة (`Truck`) على مستوى الصفوف والبطاقات لتعيين أو تغيير المندوب في أي حالة غير نهائية.
   - إظهار اسم المندوب أسفل شارة الحالة في الصفوف.
3. ترقية مودال تفاصيل الطلب `src/components/orders/order-details-modal.tsx`:
   - إضافة زر تعيين / تغيير المندوب في قسم التوصيل للطلبات غير المنتهية مع إعادة تحميل التفاصيل فور التحديث.
4. تحديث ملفات الترجمة `src/messages/ar.json` و `src/messages/en.json` بنصوص ومفاتيح `assignDialog` وإجراءات `assignDriver` / `reassignDriver`.
**السبب:** ضمان عدم خروج أي طلب للتوصيل بدون تحديد المندوب المسؤول عنه بدقة وتوفير تجربة تشغيلية سريعة وسلسة للكاشير والإدارة (SRS §FR-DEL, USE_CASES UC-09).
**الملفات المتأثرة:** `src/components/delivery/assign-driver-dialog.tsx`, `src/components/orders/orders-table.tsx`, `src/components/orders/order-details-modal.tsx`, `src/messages/ar.json`, `src/messages/en.json`, `PROJECT_LOG.md`
**تأثير على أجزاء تانية:** اكتمال واجهات وتدفق إسناد السائقين بنجاح وجاهزية النظام لمرحلة بوابات التحقق الشاملة (Task 5).

## [2026-08-26] المرحلة 5 — واجهات إدارة التوصيل والمناطق والمناديب ثنائية اللغة (Delivery Management UI)
**النوع:** Feature / UI
**اللي اتعمل:** بناء واجهات متكاملة وتفاعلية لإدارة التوصيل والمناطق والمناديب مع الدعم الكامل للغتين العربية والإنجليزية:
1. ترجمة ثنائية كاملة في `src/messages/ar.json` و `src/messages/en.json` تحت namespace `delivery`:
   - التبويبات، رؤوس الجداول، رسائل النماذج، التحقق، أنواع المناديب (`OWN`, `APP`, `EXTERNAL`, `PICKUP`)، وإشعارات Sonner.
2. بناء مودال إدارة مناطق التوصيل `src/components/delivery/zone-dialog.tsx`:
   - إضافة وتعديل المناطق مع التحقق عبر Zod من الاسم والرسوم (`fee >= 0`).
   - الاتصال بـ `POST /api/delivery/zones` و `PATCH /api/delivery/zones/[id]`.
3. بناء مودال إدارة المناديب `src/components/delivery/driver-dialog.tsx`:
   - إضافة وتعديل المناديب مع التحقق عبر Zod واختيار أسطول المندوب.
   - الاتصال بـ `POST /api/delivery/drivers` و `PATCH /api/delivery/drivers/[id]`.
4. بناء مكوّن لوحة إدارة التوصيل الرئيسي `src/components/delivery/delivery-client.tsx`:
   - تبويبات سريعة للمناطق والمناديب مع عدادات حية.
   - بحث فوري وفلاتر نوع الأسطول وحالة التفعيل (الكل / النشط / الموقوف).
   - جداول وبطاقات متجاوبة (Responsive Table + Mobile Cards) مع مفاتيح التفعيل الفوري (Optimistic Status Switch) وأزرار التعديل.
   - ألوان مميزة لكل نوع أسطول ومؤشرات للحالات الموقوفة.
5. صفحة التوصيل المحمية `src/app/[locale]/(dashboard)/delivery/page.tsx`:
   - قصر الوصول على `OWNER` و `MANAGER` وتوجيه الكاشير تلقائيًا للرئيسية.
   - جلب البيانات الأولية من طبقة الخدمات وتمريرها للواجهة.
6. إضافة رابط التوصيل في شريط التنقل الرئيسي `src/app/[locale]/(dashboard)/layout.tsx` للمدير والمالك.
**السبب:** توفير تجربة مستخدم سلسة واستجابة فورية للمديرين وأصحاب المطعم لإدارة مناطق التوصيل والمناديب بسهولة (SRS §FR-DEL, USE_CASES UC-09, UC-11).
**الملفات المتأثرة:** `src/messages/ar.json`, `src/messages/en.json`, `src/components/delivery/zone-dialog.tsx`, `src/components/delivery/driver-dialog.tsx`, `src/components/delivery/delivery-client.tsx`, `src/app/[locale]/(dashboard)/delivery/page.tsx`, `src/app/[locale]/(dashboard)/layout.tsx`, `PROJECT_LOG.md`
**تأثير على أجزاء تانية:** اكتمال الواجهات المخصصة لإدارة التوصيل، والتمهيد لمودال إسناد السائق في جدول الطلبات (Task 4).

## [2026-08-26] المرحلة 5 — راوتات الـ API لإدارة التوصيل والمناطق والمناديب وإسناد الطلبات (Delivery API Endpoints)
**النوع:** Feature / API
**اللي اتعمل:** بناء وتأمين راوتات الـ API الخاصة بنظام التوصيل مع الفحص والتحقق الصارم عبر Zod والصلاحيات:
1. `GET /api/delivery/zones`:
   - متاح لـ (`OWNER`, `MANAGER`, `CASHIER`).
   - استرجاع مناطق التوصيل مع دعم معامل `includeInactive`.
2. `POST /api/delivery/zones`:
   - متاح لـ (`OWNER`, `MANAGER`) فقط ورفض الكاشير بـ 403.
   - التحقق من البيانات عبر Zod (`name: min(1)`, `fee: nonnegative()`) وإنشاء المنطقة وتسجيل الـ Audit.
3. `PATCH /api/delivery/zones/[id]`:
   - متاح لـ (`OWNER`, `MANAGER`) فقط.
   - تعديل المنطقة (`name`, `fee`, `isActive`) مع التحقق عبر Zod وتسجيل الـ Audit.
4. `GET /api/delivery/drivers`:
   - متاح لـ (`OWNER`, `MANAGER`, `CASHIER`).
   - استرجاع المناديب مع دعم معاملات `includeInactive` ونوع المندوب `type` (`OWN`, `APP`, `EXTERNAL`, `PICKUP`).
5. `POST /api/delivery/drivers`:
   - متاح لـ (`OWNER`, `MANAGER`) فقط.
   - التحقق من البيانات عبر Zod (`name: min(1)`, `type: DriverType`) وإنشاء المندوب وتسجيل الـ Audit.
6. `PATCH /api/delivery/drivers/[id]`:
   - متاح لـ (`OWNER`, `MANAGER`) فقط.
   - تعديل بيانات المندوب (`name`, `type`, `isActive`) مع التحقق عبر Zod وتسجيل الـ Audit.
7. `PATCH /api/orders/[id]/driver`:
   - متاح لـ (`OWNER`, `MANAGER`, `CASHIER`).
   - إسناد مندوب للطلب مع التحقق من صحة `driverId` كـ UUID وإعادة احتساب رسوم التوصيل تلقائيًا وتوثيق الـ AuditLog.
8. ترقية معالج الأخطاء الموحّد `wrapApi` في `src/lib/api.ts` للتعامل تلقائيًا مع أخطاء التوصيل ونطاق العمليات (`*_NOT_FOUND`, `INVALID_*`, `DRIVER_INACTIVE`).
9. إنشاء سكريبت فحص واختبار مخططات التحقق `scripts/test-delivery-api-schemas.ts`.
**السبب:** توفير واجهات برمجية آمنة ومحمية للصلاحيات تفصل منطق الأعمال وتسمح للواجهات الأمامية بإدارة التوصيل وإسناد المناديب بسلاسة (Directives §2, §3, §5).
**الملفات المتأثرة:** `src/app/api/delivery/zones/route.ts`, `src/app/api/delivery/zones/[id]/route.ts`, `src/app/api/delivery/drivers/route.ts`, `src/app/api/delivery/drivers/[id]/route.ts`, `src/app/api/orders/[id]/driver/route.ts`, `src/lib/api.ts`, `scripts/test-delivery-api-schemas.ts`, `PROJECT_LOG.md`
**تأثير على أجزاء تانية:** تمهيد لواجهات إدارة التوصيل (Task 3: Delivery Management UI) ومودال إسناد المناديب في شاشات الطلبات (Task 4).

## [2026-08-26] المرحلة 5 — طبقة خدمات التوصيل والمناطق والمناديب وسجل التدقيق الذري (Delivery Service Layer)
**النوع:** Feature / Service
**اللي اتعمل:** بناء طبقة خدمات التوصيل `src/services/delivery.ts` لإدارة مناطق التوصيل والمناديب وتعيين المناديب للطلبات:
1. `listDeliveryZones(includeInactive)` و `createDeliveryZone` و `updateDeliveryZone`:
   - استرجاع المناطق وفلترتها وترتيبها أبجديًا.
   - التحقق من الاسم وسعر التوصيل (fee >= 0).
   - توثيق عمليات الإنشاء والتعديل ذرّيًا في `AuditLog` داخل نفس المعاملة `prisma.$transaction`.
2. `listDeliveryDrivers(includeInactive, type)` و `createDeliveryDriver` و `updateDeliveryDriver`:
   - استرجاع المناديب وفلترتهم بالنوع (`OWN`, `APP`, `EXTERNAL`, `PICKUP`) وحالة التفعيل.
   - التحقق من صحة الاسم ونوع المندوب.
   - توثيق عمليات الإنشاء والتعديل ذرّيًا في `AuditLog` داخل نفس المعاملة `prisma.$transaction`.
3. `assignDriverToOrder(userId, orderId, driverId)`:
   - التحقق من وجود الطلب والمندوب وكون المندوب نشطًا `isActive: true`.
   - تحديث `driverId` للطلب.
   - إعادة احتساب رسوم التوصيل الصافية تلقائيًا: تصفير الرسوم لأسطول التطبيقات `APP` والاستلام `PICKUP`، أو استرجاع رسوم المنطقة لأسطول المطعم `OWN` أو الخارجي `EXTERNAL`.
   - توثيق سجل التدقيق `AuditLog` لإسناد المندوب وتغير الرسوم مع تسجيل القيم السابقة والجديدة.
4. إنشاء سكريبت اختبارات وفحص القواعد `scripts/test-delivery-service.ts` والتحقق من اجتياز كافة القواعد ونقاط الفحص.
**السبب:** الالتزام بقواعد هندسة النظام (Directives §2 و§3 و§4) وحصر كافة عمليات كتابة وتعديل التوصيل وتعيين المناديب والرسوم وسجل التدقيق داخل طبقة الخدمات.
**الملفات المتأثرة:** `src/services/delivery.ts`, `scripts/test-delivery-service.ts`, `PROJECT_LOG.md`
**تأثير على أجزاء تانية:** تمهيد لبناء راوتات الـ API الخاصة بالتوصيل في `src/app/api/delivery/` و`src/app/api/orders/[id]/driver/` (Task 2).

## [2026-08-26] اكتمال المرحلة 4 — نظام إدارة الطلبات وسجل التدقيق المركزي (Phase 4 Verification & Gate Passed)
**النوع:** Verification / Milestone
**اللي اتعمل:**
1. إنشاء سكريبت التحقق الشامل الآلي `scripts/verify-phase4.ts` لمحاكاة دورة حياة الطلبات كاملة مع قاعدة البيانات والخدمات:
   - فحص وتجهيز البيانات المرجعية (براند، تصنيف، أصناف، منصة، منطقة توصيل، مستخدم كاشير، مستخدم مدير).
   - إنشاء طلب جديد Order A بصنفي سوشي وحساب رسوم التوصيل والتحقق من رقم الطلب التسلسلي `ORD-YYYYMMDD-XXXX`، وتثبيت لقطات الأسعار الثابتة `OrderItem.unitPrice`، وتسجيل حدث `CREATE` في `AuditLog`.
   - ترقية حالة الطلب عبر المسار الشرعي المتسلسل (`NEW` -> `CONFIRMED` -> `PREPARING` -> `READY` -> `OUT_FOR_DELIVERY` -> `DELIVERED`) مع التحقق من توثيق الطوابع الزمنية في كل خطوة وتسجيل 5 أحداث `STATUS_CHANGE` في سجل التدقيق.
   - التحقق من رفض أي قفزات أو انتقالات غير شرعية من الحالة النهائية `DELIVERED` ومنع الإلغاء أو الرجوع للخلف.
   - إنشاء الطلب Order B ومحاكاة الإلغاء مع فرض سبب الإلغاء الإجباري `CancelReason` وتوثيق حدث `CANCEL` في `AuditLog`.
   - إنشاء الطلب Order C مع خصم من قِبل الكاشير والتأكد من تحوله لحالة التعليق `PENDING`.
   - اعتماد الخصم على الطلب Order C بواسطة المدير والتحقق من تحول الحالة إلى `APPROVED` وتوثيق حدث `DISCOUNT_APPROVE` في `AuditLog`.
   - فحص استعلامات الفلترة المتعددة `listOrders` بالبراند، المنصة، الحالة، والبحث برقم الطلب وهاتف العميل، وجلب التفاصيل الكاملة `getOrderById`.
2. تشغيل السكريبت ونجاحه بنسبة 100% (8/8 خطوات).
3. اجتياز بوابات الفحص الكاملة بنجاح تام:
   - `npm run typecheck` (`tsc --noEmit` — 0 أخطاء)
   - `npm run lint` (`eslint` — 0 أخطاء)
   - `npm run build` (`next build` مع Next.js 16 و Turbopack — بناء سليم 22/22 مسار)
**السبب:** التحقق الشامل من تكامل محرك الطلبات وسجل التدقيق والامتثال لقواعد المواصفة ووثائق المتطلبات (FR-ORD, FR-AUD, FR-CUST, UC-01 .. UC-07).
**الملفات المتأثرة:** `scripts/verify-phase4.ts`, `package.json`, `docs/plans/2026-08-26-phase4-orders-plan.md`, `PROJECT_LOG.md`
**تأثير على أجزاء تانية:** اكتمال المرحلة 4 بالكامل والجاهزية للانتقال إلى المرحلة 5 (المصروفات والشيفتات والإغلاق اليومي - Cash & Shifts & Expenses).

## [2026-08-26] المرحلة 4 — لوحة متابعة الطلبات الحية ومودالات سير العمل (Live Orders Dashboard & Modal Workflows)
**النوع:** Feature / UI
**اللي اتعمل:** بناء شاشات ومودالات متابعة الطلبات الحية مع التفاعل الفوري وترقية الحالات:
1. `src/components/orders/orders-table.tsx`:
   - لوحة تفاعلية متجاوبة (جدول للشاشات الكبيرة + بطاقات للشاشات الصغيرة والتابلت) لمتابعة الطلبات وتحديثها لحظيًا.
   - تبويبات سريعة للحالات (الكل، النشطة، تم التسليم، الملغاة) مع عدادات أوردرات حية.
   - تصفية متعددة بالبراند، المنصة، التاريخ، والبحث النصي برقم الطلب والهاتف واسم العميل.
   - زر بنقرة واحدة (1-click action) للانتقال للحالة التالية الشرعية (`NEW` -> `CONFIRMED` -> `PREPARING` -> `READY` -> `OUT_FOR_DELIVERY` -> `DELIVERED`).
   - تنبيه فوري ومميز للخصومات المعلقة `PENDING` مع زر مخصص للمدير/المالك لفتح نافذة الاعتماد.
   - دعم التحديث التلقائي الدوري (Polling كل 15 ثانية) وإمكانية التحديث اليدوي الفوري.
2. `src/components/orders/cancel-dialog.tsx`:
   - مودال إجباري لاختيار سبب الإلغاء `CancelReason` من الخيارات المعتمدة وتأكيد الإلغاء عبر `PATCH /api/orders/[id]/status`.
3. `src/components/orders/discount-dialog.tsx`:
   - مودال مخصص للمدير/المالك لاتخاذ قرار اعتماد أو رفض الخصم `APPROVED` / `REJECTED` عبر `POST /api/orders/[id]/discount/decide`.
4. `src/components/orders/order-details-modal.tsx`:
   - مودال تفصيلي لعرض الطلب، الخط الزمني للتوقيتات، لقطة الأصناف بالأسعار الثابتة، والبيانات المالية وملاحظات العميل والمطبخ.
5. `src/app/[locale]/(dashboard)/orders/page.tsx`:
   - صفحة لوحة متابعة الطلبات المحمية والمربوطة بالخدمات والصلاحيات وزر إنشاء طلب جديد.
6. `src/messages/ar.json` و `src/messages/en.json`:
   - إضافة كافة مفاتيح الترجمة للوحة والمودالات باللغتين العربية والإنجليزية.
**السبب:** تحقيق متطلبات إدارة ومتابعة الطلبات المباشرة وسير العمل للمطبخ والطيارين واعتماد الخصومات (FR-ORD-02, FR-ORD-03, FR-ORD-05, UC-02, UC-03, UC-04, UC-05).
**الملفات المتأثرة:** `src/components/orders/orders-table.tsx`, `src/components/orders/cancel-dialog.tsx`, `src/components/orders/discount-dialog.tsx`, `src/components/orders/order-details-modal.tsx`, `src/app/[locale]/(dashboard)/orders/page.tsx`, `src/messages/ar.json`, `src/messages/en.json`, `PROJECT_LOG.md`
**تأثير على أجزاء تانية:** اكتمال واجهات المرحلة 4 والجاهزية لاختبارات التحقق الشاملة (Task 6).

## [2026-08-26] المرحلة 4 — واجهة نقطة البيع (POS) السريعة لإنشاء الطلبات للكاشير
**النوع:** Feature / UI
**اللي اتعمل:** بناء واجهة نقطة البيع السريعة `OrderForm` المتوافقة مع أجهزة التابلت والشاشات التي تعمل باللمس ودعم كامل لـ RTL/LTR:
1. `src/components/orders/order-form.tsx`:
   - اختيار البراند عبر pills تفاعلية مع جلب المنيو والتصنيفات ديناميكيًا من `/api/menu/categories?brandId=...`.
   - اختيار المنصة (Talabat, elmenus, InstaShop, HarryApp, Phone) وحقل معرف الطلب الخارجي.
   - البحث التلقائي السريع عن العميل بالهاتف مع debouncing والتعبئة التلقائية للبيانات والتمييز بين العميل الجديد والمسجل.
   - شبكة بطاقات الأصناف بالأسعار والأوصاف مع إضافة وزيادة سريعة للسلة.
   - سلة طلب متكاملة مع تعديل الكميات وحذف الأصناف.
   - اختيار منطقة التوصيل والطيار وحساب رسوم التوصيل الصافية لحظيًا.
   - اختيار طريقة الدفع (كاش / فيزا / أونلاين).
   - حقل الخصم مع فرض سبب الخصم وإظهار تنبيه الاعتماد حسب دور المستخدم (فوري للمدير / معلق للكاشير).
   - ملخص مالي فوري (المجموع الفرعي، الخصم، رسوم التوصيل، الإجمالي النهائي).
   - إرسال الطلب لـ `POST /api/orders` وعرض إشعارات نجاح `sonner` ومودال تأكيد بنقرة واحدة لإنشاء طلب جديد أو الانتقال لقائمة الطلبات.
2. `src/app/[locale]/(dashboard)/orders/new/page.tsx`: صفحة محمية لكافة الأدوار (`CASHIER`, `MANAGER`, `OWNER`) تجمّع البيانات الأولية.
3. `src/services/lookups.ts` و`src/app/api/lookups/route.ts`: خدمات وراوتات استرجاع المنصات ومناطق التوصيل والطيارين.
4. `src/messages/ar.json` و`src/messages/en.json`: ترجمات شاملة لجميع نصوص وفئات الطلبات وحالاتها وأسباب الإلغاء.
**السبب:** تحقيق متطلبات سرعة إدخال الطلبات للكاشير في أقل من 30 ثانية (FR-ORD-01, FR-ORD-06, UC-01).
**الملفات المتأثرة:** `src/components/orders/order-form.tsx`, `src/app/[locale]/(dashboard)/orders/new/page.tsx`, `src/services/lookups.ts`, `src/app/api/lookups/route.ts`, `src/messages/ar.json`, `src/messages/en.json`, `PROJECT_LOG.md`
**تأثير على أجزاء تانية:** تمهيد لواجهة جدول الطلبات الحية (Task 5).

## [2026-08-26] المرحلة 4 — راوتات الـ API للطلبات والخصومات والعملاء وفرض الصلاحيات
**النوع:** Feature / API
**اللي اتعمل:** بناء وتأمين جميع راوتات الـ API الخاصة بالطلبات والعملاء:
1. `src/app/api/orders/route.ts`: إنشاء الطلبات (POST) برقم تسلسلي وحسابات مالية وفحص Zod، واسترجاع الطلبات بفلترة متعددة (GET).
2. `src/app/api/orders/[id]/route.ts`: جلب تفاصيل الطلب الكاملة مع الأصناف والعميل والمندوب والمنصة وسجل الاعتمادات (GET).
3. `src/app/api/orders/[id]/status/route.ts`: تنفيذ انتقالات دورة حياة الطلب وتوثيق سبب الإلغاء الإجباري عند الإلغاء (PATCH).
4. `src/app/api/orders/[id]/discount/route.ts`: طلب وتطبيق الخصومات (PATCH).
5. `src/app/api/orders/[id]/discount/decide/route.ts`: اعتماد أو رفض طلبات الخصم المعلقة مقتصرة حصرًا على OWNER و MANAGER (POST).
6. `src/app/api/customers/search/route.ts`: البحث السريع عن العملاء برقم الهاتف للـ Cashier POS (GET).
تغليف كل الراوتات بـ `wrapApi` وتوحيد رسائل وأكواد الأخطاء `{ code, message }`، مع تغطية شاملة لمخططات Zod عبر `scripts/test-orders-api-schemas.ts`.
**السبب:** الالتزام الصارم بـ Single Source of Truth وسياسات الصلاحيات وحماية نقاط النهاية (Directives §0 و §3 و §8).
**الملفات المتأثرة:** `src/app/api/orders/route.ts`, `src/app/api/orders/[id]/route.ts`, `src/app/api/orders/[id]/status/route.ts`, `src/app/api/orders/[id]/discount/route.ts`, `src/app/api/orders/[id]/discount/decide/route.ts`, `src/app/api/customers/search/route.ts`, `src/lib/api.ts`, `scripts/test-orders-api-schemas.ts`
**تأثير على أجزاء تانية:** واجهات الكاشير والداشبورد الحية (Tasks 4 & 5) ستتصل مباشرة بهذه النقاط.

## [2026-08-26] المرحلة 4 — طبقة خدمات العملاء والطلبات وتسجيل الـ Audit الذري (Service Layer)
**النوع:** Feature / Service
**اللي اتعمل:** بناء طبقة الخدمات للعملاء `src/services/customers.ts` (`findOrCreateCustomer`, `searchCustomersByPhone`) والطلبات `src/services/orders.ts` (`createOrder`, `transitionOrderStatus`, `decideDiscount`, `requestDiscount`, `listOrders`, `getOrderById`). تضمن المنطق: أخذ أسعار Snapshot ثابتة لكل صنف، تصفير رسوم التوصيل لأسطول التطبيقات واستلام الفرع، توليد رقم يومي تسلسلي نظيف `ORD-YYYYMMDD-XXXX`، تطبيق سياسات الخصم التلقائي للمديرين وطلب الاعتماد `PENDING` للكاشير، وتوثيق سجل رقابي ذري `AuditLog` داخل نفس المعاملة `prisma.$transaction`.
**السبب:** الالتزام بقواعد هندسة النظام (Directives §2 و§3 و§4) بحصر الكتابة وقواعد الأعمال وسجل التدقيق الإجباري داخل طبقة الخدمات بدون أي تجاوز من الـ UI أو الراوتات.
**الملفات المتأثرة:** `src/services/customers.ts`, `src/services/orders.ts`, `src/lib/orderStateMachine.ts`, `scripts/test-orders-service.ts`
**تأثير على أجزاء تانية:** راوتات الـ API في `src/app/api/orders/` و`src/app/api/customers/` في المهام القادمة ستعتمد كليًا على دوال هذه الطبقة.

## [2026-08-26] المرحلة 4 — Order State Machine & Calculation Engine (Pure Logic)
**النوع:** Feature / Logic
**اللي اتعمل:** بناء منطق آلة حالات الطلبات `assertTransition` مع التحقق الصارم من الانتقالات الخطية، منع القفزات غير الشرعية، فرض سبب الإلغاء `cancelReason`، حظر الانتقال من الحالات النهائية `DELIVERED`/`CANCELLED`، وحساب إجماليات الأوردر وتصفير رسوم التوصيل لأسطول التطبيقات واستلام العميل `calculateOrderTotals`. تغطية كاملة باختبارات وحدة `scripts/test-order-logic.ts`.
**السبب:** الالتزام بقواعد Single Source of Truth (Directives §3) ومنع المنطق في شاشات الـ UI.
**الملفات المتأثرة:** `src/lib/orderStateMachine.ts`, `scripts/test-order-logic.ts`
**تأثير على أجزاء تانية:** طبقة الـ Services (`src/services/orders.ts`) وراوتات الـ API ستعتمد كليًا على هذه الدوال.

## [2026-08-25] اعتماد مواصفة مخطط البيانات وقواعد الفرض
**النوع:** Decision
**اللي اتعمل:** حسم التناقضات بين الشيت والتوثيق وكتابة المواصفة النهائية: سعر زون واحد (الأعمدة كانت قديم/جديد)، خصم بحالة NONE/PENDING/APPROVED/REJECTED على الـ Order نفسها (الوضعان: تطبيق مباشر بالمدير + طلب PENDING من الكاشير)، بدون رصيد خزنة تراكمي، المندوب يرجّع كل الكاش، البداية على نضيف بدون استيراد الإكسل.
**السبب:** قرارات Stakeholder جلسة 2026-08-25 بعد فحص فعلي لملف الإكسل؛ تبسيط الـ Schema وتجنب YAGNI مع الحفاظ على قابلية إضافة Variants لاحقًا.
**الملفات المتأثرة:** `docs/specs/2026-08-25-data-model-design.md`, `docs/plans/2026-08-25-phase1-foundation-plan.md`
**تأثير على أجزاء تانية:** كل مراحل التنفيذ القادمة مبنية على هذه المواصفة؛ لا seed file؛ مرحلة 1 تبدأ فورًا.

## [2026-08-25] إنشاء المستندات التأسيسية قبل أول كود
**النوع:** Decision
**اللي اتعمل:** توثيق SRS/NFR/Use Cases + قواعد هندسية ملزمة (ENGINEERING_DIRECTIVES.md) وخطة تنفيذ من 10 مراحل.
**السبب:** استبدال workflow الـ Google Sheets بنظام ويب يحتاج أساس متفق عليه قبل الكود؛ ضمان فهم موحد للأدوار وحالات الأوردر وقواعد الأمانة (No Hard Delete + Audit).
**الملفات المتأثرة:** `docs/SRS.md`, `docs/USE_CASES.md`, `docs/NON_FUNCTIONAL_REQUIREMENTS.md`, `ENGINEERING_DIRECTIVES.md`
**تأثير على أجزاء تانية:** لا يوجد

## [2026-08-25] Prisma 7 — نقل الـ connection URLs لـ prisma.config.ts
**النوع:** Decision
**اللي اتعمل:** اعتماد Prisma 7: الـ datasource في schema.prisma بدون url، وملف prisma.config.ts بيقرأ DIRECT_URL (أو DATABASE_URL كبديل) للـ migrations، والعميل runtime بيتعمل بـ @prisma/adapter-pg على الـ Transaction Pooler (:6543).
**السبب:** Prisma 7 شال url/directUrl من الـ schema — الترقية مقصودة للإصدار المستقر الحالي بدل التثبيت على إصدار قديم.
**الملفات المتأثرة:** prisma/schema.prisma, prisma.config.ts, src/lib/prisma.ts, .env.example, package.json
**تأثير على أجزاء تانية:** مرحلة 2 (Auth) هتستخدم نفس src/lib/prisma.ts

## [2026-08-25] المرحلة 1 مكتملة — الأساس شغال بدون داتابيز
**النوع:** Feature
**اللي اتعمل:** i18n عربي/إنجليزي (next-intl، ar افتراضي RTL، localePrefix as-needed) + خط Cairo + هيكل src/app/[locale] + proxy.ts (بديل middleware في Next 16) + هيكل src/lib (orderStateMachine بخريطة الانتقالات، audit وauth بتوقيعات ثابتة) + src/services/README بسياسة طبقة الخدمات.
**السبب:** تنفيذ خطة المرحلة 1 — الفرض المبكر لقواعد المواصفة في هياكل ثابتة يمنع إعادة كتابة لاحقًا.
**الملفات المتأثرة:** src/i18n/*, src/messages/*, src/proxy.ts, src/app/[locale]/*, src/lib/*, src/services/*
**تأثير على أجزاء تانية:** مرحلة 2 تبني requireRole على نفس التوقيع؛ متبقي من المرحلة: تطبيق migration أول ما DATABASE_URL/DIRECT_URL يتوفرا من Supabase

## [2026-08-25] تطبيق الـ migrations على Supabase + قفل RLS
**النوع:** Feature / Security
**اللي اتعمل:** migration init (15 جدول + 7 enum) ثم rls_lockdown: تفعيل RLS على كل الجداول وسحب كل صلاحيات anon/authenticated — الـ Data API مقفول تمامًا، والتطبيق يتصل كـ postgres owner مباشرة.
**السبب:** قاعدة Supabase الأساسية: أي جدول في schema مكشوف لازم RLS يتفعل افتراضيًا؛ منع أي وصول للبيانات خارج التطبيق.
**الملفات المتأثرة:** prisma/migrations/*, .env (غير مرفوع)
**تأثير على أجزاء تانية:** Phase 2 لو احتجنا Supabase APIs يضيف policies بدل فك القفل

## [2026-08-25] المرحلة 2 — Supabase Auth والأدوار
**النوع:** Feature / Decision
**اللي اتعمل:** تسجيل دخول Email+Password عبر @supabase/ssr (server-side في route handler عشان الكوكيز HttpOnly)؛ session refresh في proxy.ts مدموج مع next-intl؛ requireRole/requirePageUser بيقراو الدور من جدول User المحلي؛ bootstrap آمن لأول Owner (بشرط OWNER_EMAIL لو متاحة أو جدول فاضي) وأي إيميل غير معروف بيرفض وبيتسجل خروج فورًا.
**السبب:** الدور مصدره جدول User (المواصفة §4) مش JWT metadata القابلة للتعديل؛ الرفض الصريح للحسابات غير المضافة = Fail-Safe Defaults (Directives §4).
**الملفات المتأثرة:** src/lib/auth.ts, src/lib/supabase/*, src/services/users.ts, src/proxy.ts, src/app/api/auth/*, src/app/[locale]/login/*, src/app/[locale]/(dashboard)/*, src/components/auth/*, src/messages/*
**تأثير على أجزاء تانية:** كل API routes الجاية هتبني على requireRole؛ ملاحظة TDD: منطق المرحلة دي integration-heavy — التحقق عبر اختبار متصفح حي، والـ TDD النقي يبدأ من مرحلة الأوردرات

## [2026-08-25] إصلاح proxy matcher + اختبار E2E ناجح للمرحلة 2
**النوع:** Bug Fix / Verification
**اللي اتعمل:** راجعت matcher في proxy.ts كان شال استثناء api/ فكان الـ i18n middleware بيرد 404 على راوتات الـ API — رجّع الاستثناء. اختبار متصفح حي (Playwright) 14/14: redirect للـ login، رسالة خطأ باسورد غلط بالعربي، دخول Owner → داشبورد RTL، شارة الدور مالك، تبديل EN/LTR، خروج، وحماية الراوتات بعد الخروج.
**السبب:** أي مسار جديد في proxy لازم يستثني api/ وإلا الـ intl middleware يتدخل فيه.
**الملفات المتأثرة:** src/proxy.ts
**تأثير على أجزاء تانية:** كل API routes الجاية محمية تلقائيًا من تداخل الـ intl

## [2026-08-25] جولة صيانة قبل المرحلة 3
**النوع:** Bug Fix / Chore
**اللي اتعمل:** (1) LanguageSwitcher جديد بيبدّل اللغة مع الحفاظ على نفس الصفحة — كان اللينك ثابت على /login فالتبديل من الداشبورد بيرجّعك عربي، وكمان usePathname من next/navigation كان بيضاعف الـ prefix (/ar/en) — الحل نسخة next-intl. (2) .gitignore كان بيستبعد .env.example بسبب نمط .env.* — اتضاف !.env.example والملف رجع. (3) README.md بمعلومات التشغيل والقواعد. (4) تنظيف سيرفرات يتيمة من الاختبارات.
**السبب:** مراجعة شاملة قبل المرحلة 3؛ bug اللغة هيبان أول ما المستخدم يبدل من جوه النظام.
**الملفات المتأثرة:** src/components/language-switcher.tsx, src/app/[locale]/(dashboard)/layout.tsx, src/app/[locale]/login/page.tsx, .gitignore, .env.example, README.md
**تأثير على أجزاء تانية:** الشاشات الجاية تستخدم LanguageSwitcher في أي header

## [2026-08-25] رفض Star Schema — الإبقاء على المخطط التشغيلي الطبيعي
**النوع:** Decision
**اللي اتعمل:** قرار بعدم إضافة مخطط نجمي (dimensional model) — قاعدة البيانات تفضل OLTP مطبيعية كما هي في المواصفة، والتقارير استعلامات تجميع مباشرة بـ indexes.
**السبب:** الحجم الحالي ~45-100 أوردر/يوم يعني ~150k صف بعد 5 سنين — استعلامات PostgreSQL بسيطة تديرها في مللي ثانية؛ الـ star schema يضيف مخططين متزامنين وETL بدون أي مكسب بهذا الحجم، ويخالف YAGNI. مسار الترقية المستقبلي (لو تعددت الفروع): materialized views ← read replica ← طبقة تحليلية منفصلة.
**الملفات المتأثرة:** لا يوجد (قرار بعدم تغيير)
**تأثير على أجزاء تانية:** مرحلة 8 (التقارير) تبني على استعلامات مباشرة + indexes الموجودة في الـ schema

## [2026-08-25] بدء المرحلة 3 — إدارة المنيو
**النوع:** Feature
**اللي اتعمل:** كتابة خطة المرحلة 3 (docs/plans/2026-08-25-phase3-menu-plan.md) + AGENTS.md للجلسات الجاية + تحديث قسم الأسئلة المعلقة في ENGINEERING_DIRECTIVES (4 من 5 اتحسموا). قرار: بناء المنيو الآن بالنموذج البسيط (Category+Product) — الرسيتات المعلقة بتأثر على Variants فقط كإضافة لاحقة، والعميل هيدخل بيانات منيوه بنفسه من UI.
**السبب:** المرحلة 4 (الأوردرات) معتمدة على وجود منتجات؛ الانتظار بيأجل كل حاجة بدون مكسب.
**الملفات المتأثرة:** AGENTS.md, ENGINEERING_DIRECTIVES.md, docs/plans/2026-08-25-phase3-menu-plan.md
**تأثير على أجزاء تانية:** Variants لما توصل الرسيتات = جداول جديدة بدون تعديل Category/Product
