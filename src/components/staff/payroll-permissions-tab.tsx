"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { LogIn, LogOut, Shield, SlidersHorizontal } from "lucide-react";
import { STAFF_PERMISSIONS, type StaffPermission } from "@/lib/payroll";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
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
import type { StaffMemberOverview } from "@/services/staff";

interface PayrollPermissionsTabProps {
  currency: string;
  staff: StaffMemberOverview[];
  onRefresh: () => Promise<void>;
}

export function PayrollPermissionsTab({
  currency,
  staff,
  onRefresh,
}: PayrollPermissionsTabProps) {
  const t = useTranslations("staff.payroll");
  const tRoles = useTranslations("roles");
  const tErr = useTranslations("staff");

  const [editing, setEditing] = React.useState<StaffMemberOverview | null>(null);
  const [baseSalary, setBaseSalary] = React.useState("0");
  const [hourlyRate, setHourlyRate] = React.useState("0");
  const [permissions, setPermissions] = React.useState<StaffPermission[]>([]);
  const [saving, setSaving] = React.useState(false);
  const [togglingId, setTogglingId] = React.useState<string | null>(null);

  function openEditor(member: StaffMemberOverview) {
    setEditing(member);
    setBaseSalary(String(member.baseSalary));
    setHourlyRate(String(member.hourlyRate));
    setPermissions([...member.permissions]);
  }

  function togglePerm(perm: StaffPermission, checked: boolean) {
    setPermissions((prev) =>
      checked ? Array.from(new Set([...prev, perm])) : prev.filter((p) => p !== perm)
    );
  }

  async function handleSaveCompensation(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/staff/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          baseSalary: Math.max(0, Number(baseSalary) || 0),
          hourlyRate: Math.max(0, Number(hourlyRate) || 0),
          permissions,
        }),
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

  async function handleClockToggle(member: StaffMemberOverview) {
    setTogglingId(member.id);
    try {
      if (member.isClockedIn && member.activeAttendanceId) {
        const res = await fetch(
          `/api/staff/attendance/${member.activeAttendanceId}/clock-out`,
          { method: "POST" }
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || tErr("error"));
      } else {
        const res = await fetch("/api/staff/attendance/clock-in", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: member.id }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || tErr("error"));
      }
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tErr("error"));
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <>
      <Card>
        <CardContent className="pt-6">
          <div className="overflow-x-auto rounded-lg border border-border/70">
            <Table className="table-fixed w-full">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[18%] min-w-[140px]">{t("cols.name")}</TableHead>
                  <TableHead className="w-[10%] min-w-[85px]">{t("cols.role")}</TableHead>
                  <TableHead className="w-[12%] min-w-[105px]">{t("cols.shifts")}</TableHead>
                  <TableHead className="w-[8%] min-w-[75px]">{t("cols.orders")}</TableHead>
                  <TableHead className="w-[13%] min-w-[110px]">{t("cols.base")}</TableHead>
                  <TableHead className="w-[12%] min-w-[105px]">{t("cols.adjustments")}</TableHead>
                  <TableHead className="w-[11%] min-w-[100px]">{t("cols.netPay")}</TableHead>
                  <TableHead className="w-[8%] min-w-[85px]">{t("cols.status")}</TableHead>
                  <TableHead className="w-[8%] min-w-[95px] text-end">{t("cols.actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {staff.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell className="truncate">
                      <div className="font-semibold truncate">{m.name}</div>
                      {m.permissions.length > 0 && (
                        <div className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                          <Shield className="size-3" />
                          <span>{m.permissions.length}</span>
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">
                        {tRoles(m.role)}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono tabular-nums text-xs">
                      {m.totalShifts} · {m.totalHours}h
                    </TableCell>
                    <TableCell className="font-mono tabular-nums text-xs">
                      {m.ordersHandled}
                    </TableCell>
                    <TableCell className="font-mono tabular-nums text-xs">
                      {m.baseSalary.toFixed(0)} / {m.hourlyRate.toFixed(0)}
                    </TableCell>
                    <TableCell className="font-mono tabular-nums text-xs">
                      <span className="text-emerald-600 dark:text-emerald-400">
                        +{m.bonuses.toFixed(0)}
                      </span>{" "}
                      /{" "}
                      <span className="text-rose-600 dark:text-rose-400">
                        -{(m.advances + m.deductions).toFixed(0)}
                      </span>
                    </TableCell>
                    <TableCell className="font-mono tabular-nums text-xs font-bold">
                      {m.netPay.toFixed(2)} {currency}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={m.isClockedIn ? "default" : "secondary"}
                        className="text-xs"
                      >
                        {m.isClockedIn ? t("clockedIn") : t("offShift")}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-end">
                      <div className="inline-flex items-center gap-1">
                        {m.isActive && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="min-h-11 px-2"
                            disabled={togglingId === m.id}
                            aria-label={m.isClockedIn ? t("clockOut") : t("clockIn")}
                            onClick={() => handleClockToggle(m)}
                          >
                            {m.isClockedIn ? (
                              <LogOut className="size-4 text-rose-600" />
                            ) : (
                              <LogIn className="size-4 text-emerald-600" />
                            )}
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="min-h-11 px-2"
                          aria-label={t("editTitle")}
                          onClick={() => openEditor(m)}
                        >
                          <SlidersHorizontal className="size-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="sm:max-w-md max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {t("editTitle")} — {editing?.name}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveCompensation} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="st-base">
                  {t("baseSalary")} ({currency})
                </Label>
                <Input
                  id="st-base"
                  type="number"
                  step="any"
                  min="0"
                  value={baseSalary}
                  onChange={(e) => setBaseSalary(e.target.value)}
                  className="h-10 font-mono tabular-nums"
                  dir="ltr"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="st-hourly">
                  {t("hourlyRate")} ({currency})
                </Label>
                <Input
                  id="st-hourly"
                  type="number"
                  step="any"
                  min="0"
                  value={hourlyRate}
                  onChange={(e) => setHourlyRate(e.target.value)}
                  className="h-10 font-mono tabular-nums"
                  dir="ltr"
                />
              </div>
            </div>

            <div className="space-y-2 rounded-lg border p-3">
              <Label className="text-xs font-semibold">{t("permissionsLabel")}</Label>
              {STAFF_PERMISSIONS.map((perm) => (
                <div key={perm} className="flex items-center justify-between gap-3">
                  <Label htmlFor={`perm-${perm}`} className="text-xs cursor-pointer">
                    {t(`permissions.${perm}`)}
                  </Label>
                  <Switch
                    id={`perm-${perm}`}
                    checked={permissions.includes(perm)}
                    onCheckedChange={(checked) => togglePerm(perm, checked)}
                  />
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                className="h-10 min-h-11"
                onClick={() => setEditing(null)}
              >
                ×
              </Button>
              <Button type="submit" className="h-10 min-h-11" disabled={saving}>
                {t("saveBtn")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
