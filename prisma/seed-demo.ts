/**
 * Phase 3D: Multi-Industry Commercial Live Demo Seeder
 *
 * Populates a complete, non-sushi demo workspace (Brands, Menu, Channels,
 * Webhooks + SKU Mappings + Logs, Ingredients + Recipe BOM + Purchase Invoice,
 * Live KDS + Delivered COGS Orders, and Staff Attendance & Adjustments).
 *
 * Usage:
 *   npm run seed:demo -- --preset=burger-cafe
 *   npm run seed:demo -- --preset=cloud-kitchen
 */
import "dotenv/config";
import { Prisma } from "@prisma/client";
import { prisma } from "../src/lib/prisma";
import { ensureDefaultOrganization } from "../src/services/organization";
import {
  generateApiKey,
  generateWebhookSecret,
} from "../src/lib/webhooks/crypto";
import {
  OrderStatus,
  PaymentMethod,
  Role,
  StaffAdjustmentType,
  WebhookDirection,
  WebhookStatus,
} from "../src/types/enums";

type DemoPreset = "burger-cafe" | "cloud-kitchen";

interface DemoConfig {
  storeName: string;
  currency: string;
  currencyCode: string;
  taxRate: number;
  industryPreset: string;
  brands: Array<{ name: string; hexColor: string; badgeLabel: string }>;
  aggregator: { name: string; key: string; hexColor: string; commissionRate: number };
  directPlatform: { name: string; key: string; hexColor: string };
  zone: { name: string; fee: number };
  ingredients: Array<{
    name: string;
    consumptionUnit: string;
    purchaseUnit: string;
    conversionFactor: number;
    currentStock: number;
    reorderLevel: number;
    averageCost: number;
  }>;
  menuItems: Array<{
    brandName: string;
    categoryName: string;
    productName: string;
    price: number;
    sku: string;
    recipe: Array<{ ingredientName: string; quantity: number }>;
  }>;
}

const DEMO_CONFIGS: Record<DemoPreset, DemoConfig> = {
  "burger-cafe": {
    storeName: "Smash & Roast Kitchen",
    currency: "ج.م",
    currencyCode: "EGP",
    taxRate: 14,
    industryPreset: "burger_cafe",
    brands: [
      { name: "Smash Craft Burgers", hexColor: "#dc2626", badgeLabel: "SC" },
      { name: "Roast Specialty Coffee", hexColor: "#7c3aed", badgeLabel: "RC" },
    ],
    aggregator: { name: "Talabat", key: "talabat", hexColor: "#ff5a00", commissionRate: 20 },
    directPlatform: { name: "WhatsApp Direct", key: "whatsapp", hexColor: "#16a34a" },
    zone: { name: "Maadi & Degla", fee: 25 },
    ingredients: [
      { name: "Beef Chuck Patty Mix", consumptionUnit: "g", purchaseUnit: "kg", conversionFactor: 1000, currentStock: 12000, reorderLevel: 3000, averageCost: 0.42 },
      { name: "Brioche Burger Bun", consumptionUnit: "pcs", purchaseUnit: "pack", conversionFactor: 12, currentStock: 96, reorderLevel: 24, averageCost: 9.5 },
      { name: "Aged Cheddar Slice", consumptionUnit: "pcs", purchaseUnit: "pack", conversionFactor: 50, currentStock: 200, reorderLevel: 40, averageCost: 4.5 },
      { name: "House Smash Sauce", consumptionUnit: "g", purchaseUnit: "kg", conversionFactor: 1000, currentStock: 900, reorderLevel: 1000, averageCost: 0.16 },
      { name: "Espresso Arabica Roast", consumptionUnit: "g", purchaseUnit: "kg", conversionFactor: 1000, currentStock: 3500, reorderLevel: 800, averageCost: 0.95 },
      { name: "Fresh Whole Milk", consumptionUnit: "ml", purchaseUnit: "liter", conversionFactor: 1000, currentStock: 15000, reorderLevel: 3000, averageCost: 0.045 },
    ],
    menuItems: [
      {
        brandName: "Smash Craft Burgers",
        categoryName: "Signature Burgers",
        productName: "Double Smash Classic",
        price: 195,
        sku: "SMASH-DBL-01",
        recipe: [
          { ingredientName: "Beef Chuck Patty Mix", quantity: 160 },
          { ingredientName: "Brioche Burger Bun", quantity: 1 },
          { ingredientName: "Aged Cheddar Slice", quantity: 2 },
          { ingredientName: "House Smash Sauce", quantity: 30 },
        ],
      },
      {
        brandName: "Smash Craft Burgers",
        categoryName: "Signature Burgers",
        productName: "Single Classic Smash",
        price: 145,
        sku: "SMASH-SGL-01",
        recipe: [
          { ingredientName: "Beef Chuck Patty Mix", quantity: 90 },
          { ingredientName: "Brioche Burger Bun", quantity: 1 },
          { ingredientName: "Aged Cheddar Slice", quantity: 1 },
          { ingredientName: "House Smash Sauce", quantity: 25 },
        ],
      },
      {
        brandName: "Roast Specialty Coffee",
        categoryName: "Specialty Drinks",
        productName: "Iced Spanish Latte",
        price: 95,
        sku: "ROAST-LATTE-01",
        recipe: [
          { ingredientName: "Espresso Arabica Roast", quantity: 18 },
          { ingredientName: "Fresh Whole Milk", quantity: 220 },
        ],
      },
    ],
  },
  "cloud-kitchen": {
    storeName: "Gulf Multi-Brand Kitchen",
    currency: "ر.س",
    currencyCode: "SAR",
    taxRate: 15,
    industryPreset: "cloud_kitchen",
    brands: [
      { name: "Flame Shawarma", hexColor: "#d97706", badgeLabel: "FS" },
      { name: "Pasta Lab", hexColor: "#059669", badgeLabel: "PL" },
    ],
    aggregator: { name: "HungerStation", key: "hungerstation", hexColor: "#f59e0b", commissionRate: 22 },
    directPlatform: { name: "WhatsApp Direct", key: "whatsapp", hexColor: "#16a34a" },
    zone: { name: "Al Olaya District", fee: 12 },
    ingredients: [
      { name: "Marinated Chicken Fillet", consumptionUnit: "g", purchaseUnit: "kg", conversionFactor: 1000, currentStock: 18000, reorderLevel: 4000, averageCost: 0.032 },
      { name: "Saj Artisan Bread", consumptionUnit: "pcs", purchaseUnit: "pack", conversionFactor: 20, currentStock: 140, reorderLevel: 30, averageCost: 1.2 },
      { name: "Toum Garlic Cream", consumptionUnit: "g", purchaseUnit: "kg", conversionFactor: 1000, currentStock: 850, reorderLevel: 1000, averageCost: 0.025 },
      { name: "Penne Rigate Dry Pasta", consumptionUnit: "g", purchaseUnit: "kg", conversionFactor: 1000, currentStock: 9000, reorderLevel: 2000, averageCost: 0.015 },
      { name: "Cooking Cream 35%", consumptionUnit: "ml", purchaseUnit: "liter", conversionFactor: 1000, currentStock: 7500, reorderLevel: 1500, averageCost: 0.022 },
    ],
    menuItems: [
      {
        brandName: "Flame Shawarma",
        categoryName: "Shawarma Boxes",
        productName: "Arabic Shawarma Meal",
        price: 34,
        sku: "FLM-SHW-01",
        recipe: [
          { ingredientName: "Marinated Chicken Fillet", quantity: 180 },
          { ingredientName: "Saj Artisan Bread", quantity: 1 },
          { ingredientName: "Toum Garlic Cream", quantity: 40 },
        ],
      },
      {
        brandName: "Pasta Lab",
        categoryName: "Fresh Pasta",
        productName: "Creamy Chicken Alfredo",
        price: 48,
        sku: "PAS-ALF-01",
        recipe: [
          { ingredientName: "Penne Rigate Dry Pasta", quantity: 150 },
          { ingredientName: "Marinated Chicken Fillet", quantity: 120 },
          { ingredientName: "Cooking Cream 35%", quantity: 140 },
        ],
      },
    ],
  },
};

async function main() {
  const arg = process.argv.find((a) => a.startsWith("--preset="));
  const rawPreset = arg?.split("=")[1];
  const presetKey: DemoPreset =
    rawPreset === "cloud-kitchen" ? "cloud-kitchen" : "burger-cafe";
  const cfg = DEMO_CONFIGS[presetKey];

  const org = await ensureDefaultOrganization();

  // 1. Ensure an actor user exists for relational history
  let actor = await prisma.user.findFirst({
    where: { organizationId: org.id, isActive: true },
    orderBy: [{ role: "asc" }, { createdAt: "asc" }],
  });
  if (!actor) {
    actor = await prisma.user.create({
      data: {
        organizationId: org.id,
        email: "demo-owner@ordercontrol.local",
        name: "Demo Operations Owner",
        role: Role.OWNER,
        baseSalary: new Prisma.Decimal(12000),
      },
    });
  }

  // 2. Store Settings
  await prisma.storeSettings.upsert({
    where: { organizationId: org.id },
    create: {
      organizationId: org.id,
      storeName: cfg.storeName,
      currency: cfg.currency,
      currencyCode: cfg.currencyCode,
      taxRate: new Prisma.Decimal(cfg.taxRate),
      industryPreset: cfg.industryPreset,
    },
    update: {
      storeName: cfg.storeName,
      currency: cfg.currency,
      currencyCode: cfg.currencyCode,
      taxRate: new Prisma.Decimal(cfg.taxRate),
      industryPreset: cfg.industryPreset,
    },
  });

  // 3. Channels & Zone
  const aggregator = await prisma.platform.upsert({
    where: { organizationId_name: { organizationId: org.id, name: cfg.aggregator.name } },
    create: {
      organizationId: org.id,
      name: cfg.aggregator.name,
      key: cfg.aggregator.key,
      hexColor: cfg.aggregator.hexColor,
      commissionRate: new Prisma.Decimal(cfg.aggregator.commissionRate),
      isDirect: false,
    },
    update: {
      key: cfg.aggregator.key,
      hexColor: cfg.aggregator.hexColor,
      commissionRate: new Prisma.Decimal(cfg.aggregator.commissionRate),
      isDirect: false,
      isActive: true,
    },
  });

  await prisma.platform.upsert({
    where: { organizationId_name: { organizationId: org.id, name: cfg.directPlatform.name } },
    create: {
      organizationId: org.id,
      name: cfg.directPlatform.name,
      key: cfg.directPlatform.key,
      hexColor: cfg.directPlatform.hexColor,
      commissionRate: new Prisma.Decimal(0),
      isDirect: true,
    },
    update: { isActive: true },
  });

  const zone = await prisma.deliveryZone.upsert({
    where: { organizationId_name: { organizationId: org.id, name: cfg.zone.name } },
    create: {
      organizationId: org.id,
      name: cfg.zone.name,
      fee: new Prisma.Decimal(cfg.zone.fee),
    },
    update: { fee: new Prisma.Decimal(cfg.zone.fee), isActive: true },
  });

  // 4. Brands & Ingredients
  const brandByName = new Map<string, string>();
  for (let i = 0; i < cfg.brands.length; i++) {
    const b = cfg.brands[i];
    const row = await prisma.brand.upsert({
      where: { organizationId_name: { organizationId: org.id, name: b.name } },
      create: {
        organizationId: org.id,
        name: b.name,
        hexColor: b.hexColor,
        badgeLabel: b.badgeLabel,
        isDefault: i === 0,
      },
      update: {
        hexColor: b.hexColor,
        badgeLabel: b.badgeLabel,
        isDefault: i === 0,
        isActive: true,
      },
    });
    brandByName.set(b.name, row.id);
  }

  const ingByName = new Map<string, { id: string; averageCost: number }>();
  for (const ing of cfg.ingredients) {
    const row = await prisma.ingredient.upsert({
      where: { organizationId_name: { organizationId: org.id, name: ing.name } },
      create: {
        organizationId: org.id,
        name: ing.name,
        consumptionUnit: ing.consumptionUnit,
        purchaseUnit: ing.purchaseUnit,
        conversionFactor: new Prisma.Decimal(ing.conversionFactor),
        currentStock: new Prisma.Decimal(ing.currentStock),
        reorderLevel: new Prisma.Decimal(ing.reorderLevel),
        averageCost: new Prisma.Decimal(ing.averageCost),
      },
      update: {
        currentStock: new Prisma.Decimal(ing.currentStock),
        reorderLevel: new Prisma.Decimal(ing.reorderLevel),
        averageCost: new Prisma.Decimal(ing.averageCost),
        isActive: true,
      },
    });
    ingByName.set(ing.name, { id: row.id, averageCost: ing.averageCost });
  }

  // 5. Categories, Products, BOM Recipes & Channel SKU Mappings
  const productIds: Array<{ id: string; brandId: string; price: number; sku: string }> = [];
  for (const item of cfg.menuItems) {
    const brandId = brandByName.get(item.brandName)!;
    let cat = await prisma.category.findFirst({
      where: { organizationId: org.id, brandId, name: item.categoryName },
    });
    if (!cat) {
      cat = await prisma.category.create({
        data: { organizationId: org.id, brandId, name: item.categoryName, sortOrder: 1 },
      });
    }

    let prod = await prisma.product.findFirst({
      where: { organizationId: org.id, categoryId: cat.id, name: item.productName },
    });
    if (!prod) {
      prod = await prisma.product.create({
        data: {
          organizationId: org.id,
          categoryId: cat.id,
          name: item.productName,
          price: new Prisma.Decimal(item.price),
        },
      });
    }
    productIds.push({ id: prod.id, brandId, price: item.price, sku: item.sku });

    for (const r of item.recipe) {
      const ing = ingByName.get(r.ingredientName);
      if (!ing) continue;
      await prisma.recipeItem.upsert({
        where: {
          organizationId_productId_ingredientId: {
            organizationId: org.id,
            productId: prod.id,
            ingredientId: ing.id,
          },
        },
        create: {
          organizationId: org.id,
          productId: prod.id,
          ingredientId: ing.id,
          quantity: new Prisma.Decimal(r.quantity),
        },
        update: { quantity: new Prisma.Decimal(r.quantity) },
      });
    }

    await prisma.productChannelMapping.upsert({
      where: {
        organizationId_platformId_externalSku: {
          organizationId: org.id,
          platformId: aggregator.id,
          externalSku: item.sku,
        },
      },
      create: {
        organizationId: org.id,
        platformId: aggregator.id,
        productId: prod.id,
        externalSku: item.sku,
        externalName: item.productName,
        isActive: true,
      },
      update: { productId: prod.id, isActive: true },
    });
  }

  // 6. Webhook Config + Sample Logs (Idempotent)
  const existingCfg = await prisma.channelWebhookConfig.findUnique({
    where: { platformId: aggregator.id },
  });
  if (!existingCfg) {
    const keyInfo = generateApiKey();
    const secret = generateWebhookSecret();
    await prisma.channelWebhookConfig.create({
      data: {
        organizationId: org.id,
        platformId: aggregator.id,
        isEnabled: true,
        webhookSecret: secret,
        apiKeyHash: keyInfo.hash,
        apiKeyPrefix: keyInfo.prefix,
        defaultBrandId: productIds[0]?.brandId ?? null,
        outboundUrl: "https://hooks.example.com/demo-callback",
      },
    });
  }

  // 7. Sample Customer & Demo Orders (Live KDS + Delivered Financial COGS)
  const demoCustomer = await prisma.customer.upsert({
    where: { organizationId_phone: { organizationId: org.id, phone: "01055512345" } },
    create: {
      organizationId: org.id,
      name: "Karim Mansour (Demo VIP)",
      phone: "01055512345",
      address: "14 Degla St, Maadi",
      totalOrders: 6,
      lastOrderAt: new Date(),
    },
    update: { lastOrderAt: new Date() },
  });

  const demoOrderNums = [
    `DEMO-${presetKey.toUpperCase()}-001`,
    `DEMO-${presetKey.toUpperCase()}-002`,
  ];

  for (let i = 0; i < demoOrderNums.length; i++) {
    const ordNum = demoOrderNums[i];
    const prod = productIds[i % productIds.length];
    const exists = await prisma.order.findUnique({
      where: { organizationId_orderNumber: { organizationId: org.id, orderNumber: ordNum } },
    });
    if (!exists && prod) {
      const qty = 2;
      const subtotal = prod.price * qty;
      const taxAmount = Math.round(subtotal * (cfg.taxRate / 100) * 100) / 100;
      const comm = Math.round(subtotal * (cfg.aggregator.commissionRate / 100) * 100) / 100;
      const totalCogs = Math.round(subtotal * 0.34 * 100) / 100;

      const order = await prisma.order.create({
        data: {
          organizationId: org.id,
          orderNumber: ordNum,
          externalId: `EXT-${ordNum}`,
          platformId: aggregator.id,
          brandId: prod.brandId,
          customerId: demoCustomer.id,
          zoneId: zone.id,
          cashierId: actor.id,
          status: i === 0 ? OrderStatus.DELIVERED : OrderStatus.PREPARING,
          confirmedAt: new Date(),
          preparingAt: i === 1 ? new Date() : null,
          deliveredAt: i === 0 ? new Date() : null,
          subtotal: new Prisma.Decimal(subtotal),
          deliveryFee: new Prisma.Decimal(cfg.zone.fee),
          taxAmount: new Prisma.Decimal(taxAmount),
          platformCommission: new Prisma.Decimal(comm),
          totalCogs: new Prisma.Decimal(totalCogs),
          paymentMethod: PaymentMethod.ONLINE,
          items: {
            create: [
              {
                productId: prod.id,
                quantity: qty,
                unitPrice: new Prisma.Decimal(prod.price),
                totalPrice: new Prisma.Decimal(subtotal),
                unitCost: new Prisma.Decimal(Math.round((totalCogs / qty) * 100) / 100),
                totalCost: new Prisma.Decimal(totalCogs),
              },
            ],
          },
        },
      });

      await prisma.webhookLog.create({
        data: {
          organizationId: org.id,
          platformId: aggregator.id,
          direction: WebhookDirection.INBOUND,
          eventType: "ORDER_INBOUND",
          channelKey: cfg.aggregator.key,
          externalOrderId: `EXT-${ordNum}`,
          idempotencyKey: `${aggregator.id}:EXT-${ordNum}`,
          payload: { externalOrderId: `EXT-${ordNum}`, sku: prod.sku, quantity: qty },
          httpStatus: 201,
          status: WebhookStatus.PROCESSED,
          orderId: order.id,
        },
      });
    }
  }

  // 8. Sample Failed Webhook Log (ready for live Replay demo)
  const failedExtId = `EXT-DEMO-UNMAPPED-${presetKey.toUpperCase()}`;
  const hasFailedDemo = await prisma.webhookLog.findFirst({
    where: { organizationId: org.id, externalOrderId: failedExtId },
  });
  if (!hasFailedDemo) {
    await prisma.webhookLog.create({
      data: {
        organizationId: org.id,
        platformId: aggregator.id,
        direction: WebhookDirection.INBOUND,
        eventType: "ORDER_INBOUND",
        channelKey: cfg.aggregator.key,
        externalOrderId: failedExtId,
        payload: {
          externalOrderId: failedExtId,
          customer: { name: "Nadia Tariq", phone: "01099887766", address: "Cairo" },
          items: [{ sku: "NEW-PROMO-SKU", quantity: 1 }],
          paymentMethod: "CASH",
        },
        httpStatus: 422,
        status: WebhookStatus.FAILED,
        errorCode: "UNMAPPED_SKU",
        errorMessage: "Unmapped external SKUs: NEW-PROMO-SKU",
      },
    });
  }

  // 9. Sample Staff Attendance & Bonus
  const existingAtt = await prisma.staffAttendance.findFirst({
    where: { organizationId: org.id, userId: actor.id },
  });
  if (!existingAtt) {
    const start = new Date(Date.now() - 8 * 60 * 60 * 1000);
    const end = new Date();
    await prisma.staffAttendance.create({
      data: {
        organizationId: org.id,
        userId: actor.id,
        clockInAt: start,
        clockOutAt: end,
        workedMinutes: 480,
        notes: "Commercial demo shift",
      },
    });

    await prisma.staffAdjustment.create({
      data: {
        organizationId: org.id,
        userId: actor.id,
        type: StaffAdjustmentType.BONUS,
        amount: new Prisma.Decimal(cfg.currencyCode === "EGP" ? 500 : 150),
        reason: "Zero-wastage shift target bonus",
        createdBy: actor.id,
      },
    });
  }

  console.log(`✔ Seeded commercial live demo '${cfg.storeName}' (${presetKey})`);
}

main()
  .catch((err) => {
    console.error("Demo seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
