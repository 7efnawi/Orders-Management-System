"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { AlertOctagon } from "lucide-react";
import { StockMovementType } from "@/types/enums";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import type { IngredientView, StockMovementView } from "@/services/inventory";

interface MovementsTabProps {
  ingredients: IngredientView[];
  movements: StockMovementView[];
  onRefresh: () => Promise<void>;
}

export function MovementsTab({
  ingredients,
  movements,
  onRefresh,
}: MovementsTabProps) {
  const t = useTranslations("inventory.movements");
  const tErr = useTranslations("inventory");

  const [ingredientId, setIngredientId] = React.useState(ingredients[0]?.id ?? "");
  const [type, setType] = React.useState<
    "WASTAGE" | "STOCKTAKE_ADJUSTMENT" | "RETURN_RESTOCK"
  >("WASTAGE");
  const [direction, setDirection] = React.useState<"IN" | "OUT">("OUT");
  const [quantity, setQuantity] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!ingredientId || !quantity || !notes.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/inventory/movements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ingredientId,
          type,
          direction: type === "STOCKTAKE_ADJUSTMENT" ? direction : undefined,
          quantity: Number(quantity),
          notes: notes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || tErr("error"));
      toast.success(t("saved"));
      setQuantity("");
      setNotes("");
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tErr("error"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <AlertOctagon className="size-5 text-primary" />
            <span>{t("title")}</span>
          </CardTitle>
          <CardDescription>{t("desc")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
          >
            <div className="space-y-1.5">
              <Label>{t("ingredient")}</Label>
              <Select value={ingredientId} onValueChange={setIngredientId}>
                <SelectTrigger className="h-10 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ingredients.map((i) => (
                    <SelectItem key={i.id} value={i.id}>
                      {i.name} ({i.consumptionUnit})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>{t("type")}</Label>
              <Select
                value={type}
                onValueChange={(v) =>
                  setType(v as "WASTAGE" | "STOCKTAKE_ADJUSTMENT" | "RETURN_RESTOCK")
                }
              >
                <SelectTrigger className="h-10 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={StockMovementType.WASTAGE}>
                    {t("types.WASTAGE")}
                  </SelectItem>
                  <SelectItem value={StockMovementType.STOCKTAKE_ADJUSTMENT}>
                    {t("types.STOCKTAKE_ADJUSTMENT")}
                  </SelectItem>
                  <SelectItem value={StockMovementType.RETURN_RESTOCK}>
                    {t("types.RETURN_RESTOCK")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {type === "STOCKTAKE_ADJUSTMENT" && (
              <div className="space-y-1.5">
                <Label>{t("direction")}</Label>
                <Select
                  value={direction}
                  onValueChange={(v) => setDirection(v as "IN" | "OUT")}
                >
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="OUT">{t("directionOut")}</SelectItem>
                    <SelectItem value="IN">{t("directionIn")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="mov-qty">{t("quantity")}</Label>
              <Input
                id="mov-qty"
                type="number"
                step="any"
                min="0.0001"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="h-10 font-mono tabular-nums"
                dir="ltr"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="mov-notes">{t("notes")}</Label>
              <Input
                id="mov-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t("notesPlaceholder")}
                className="h-10"
                required
              />
            </div>

            <Button
              type="submit"
              className="h-10 min-h-11"
              disabled={saving || !ingredientId}
            >
              {t("submit")}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          {movements.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              {t("empty")}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border/70">
              <Table className="table-fixed w-full">
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[15%] min-w-[125px]">{t("cols.time")}</TableHead>
                    <TableHead className="w-[18%] min-w-[130px]">{t("cols.ingredient")}</TableHead>
                    <TableHead className="w-[14%] min-w-[110px]">{t("cols.type")}</TableHead>
                    <TableHead className="w-[12%] min-w-[95px]">{t("cols.delta")}</TableHead>
                    <TableHead className="w-[12%] min-w-[95px]">{t("cols.balance")}</TableHead>
                    <TableHead className="w-[17%] min-w-[130px]">{t("cols.notes")}</TableHead>
                    <TableHead className="w-[12%] min-w-[100px]">{t("cols.actor")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {movements.map((m) => (
                    <TableRow key={m.id}>
                      <TableCell className="font-mono tabular-nums text-xs truncate">
                        {new Date(m.createdAt).toLocaleString()}
                      </TableCell>
                      <TableCell className="font-semibold truncate">
                        {m.ingredientName}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">
                          {t(`types.${m.type}`)}
                        </Badge>
                      </TableCell>
                      <TableCell
                        className={`font-mono tabular-nums text-xs font-semibold ${
                          m.quantityDelta >= 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        }`}
                        dir="ltr"
                      >
                        {m.quantityDelta >= 0 ? "+" : ""}
                        {m.quantityDelta} {m.consumptionUnit}
                      </TableCell>
                      <TableCell className="font-mono tabular-nums text-xs">
                        {m.balanceAfter} {m.consumptionUnit}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground truncate">
                        {m.orderNumber ? `${m.orderNumber} · ` : ""}
                        {m.notes || "—"}
                      </TableCell>
                      <TableCell className="truncate">{m.createdByName}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
