"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { ChefHat, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type {
  IngredientView,
  ProductRecipeSummaryView,
} from "@/services/inventory";

interface RecipesTabProps {
  currency: string;
  recipes: ProductRecipeSummaryView[];
  ingredients: IngredientView[];
  onRefresh: () => Promise<void>;
}

export function RecipesTab({
  currency,
  recipes,
  ingredients,
  onRefresh,
}: RecipesTabProps) {
  const t = useTranslations("inventory.recipes");
  const tErr = useTranslations("inventory");

  const [search, setSearch] = React.useState("");
  const [editing, setEditing] = React.useState<ProductRecipeSummaryView | null>(null);
  const [draftLines, setDraftLines] = React.useState<
    Array<{ ingredientId: string; quantity: string }>
  >([]);
  const [saving, setSaving] = React.useState(false);

  const ingredientById = React.useMemo(
    () => new Map(ingredients.map((i) => [i.id, i])),
    [ingredients]
  );

  function openEditor(product: ProductRecipeSummaryView) {
    setEditing(product);
    setDraftLines(
      product.items.map((item) => ({
        ingredientId: item.ingredientId,
        quantity: String(item.quantity),
      }))
    );
  }

  function addLine() {
    const firstAvailable = ingredients.find(
      (i) => i.isActive && !draftLines.some((d) => d.ingredientId === i.id)
    ) ?? ingredients[0];
    if (!firstAvailable) return;
    setDraftLines((prev) => [
      ...prev,
      { ingredientId: firstAvailable.id, quantity: "1" },
    ]);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const items = draftLines
        .map((l) => ({
          ingredientId: l.ingredientId,
          quantity: Number(l.quantity),
        }))
        .filter((l) => l.ingredientId && l.quantity > 0);

      const res = await fetch(`/api/inventory/recipes/${editing.productId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || tErr("error"));

      toast.success(t("saved"));
      setEditing(null);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tErr("error"));
    } finally {
      setSaving(false);
    }
  }

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return recipes;
    return recipes.filter(
      (r) =>
        r.productName.toLowerCase().includes(q) ||
        r.brandName.toLowerCase().includes(q)
    );
  }, [recipes, search]);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <ChefHat className="size-5 text-primary" />
              <span>{t("title")}</span>
            </CardTitle>
            <CardDescription>{t("desc")}</CardDescription>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="size-4 text-muted-foreground absolute top-3 start-3 pointer-events-none" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("searchPlaceholder")}
              className="h-10 ps-9"
            />
          </div>
        </CardHeader>
        <CardContent>
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              {t("empty")}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border/70">
              <Table className="table-fixed w-full">
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[26%] min-w-[160px]">{t("cols.product")}</TableHead>
                    <TableHead className="w-[15%] min-w-[110px]">{t("cols.brand")}</TableHead>
                    <TableHead className="w-[13%] min-w-[100px]">{t("cols.sellingPrice")}</TableHead>
                    <TableHead className="w-[14%] min-w-[110px]">{t("cols.recipeCost")}</TableHead>
                    <TableHead className="w-[18%] min-w-[130px]">{t("cols.margin")}</TableHead>
                    <TableHead className="w-[14%] min-w-[110px] text-end">{t("cols.actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((p) => (
                    <TableRow key={p.productId}>
                      <TableCell className="truncate">
                        <div className="font-semibold truncate">{p.productName}</div>
                        <div className="text-xs text-muted-foreground truncate">
                          {p.items.length > 0
                            ? p.items
                                .map((i) => `${i.ingredientName} (${i.quantity} ${i.consumptionUnit})`)
                                .join(" · ")
                            : t("noIngredients")}
                        </div>
                      </TableCell>
                      <TableCell className="truncate">{p.brandName}</TableCell>
                      <TableCell className="font-mono tabular-nums text-xs">
                        {p.sellingPrice.toFixed(2)} {currency}
                      </TableCell>
                      <TableCell className="font-mono tabular-nums text-xs font-semibold text-amber-600 dark:text-amber-400">
                        {p.recipeCost.toFixed(2)} {currency}
                      </TableCell>
                      <TableCell className="font-mono tabular-nums text-xs">
                        <Badge
                          variant="outline"
                          className={
                            p.marginPercent >= 50
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
                              : "bg-sky-500/15 text-sky-700 dark:text-sky-400 border-sky-500/30"
                          }
                        >
                          +{p.unitProfit.toFixed(2)} ({p.marginPercent}%)
                        </Badge>
                      </TableCell>
                      <TableCell className="text-end">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="min-h-11"
                          onClick={() => openEditor(p)}
                        >
                          {t("editRecipe")}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="sm:max-w-xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {t("editRecipe")} — {editing?.productName}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-2">
              {draftLines.map((line, idx) => {
                const ing = ingredientById.get(line.ingredientId);
                return (
                  <div key={idx} className="flex items-center gap-2">
                    <Select
                      value={line.ingredientId}
                      onValueChange={(val) =>
                        setDraftLines((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, ingredientId: val } : row
                          )
                        )
                      }
                    >
                      <SelectTrigger className="h-10 flex-1">
                        <SelectValue placeholder={t("ingredient")} />
                      </SelectTrigger>
                      <SelectContent>
                        {ingredients.map((opt) => (
                          <SelectItem key={opt.id} value={opt.id}>
                            {opt.name} ({opt.consumptionUnit})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <Input
                      type="number"
                      step="any"
                      min="0.0001"
                      value={line.quantity}
                      onChange={(e) =>
                        setDraftLines((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, quantity: e.target.value } : row
                          )
                        )
                      }
                      placeholder={t("quantity", {
                        unit: ing?.consumptionUnit ?? "g",
                      })}
                      className="h-10 w-32 font-mono tabular-nums"
                      dir="ltr"
                      required
                    />

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-10 w-10 min-h-11 min-w-11 text-destructive"
                      onClick={() =>
                        setDraftLines((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label={t("remove")}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                );
              })}

              <Button
                type="button"
                variant="outline"
                className="h-10 min-h-11 gap-1.5"
                onClick={addLine}
                disabled={ingredients.length === 0}
              >
                <Plus className="size-4" />
                <span>{t("addLine")}</span>
              </Button>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button
                type="button"
                variant="outline"
                className="h-10 min-h-11"
                onClick={() => setEditing(null)}
              >
                ×
              </Button>
              <Button type="submit" className="h-10 min-h-11" disabled={saving}>
                {t("saveRecipe")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
