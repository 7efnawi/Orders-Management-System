import { setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { getStoreSettings } from "@/services/storeSettings";
import {
  listIngredients,
  listProductRecipesSummary,
  listPurchaseInvoices,
  listStockMovements,
} from "@/services/inventory";
import { InventoryClient } from "@/components/inventory/inventory-client";

export default async function InventoryPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const user = await requirePageUser();
  if (user.role !== "OWNER" && user.role !== "MANAGER") {
    redirect("/");
  }

  const [ingredientsData, recipes, invoices, movements, settings] =
    await Promise.all([
      listIngredients(user.organizationId, { includeInactive: true }),
      listProductRecipesSummary(user.organizationId),
      listPurchaseInvoices(user.organizationId, 30),
      listStockMovements(user.organizationId, { limit: 60 }),
      getStoreSettings(user.organizationId),
    ]);

  return (
    <InventoryClient
      locale={locale}
      currency={settings.currency}
      initialIngredientsData={ingredientsData}
      initialRecipes={recipes}
      initialInvoices={invoices}
      initialMovements={movements}
    />
  );
}
