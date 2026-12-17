"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Plus, Search, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { IngredientView } from "@/services/inventory";

interface IngredientsTabProps {
  currency: string;
  ingredients: IngredientView[];
  onRefresh: () => Promise<void>;
}

const STATUS_BADGE_MAP: Record<"OK" | "LOW" | "OUT", string> = {
  OK: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
  LOW: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30",
  OUT: "bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30",
};

export function IngredientsTab({
  currency,
  ingredients,
  onRefresh,
}: IngredientsTabProps) {
  const t = useTranslations("inventory.ingredients");
  const tErr = useTranslations("inventory");

  const [name, setName] = React.useState("");
  const [consumptionUnit, setConsumptionUnit] = React.useState("g");
  const [purchaseUnit, setPurchaseUnit] = React.useState("kg");
  const [conversionFactor, setConversionFactor] = React.useState("1000");
  const [openingStock, setOpeningStock] = React.useState("0");
  const [reorderLevel, setReorderLevel] = React.useState("0");
  const [initialCost, setInitialCost] = React.useState("0");
  const [saving, setSaving] = React.useState(false);

  const [search, setSearch] = React.useState("");
  const [editingIng, setEditingIng] = React.useState<IngredientView | null>(null);
  const [editReorder, setEditReorder] = React.useState("0");
  const [updating, setUpdating] = React.useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/inventory/ingredients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          consumptionUnit: consumptionUnit.trim() || "g",
          purchaseUnit: purchaseUnit.trim() || "kg",
          conversionFactor: Math.max(0.0001, Number(conversionFactor) || 1),
          currentStock: Number(openingStock) || 0,
          reorderLevel: Math.max(0, Number(reorderLevel) || 0),
          averageCost: Math.max(0, Number(initialCost) || 0),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || tErr("error"));
      toast.success(t("added"));
      setName("");
      setOpeningStock("0");
      setReorderLevel("0");
      setInitialCost("0");
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tErr("error"));
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveThreshold(e: React.FormEvent) {
    e.preventDefault();
    if (!editingIng) return;
    setUpdating(true);
    try {
      const res = await fetch(`/api/inventory/ingredients/${editingIng.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reorderLevel: Math.max(0, Number(editReorder) || 0),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || tErr("error"));
      toast.success(t("updated"));
      setEditingIng(null);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tErr("error"));
    } finally {
      setUpdating(false);
    }
  }

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return ingredients;
    return ingredients.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.consumptionUnit.toLowerCase().includes(q) ||
        i.purchaseUnit.toLowerCase().includes(q)
    );
  }, [ingredients, search]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t("addTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleCreate}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end"
          >
            <div className="space-y-1.5">
              <Label htmlFor="ing-name">{t("name")}</Label>
              <Input
                id="ing-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t("namePlaceholder")}
                className="h-10"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ing-cunit">{t("consumptionUnit")}</Label>
              <Input
                id="ing-cunit"
                value={consumptionUnit}
                onChange={(e) => setConsumptionUnit(e.target.value)}
                className="h-10 font-mono"
                dir="ltr"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ing-punit">{t("purchaseUnit")}</Label>
              <Input
                id="ing-punit"
                value={purchaseUnit}
                onChange={(e) => setPurchaseUnit(e.target.value)}
                className="h-10 font-mono"
                dir="ltr"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ing-conv">{t("conversionFactor")}</Label>
              <Input
                id="ing-conv"
                type="number"
                step="any"
                min="0.0001"
                value={conversionFactor}
                onChange={(e) => setConversionFactor(e.target.value)}
                className="h-10 font-mono tabular-nums"
                dir="ltr"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ing-open">{t("openingStock")}</Label>
              <Input
                id="ing-open"
                type="number"
                step="any"
                value={openingStock}
                onChange={(e) => setOpeningStock(e.target.value)}
                className="h-10 font-mono tabular-nums"
                dir="ltr"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ing-reorder">{t("reorderLevel")}</Label>
              <Input
                id="ing-reorder"
                type="number"
                step="any"
                min="0"
                value={reorderLevel}
                onChange={(e) => setReorderLevel(e.target.value)}
                className="h-10 font-mono tabular-nums"
                dir="ltr"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ing-cost">
                {t("initialCost")} ({currency})
              </Label>
              <Input
                id="ing-cost"
                type="number"
                step="any"
                min="0"
                value={initialCost}
                onChange={(e) => setInitialCost(e.target.value)}
                className="h-10 font-mono tabular-nums"
                dir="ltr"
              />
            </div>

            <Button type="submit" className="h-10 min-h-11 gap-1.5" disabled={saving}>
              <Plus className="size-4" />
              <span>{saving ? t("saving") : t("addBtn")}</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="relative max-w-md">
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
                    <TableHead className="w-[20%] min-w-[140px]">{t("cols.name")}</TableHead>
                    <TableHead className="w-[14%] min-w-[110px]">{t("cols.stock")}</TableHead>
                    <TableHead className="w-[14%] min-w-[120px]">{t("cols.uom")}</TableHead>
                    <TableHead className="w-[11%] min-w-[95px]">{t("cols.reorder")}</TableHead>
                    <TableHead className="w-[13%] min-w-[110px]">{t("cols.avgCost")}</TableHead>
                    <TableHead className="w-[12%] min-w-[100px]">{t("cols.value")}</TableHead>
                    <TableHead className="w-[9%] min-w-[85px]">{t("cols.status")}</TableHead>
                    <TableHead className="w-[7%] min-w-[70px] text-end">{t("cols.actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((ing) => (
                    <TableRow key={ing.id}>
                      <TableCell className="font-semibold truncate">{ing.name}</TableCell>
                      <TableCell className="font-mono tabular-nums text-xs">
                        {ing.currentStock.toLocaleString()} {ing.consumptionUnit}
                      </TableCell>
                      <TableCell className="font-mono tabular-nums text-xs text-muted-foreground">
                        1 {ing.purchaseUnit} = {ing.conversionFactor} {ing.consumptionUnit}
                      </TableCell>
                      <TableCell className="font-mono tabular-nums text-xs">
                        {ing.reorderLevel} {ing.consumptionUnit}
                      </TableCell>
                      <TableCell className="font-mono tabular-nums text-xs">
                        {ing.averageCost.toFixed(4)} {currency}
                      </TableCell>
                      <TableCell className="font-mono tabular-nums text-xs font-semibold">
                        {ing.stockValue.toFixed(2)} {currency}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={STATUS_BADGE_MAP[ing.status]}>
                          {t(`statuses.${ing.status}`)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-end">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="min-h-11 px-2"
                          aria-label={t("editReorder")}
                          onClick={() => {
                            setEditingIng(ing);
                            setEditReorder(String(ing.reorderLevel));
                          }}
                        >
                          <SlidersHorizontal className="size-4" />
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

      <Dialog
        open={Boolean(editingIng)}
        onOpenChange={(open) => !open && setEditingIng(null)}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>
              {t("editReorder")} — {editingIng?.name}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveThreshold} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-reorder-val">
                {t("reorderLevel")} ({editingIng?.consumptionUnit})
              </Label>
              <Input
                id="edit-reorder-val"
                type="number"
                step="any"
                min="0"
                value={editReorder}
                onChange={(e) => setEditReorder(e.target.value)}
                className="h-10 font-mono tabular-nums"
                dir="ltr"
                required
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                className="h-10 min-h-11"
                onClick={() => setEditingIng(null)}
              >
                ×
              </Button>
              <Button type="submit" className="h-10 min-h-11" disabled={updating}>
                {updating ? t("saving") : t("editReorder")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
