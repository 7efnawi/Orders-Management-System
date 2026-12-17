"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  AlertTriangle,
  Boxes,
  ChefHat,
  Download,
  History,
  Loader2,
  Package,
  PackageX,
  ReceiptText,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type {
  IngredientView,
  ProductRecipeSummaryView,
  PurchaseInvoiceView,
  StockMovementView,
} from "@/services/inventory";
import { IngredientsTab } from "./ingredients-tab";
import { RecipesTab } from "./recipes-tab";
import { PurchasesTab } from "./purchases-tab";
import { MovementsTab } from "./movements-tab";

interface InventoryClientProps {
  locale: string;
  currency: string;
  initialIngredientsData: {
    ingredients: IngredientView[];
    stats: {
      totalIngredients: number;
      totalValuation: number;
      lowStockCount: number;
      outOfStockCount: number;
    };
  };
  initialRecipes: ProductRecipeSummaryView[];
  initialInvoices: PurchaseInvoiceView[];
  initialMovements: StockMovementView[];
}

type TabKey = "ingredients" | "recipes" | "purchases" | "movements";

export function InventoryClient({
  locale,
  currency,
  initialIngredientsData,
  initialRecipes,
  initialInvoices,
  initialMovements,
}: InventoryClientProps) {
  const t = useTranslations("inventory");

  const [activeTab, setActiveTab] = React.useState<TabKey>("ingredients");
  const [ingredients, setIngredients] = React.useState<IngredientView[]>(
    initialIngredientsData.ingredients
  );
  const [stats, setStats] = React.useState(initialIngredientsData.stats);
  const [recipes, setRecipes] = React.useState<ProductRecipeSummaryView[]>(
    initialRecipes
  );
  const [invoices, setInvoices] = React.useState<PurchaseInvoiceView[]>(
    initialInvoices
  );
  const [movements, setMovements] = React.useState<StockMovementView[]>(
    initialMovements
  );
  const [isExporting, setIsExporting] = React.useState(false);

  const refreshIngredients = React.useCallback(async () => {
    const res = await fetch("/api/inventory/ingredients?includeInactive=true");
    if (res.ok) {
      const data = await res.json();
      setIngredients(data.ingredients ?? []);
      if (data.stats) setStats(data.stats);
    }
  }, []);

  const refreshAll = React.useCallback(async () => {
    const [ingRes, purRes, movRes] = await Promise.all([
      fetch("/api/inventory/ingredients?includeInactive=true"),
      fetch("/api/inventory/purchases"),
      fetch("/api/inventory/movements"),
    ]);
    if (ingRes.ok) {
      const d = await ingRes.json();
      setIngredients(d.ingredients ?? []);
      if (d.stats) setStats(d.stats);
    }
    if (purRes.ok) {
      const d = await purRes.json();
      setInvoices(d.invoices ?? []);
    }
    if (movRes.ok) {
      const d = await movRes.json();
      setMovements(d.movements ?? []);
    }
  }, []);

  const refreshRecipes = React.useCallback(async () => {
    const list = await Promise.all(
      recipes.map(async (r) => {
        const res = await fetch(`/api/inventory/recipes/${r.productId}`);
        if (!res.ok) return r;
        const data = await res.json();
        return data.recipe ?? r;
      })
    );
    setRecipes(list);
  }, [recipes]);

  async function handleExportExcel() {
    setIsExporting(true);
    try {
      const res = await fetch(`/api/inventory/export?locale=${locale}`);
      if (!res.ok) throw new Error(t("error"));
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `inventory-${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("error"));
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1536px] p-4 sm:p-6 lg:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Package className="size-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{t("title")}</h1>
            <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          className="h-10 min-h-11 gap-2 shrink-0"
          disabled={isExporting}
          onClick={handleExportExcel}
        >
          {isExporting ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Download className="size-4" />
          )}
          <span>{isExporting ? t("exporting") : t("exportExcel")}</span>
        </Button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">{t("kpi.totalIngredients")}</p>
              <p className="text-2xl font-bold font-mono tabular-nums mt-1">
                {stats.totalIngredients}
              </p>
            </div>
            <Boxes className="size-5 text-muted-foreground" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">{t("kpi.totalValuation")}</p>
              <p className="text-2xl font-bold font-mono tabular-nums mt-1 text-emerald-600 dark:text-emerald-400">
                {stats.totalValuation.toFixed(2)} {currency}
              </p>
            </div>
            <Wallet className="size-5 text-emerald-600 dark:text-emerald-400" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">{t("kpi.lowStock")}</p>
              <p className="text-2xl font-bold font-mono tabular-nums mt-1 text-amber-600 dark:text-amber-400">
                {stats.lowStockCount}
              </p>
            </div>
            <AlertTriangle className="size-5 text-amber-600 dark:text-amber-400" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">{t("kpi.outOfStock")}</p>
              <p className="text-2xl font-bold font-mono tabular-nums mt-1 text-rose-600 dark:text-rose-400">
                {stats.outOfStockCount}
              </p>
            </div>
            <PackageX className="size-5 text-rose-600 dark:text-rose-400" />
          </CardContent>
        </Card>
      </div>

      {/* Tabs (>=44px touch targets) */}
      <div className="flex flex-wrap gap-2 border-b border-border/70 pb-3">
        <Button
          type="button"
          variant={activeTab === "ingredients" ? "default" : "outline"}
          className="h-10 min-h-11 gap-2"
          onClick={() => setActiveTab("ingredients")}
        >
          <Boxes className="size-4" />
          <span>{t("tabs.ingredients")}</span>
        </Button>

        <Button
          type="button"
          variant={activeTab === "recipes" ? "default" : "outline"}
          className="h-10 min-h-11 gap-2"
          onClick={() => setActiveTab("recipes")}
        >
          <ChefHat className="size-4" />
          <span>{t("tabs.recipes")}</span>
        </Button>

        <Button
          type="button"
          variant={activeTab === "purchases" ? "default" : "outline"}
          className="h-10 min-h-11 gap-2"
          onClick={() => setActiveTab("purchases")}
        >
          <ReceiptText className="size-4" />
          <span>{t("tabs.purchases")}</span>
        </Button>

        <Button
          type="button"
          variant={activeTab === "movements" ? "default" : "outline"}
          className="h-10 min-h-11 gap-2"
          onClick={() => setActiveTab("movements")}
        >
          <History className="size-4" />
          <span>{t("tabs.movements")}</span>
        </Button>
      </div>

      {activeTab === "ingredients" && (
        <IngredientsTab
          currency={currency}
          ingredients={ingredients}
          onRefresh={refreshIngredients}
        />
      )}

      {activeTab === "recipes" && (
        <RecipesTab
          currency={currency}
          recipes={recipes}
          ingredients={ingredients}
          onRefresh={refreshRecipes}
        />
      )}

      {activeTab === "purchases" && (
        <PurchasesTab
          currency={currency}
          ingredients={ingredients}
          invoices={invoices}
          onRefresh={refreshAll}
        />
      )}

      {activeTab === "movements" && (
        <MovementsTab
          ingredients={ingredients}
          movements={movements}
          onRefresh={refreshAll}
        />
      )}
    </div>
  );
}
