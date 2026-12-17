"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { StaffAdjustmentType } from "@/types/enums";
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
  StaffAdjustmentView,
  StaffMemberOverview,
} from "@/services/staff";

interface AdjustmentsTabProps {
  currency: string;
  staff: StaffMemberOverview[];
  adjustments: StaffAdjustmentView[];
  onRefresh: () => Promise<void>;
}

const TYPE_CLASS: Record<StaffAdjustmentType, string> = {
  BONUS: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
  ADVANCE: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30",
  DEDUCTION: "bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30",
};

export function AdjustmentsTab({
  currency,
  staff,
  adjustments,
  onRefresh,
}: AdjustmentsTabProps) {
  const t = useTranslations("staff.adjustments");
  const tErr = useTranslations("staff");

  const activeStaff = React.useMemo(() => staff.filter((s) => s.isActive), [staff]);
  const [userId, setUserId] = React.useState(activeStaff[0]?.id ?? "");
  const [type, setType] = React.useState<StaffAdjustmentType>(StaffAdjustmentType.BONUS);
  const [amount, setAmount] = React.useState("");
  const [reason, setReason] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!userId || !amount || !reason.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/staff/adjustments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          type,
          amount: Number(amount),
          reason: reason.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || tErr("error"));
      toast.success(t("saved"));
      setAmount("");
      setReason("");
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
          <CardTitle className="text-lg">{t("addTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
          >
            <div className="space-y-1.5">
              <Label>{t("employee")}</Label>
              <Select value={userId} onValueChange={setUserId}>
                <SelectTrigger className="h-10 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {activeStaff.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>{t("type")}</Label>
              <Select
                value={type}
                onValueChange={(v) => setType(v as StaffAdjustmentType)}
              >
                <SelectTrigger className="h-10 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.values(StaffAdjustmentType).map((tp) => (
                    <SelectItem key={tp} value={tp}>
                      {t(`types.${tp}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="adj-amount">
                {t("amount")} ({currency})
              </Label>
              <Input
                id="adj-amount"
                type="number"
                step="any"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="h-10 font-mono tabular-nums"
                dir="ltr"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="adj-reason">{t("reason")}</Label>
              <Input
                id="adj-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={t("reasonPlaceholder")}
                className="h-10"
                required
              />
            </div>

            <Button
              type="submit"
              className="h-10 min-h-11 gap-1.5"
              disabled={saving || !userId}
            >
              <Plus className="size-4" />
              <span>{t("submit")}</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          {adjustments.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              {t("empty")}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border/70">
              <Table className="table-fixed w-full">
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[13%] min-w-[100px]">{t("cols.date")}</TableHead>
                    <TableHead className="w-[20%] min-w-[140px]">{t("cols.employee")}</TableHead>
                    <TableHead className="w-[14%] min-w-[110px]">{t("cols.type")}</TableHead>
                    <TableHead className="w-[14%] min-w-[105px]">{t("cols.amount")}</TableHead>
                    <TableHead className="w-[25%] min-w-[150px]">{t("cols.reason")}</TableHead>
                    <TableHead className="w-[14%] min-w-[110px]">{t("cols.createdBy")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {adjustments.map((adj) => (
                    <TableRow key={adj.id}>
                      <TableCell className="font-mono tabular-nums text-xs">
                        {adj.date}
                      </TableCell>
                      <TableCell className="font-semibold truncate">{adj.userName}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={TYPE_CLASS[adj.type]}>
                          {t(`types.${adj.type}`)}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono tabular-nums text-xs font-semibold">
                        {adj.amount.toFixed(2)} {currency}
                      </TableCell>
                      <TableCell className="truncate text-xs text-muted-foreground">
                        {adj.reason}
                      </TableCell>
                      <TableCell className="truncate">{adj.createdByName}</TableCell>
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
