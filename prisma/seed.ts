/**
 * Generic Multi-Industry Workspace Seeder (Phase 3A)
 *
 * Usage:
 *   npx tsx prisma/seed.ts --preset=burger-cafe
 *   npx tsx prisma/seed.ts --preset=cloud-kitchen
 */
import "dotenv/config";
import { Prisma } from "@prisma/client";
import { prisma } from "../src/lib/prisma";
import { ensureDefaultOrganization } from "../src/services/organization";

type PresetKey = "burger-cafe" | "cloud-kitchen" | "general";

const PRESETS: Record<
  PresetKey,
  {
    storeName: string;
    currency: string;
    currencyCode: string;
    taxRate: number;
    brands: Array<{
      name: string;
      hexColor: string;
      badgeLabel: string;
      categories: Array<{
        name: string;
        products: Array<{ name: string; price: number; description?: string }>;
      }>;
    }>;
    platforms: Array<{
      name: string;
      key: string;
      hexColor: string;
      commissionRate: number;
      isDirect: boolean;
    }>;
  }
> = {
  "burger-cafe": {
    storeName: "Smash & Roast Kitchen",
    currency: "ج.م",
    currencyCode: "EGP",
    taxRate: 14,
    brands: [
      {
        name: "Smash Craft Burgers",
        hexColor: "#dc2626",
        badgeLabel: "SC",
        categories: [
          {
            name: "Signature Burgers",
            products: [
              { name: "Double Smash Classic", price: 185, description: "Two beef patties, cheddar, house sauce" },
              { name: "Truffle Swiss Burger", price: 220, description: "Caramelized onions & swiss cheese" },
            ],
          },
          {
            name: "Sides & Fries",
            products: [
              { name: "Loaded Cheese Fries", price: 95 },
              { name: "Crispy Onion Rings", price: 75 },
            ],
          },
        ],
      },
      {
        name: "Roast Specialty Coffee",
        hexColor: "#7c3aed",
        badgeLabel: "RC",
        categories: [
          {
            name: "Iced & Hot Drinks",
            products: [
              { name: "Iced Spanish Latte", price: 90 },
              { name: "Double Espresso", price: 55 },
            ],
          },
        ],
      },
    ],
    platforms: [
      { name: "Direct Phone", key: "phone", hexColor: "#0284c7", commissionRate: 0, isDirect: true },
      { name: "WhatsApp", key: "whatsapp", hexColor: "#16a34a", commissionRate: 0, isDirect: true },
      { name: "Talabat", key: "talabat", hexColor: "#ff5a00", commissionRate: 20, isDirect: false },
      { name: "Elmenus", key: "elmenus", hexColor: "#e21b1b", commissionRate: 18, isDirect: false },
    ],
  },
  "cloud-kitchen": {
    storeName: "Gulf Multi-Brand Kitchen",
    currency: "ر.س",
    currencyCode: "SAR",
    taxRate: 15,
    brands: [
      {
        name: "Flame Shawarma",
        hexColor: "#d97706",
        badgeLabel: "FS",
        categories: [
          {
            name: "Shawarma Boxes",
            products: [
              { name: "Arabic Shawarma Meal", price: 32 },
              { name: "Spicy Chicken Saroukh", price: 24 },
            ],
          },
        ],
      },
      {
        name: "Pasta Lab",
        hexColor: "#059669",
        badgeLabel: "PL",
        categories: [
          {
            name: "Fresh Pasta",
            products: [
              { name: "Chicken Alfredo Fettuccine", price: 46 },
              { name: "Pink Sauce Penne", price: 42 },
            ],
          },
        ],
      },
    ],
    platforms: [
      { name: "HungerStation", key: "hungerstation", hexColor: "#f59e0b", commissionRate: 22, isDirect: false },
      { name: "Jahez", key: "jahez", hexColor: "#e11d48", commissionRate: 20, isDirect: false },
      { name: "WhatsApp Direct", key: "whatsapp", hexColor: "#16a34a", commissionRate: 0, isDirect: true },
    ],
  },
  general: {
    storeName: "Order Control System",
    currency: "ج.م",
    currencyCode: "EGP",
    taxRate: 0,
    brands: [
      {
        name: "Main Kitchen",
        hexColor: "#2563eb",
        badgeLabel: "MK",
        categories: [
          {
            name: "Popular Meals",
            products: [
              { name: "Signature Meal Box", price: 160 },
              { name: "Fresh Beverage", price: 45 },
            ],
          },
        ],
      },
    ],
    platforms: [
      { name: "Direct Phone", key: "phone", hexColor: "#0284c7", commissionRate: 0, isDirect: true },
      { name: "Talabat", key: "talabat", hexColor: "#ff5a00", commissionRate: 20, isDirect: false },
    ],
  },
};

async function main() {
  const arg = process.argv.find((a) => a.startsWith("--preset="));
  const presetKey = (arg?.split("=")[1] as PresetKey) || "burger-cafe";
  const preset = PRESETS[presetKey] ?? PRESETS["burger-cafe"];

  const org = await ensureDefaultOrganization();

  await prisma.storeSettings.upsert({
    where: { organizationId: org.id },
    create: {
      organizationId: org.id,
      storeName: preset.storeName,
      currency: preset.currency,
      currencyCode: preset.currencyCode,
      taxRate: new Prisma.Decimal(preset.taxRate),
      industryPreset: presetKey.replace("-", "_"),
    },
    update: {
      storeName: preset.storeName,
      currency: preset.currency,
      currencyCode: preset.currencyCode,
      taxRate: new Prisma.Decimal(preset.taxRate),
      industryPreset: presetKey.replace("-", "_"),
    },
  });

  for (const p of preset.platforms) {
    await prisma.platform.upsert({
      where: { organizationId_name: { organizationId: org.id, name: p.name } },
      create: {
        organizationId: org.id,
        name: p.name,
        key: p.key,
        hexColor: p.hexColor,
        commissionRate: new Prisma.Decimal(p.commissionRate),
        isDirect: p.isDirect,
        isActive: true,
      },
      update: {
        key: p.key,
        hexColor: p.hexColor,
        commissionRate: new Prisma.Decimal(p.commissionRate),
        isDirect: p.isDirect,
        isActive: true,
      },
    });
  }

  for (const b of preset.brands) {
    const brand = await prisma.brand.upsert({
      where: { organizationId_name: { organizationId: org.id, name: b.name } },
      create: {
        organizationId: org.id,
        name: b.name,
        hexColor: b.hexColor,
        badgeLabel: b.badgeLabel,
        isActive: true,
      },
      update: {
        hexColor: b.hexColor,
        badgeLabel: b.badgeLabel,
        isActive: true,
      },
    });

    for (let idx = 0; idx < b.categories.length; idx++) {
      const catDef = b.categories[idx];
      let category = await prisma.category.findFirst({
        where: { organizationId: org.id, brandId: brand.id, name: catDef.name },
      });
      if (!category) {
        category = await prisma.category.create({
          data: {
            organizationId: org.id,
            brandId: brand.id,
            name: catDef.name,
            sortOrder: idx + 1,
          },
        });
      }

      for (const prodDef of catDef.products) {
        const existingProd = await prisma.product.findFirst({
          where: { organizationId: org.id, categoryId: category.id, name: prodDef.name },
        });
        if (!existingProd) {
          await prisma.product.create({
            data: {
              organizationId: org.id,
              categoryId: category.id,
              name: prodDef.name,
              price: new Prisma.Decimal(prodDef.price),
              description: prodDef.description ?? null,
            },
          });
        }
      }
    }
  }

  console.log(`✔ Seeded generic workspace '${preset.storeName}' (${presetKey})`);
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
