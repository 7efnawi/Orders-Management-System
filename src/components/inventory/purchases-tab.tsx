"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Plus, ReceiptText, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import type {
  IngredientView,
  PurchaseInvoiceView,
} from "@/services/inventory";

interface PurchasesTabProps {
  currency: string;
  ingredients: IngredientView[];
  invoices: PurchaseInvoiceView[];
  onRefresh: () => Promise<void>;
}

export function PurchasesTab({
  currency,
  ingredients,
  invoices,
  onRefresh,
}: PurchasesTabProps) {
  const t = useTranslations("inventory.purchases");
  const tErr = useTranslations("inventory");

  const [supplierName, setSupplierName] = React.useState("");
  const [invoiceNumber, setInvoiceNumber] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [lines, setLines] = React.useState<
    Array<{ ingredientId: string; purchaseQuantity: string; totalCost: string }>
  >(() =>
    ingredients[0]
      ? [{ ingredientId: ingredients[0].id, purchaseQuantity: "1", totalCost: "0" }]
      : []
  );
  const [saving, setSaving] = React.useState(false);

  const ingById = React.useMemo(
    () => new Map(ingredients.map((i) => [i.id, i])),
    [ingredients]
  );

  function addLine() {
    if (!ingredients[0]) return;
    setLines((prev) => [
      ...prev,
      { ingredientId: ingredients[0].id, purchaseQuantity: "1", totalCost: "0" },
    ]);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!supplierName.trim() || lines.length === 0) return;
    setSaving(true);
    try {
      const payloadItems = lines.map((l) => ({
        ingredientId: l.ingredientId,
        purchaseQuantity: Number(l.purchaseQuantity),
        totalCost: Number(l.totalCost),
      }));

      const res = await fetch("/api/inventory/purchases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          supplierName: supplierName.trim(),
          invoiceNumber: invoiceNumber.trim() || null,
          notes: notes.trim() || null,
          items: payloadItems,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || tErr("error"));

      toast.success(t("saved"));
      setSupplierName("");
      setInvoiceNumber("");
      setNotes("");
      setLines(
        ingredients[0]
          ? [{ ingredientId: ingredients[0].id, purchaseQuantity: "1", totalCost: "0" }]
          : []
      );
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
            <ReceiptText className="size-5 text-primary" />
            <span>{t("title")}</span>
          </CardTitle>
          <CardDescription>{t("desc")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="pur-supplier">{t("supplierName")}</Label>
                <Input
                  id="pur-supplier"
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  placeholder={t("supplierPlaceholder")}
                  className="h-10"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pur-invno">{t("invoiceNumber")}</Label>
                <Input
                  id="pur-invno"
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  className="h-10 font-mono"
                  dir="ltr"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pur-notes">{t("notes")}</Label>
                <Input
                  id="pur-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="h-10"
                />
              </div>
            </div>

            <div className="space-y-2">
              {lines.map((line, idx) => {
                const ing = ingById.get(line.ingredientId);
                return (
                  <div
                    key={idx}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                  >
                    <div className="sm:col-span-5">
                      <Select
                        value={line.ingredientId}
                        onValueChange={(val) =>
                          setLines((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, ingredientId: val } : row
                            )
                          )
                        }
                      >
                        <SelectTrigger className="h-10 w-full">
                          <SelectValue placeholder={t("ingredient")} />
                        </SelectTrigger>
                        <SelectContent>
                          {ingredients.map((opt) => (
                            <SelectItem key={opt.id} value={opt.id}>
                              {opt.name} ({opt.purchaseUnit})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="sm:col-span-3">
                      <Input
                        type="number"
                        step="any"
                        min="0.0001"
                        value={line.purchaseQuantity}
                        onChange={(e) =>
                          setLines((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, purchaseQuantity: e.target.value } : row
                            )
                          )
                        }
                        placeholder={t("purchaseQty", {
                          unit: ing?.purchaseUnit ?? "kg",
                        })}
                        className="h-10 font-mono tabular-nums"
                        dir="ltr"
                        required
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <Input
                        type="number"
                        step="any"
                        min="0"
                        value={line.totalCost}
                        onChange={(e) =>
                          setLines((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, totalCost: e.target.value } : row
                            )
                          )
                        }
                        placeholder={`${t("lineTotalCost")} (${currency})`}
                        className="h-10 font-mono tabular-nums"
                        dir="ltr"
                        required
                      />
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-10 w-10 min-h-11 min-w-11 text-destructive"
                        disabled={lines.length <= 1}
                        onClick={() =>
                          setLines((prev) => prev.filter((_, i) => i !== idx))
                        }
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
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

                <Button
                  type="submit"
                  className="h-10 min-h-11"
                  disabled={saving || lines.length === 0}
                >
                  {t("submit")}
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t("historyTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          {invoices.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              {t("empty")}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border/70">
              <Table className="table-fixed w-full">
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[18%] min-w-[130px]">{t("cols.date")}</TableHead>
                    <TableHead className="w-[24%] min-w-[150px]">{t("cols.supplier")}</TableHead>
                    <TableHead className="w-[16%] min-w-[110px]">{t("cols.invoiceNo")}</TableHead>
                    <TableHead className="w-[12%] min-w-[90px]">{t("cols.itemsCount")}</TableHead>
                    <TableHead className="w-[15%] min-w-[110px]">{t("cols.totalCost")}</TableHead>
                    <TableHead className="w-[15%] min-w-[110px]">{t("cols.createdBy")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices.map((inv) => (
                    <TableRow key={inv.id}>
                      <TableCell className="font-mono tabular-nums text-xs">
                        {new Date(inv.purchasedAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="font-semibold truncate">{inv.supplierName}</TableCell>
                      <TableCell className="font-mono text-xs truncate">
                        {inv.invoiceNumber || "—"}
                      </TableCell>
                      <TableCell className="font-mono tabular-nums text-xs">
                        {inv.items.length}
                      </TableCell>
                      <TableCell className="font-mono tabular-nums text-xs font-semibold">
                        {inv.totalCost.toFixed(2)} {currency}
                      </TableCell>
                      <TableCell className="truncate">{inv.createdByName}</TableCell>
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
