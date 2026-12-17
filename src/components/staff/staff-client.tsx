"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  Clock,
  DollarSign,
  Download,
  Loader2,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import type {
  StaffAdjustmentView,
  StaffAttendanceView,
  StaffMemberOverview,
} from "@/services/staff";
import { PayrollPermissionsTab } from "./payroll-permissions-tab";
import { AttendanceTab } from "./attendance-tab";
import { AdjustmentsTab } from "./adjustments-tab";

interface StaffClientProps {
  locale: string;
  currency: string;
  initialOverview: {
    monthLabel: string;
    staff: StaffMemberOverview[];
    stats: {
      totalStaff: number;
      clockedInNow: number;
      totalMonthlyHours: number;
      totalNetPayroll: number;
    };
  };
  initialAttendances: StaffAttendanceView[];
  initialAdjustments: StaffAdjustmentView[];
}

type TabKey = "payroll" | "attendance" | "adjustments";

export function StaffClient({
  locale,
  currency,
  initialOverview,
  initialAttendances,
  initialAdjustments,
}: StaffClientProps) {
  const t = useTranslations("staff");

  const [activeTab, setActiveTab] = React.useState<TabKey>("payroll");
  const [month, setMonth] = React.useState(initialOverview.monthLabel);
  const [staff, setStaff] = React.useState<StaffMemberOverview[]>(
    initialOverview.staff
  );
  const [stats, setStats] = React.useState(initialOverview.stats);
  const [attendances, setAttendances] = React.useState<StaffAttendanceView[]>(
    initialAttendances
  );
  const [adjustments, setAdjustments] = React.useState<StaffAdjustmentView[]>(
    initialAdjustments
  );
  const [isExporting, setIsExporting] = React.useState(false);

  const refreshData = React.useCallback(async (targetMonth = month) => {
    const res = await fetch(
      `/api/staff?month=${encodeURIComponent(targetMonth)}`
    );
    if (!res.ok) return;
    const data = await res.json();
    if (data.staff) setStaff(data.staff);
    if (data.stats) setStats(data.stats);
    if (data.attendances) setAttendances(data.attendances);
    if (data.adjustments) setAdjustments(data.adjustments);
  }, [month]);

  async function handleMonthChange(nextMonth: string) {
    setMonth(nextMonth);
    await refreshData(nextMonth);
  }

  async function handleExportExcel() {
    setIsExporting(true);
    try {
      const res = await fetch(
        `/api/staff/export?month=${encodeURIComponent(month)}&locale=${locale}`
      );
      if (!res.ok) throw new Error(t("error"));
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `payroll-${month}.xlsx`;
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
            <UserCheck className="size-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{t("title")}</h1>
            <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="month"
            value={month}
            onChange={(e) => handleMonthChange(e.target.value)}
            aria-label={t("monthLabel")}
            className="h-10 w-44 font-mono"
            dir="ltr"
          />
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
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">{t("kpi.totalStaff")}</p>
              <p className="text-2xl font-bold font-mono tabular-nums mt-1">
                {stats.totalStaff}
              </p>
            </div>
            <Users className="size-5 text-muted-foreground" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">{t("kpi.clockedInNow")}</p>
              <p className="text-2xl font-bold font-mono tabular-nums mt-1 text-emerald-600 dark:text-emerald-400">
                {stats.clockedInNow}
              </p>
            </div>
            <UserCheck className="size-5 text-emerald-600 dark:text-emerald-400" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">{t("kpi.totalMonthlyHours")}</p>
              <p className="text-2xl font-bold font-mono tabular-nums mt-1">
                {stats.totalMonthlyHours}h
              </p>
            </div>
            <Clock className="size-5 text-sky-600 dark:text-sky-400" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">{t("kpi.totalNetPayroll")}</p>
              <p className="text-2xl font-bold font-mono tabular-nums mt-1 text-amber-600 dark:text-amber-400">
                {stats.totalNetPayroll.toFixed(2)} {currency}
              </p>
            </div>
            <Wallet className="size-5 text-amber-600 dark:text-amber-400" />
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-border/70 pb-3">
        <Button
          type="button"
          variant={activeTab === "payroll" ? "default" : "outline"}
          className="h-10 min-h-11 gap-2"
          onClick={() => setActiveTab("payroll")}
        >
          <Wallet className="size-4" />
          <span>{t("tabs.payroll")}</span>
        </Button>

        <Button
          type="button"
          variant={activeTab === "attendance" ? "default" : "outline"}
          className="h-10 min-h-11 gap-2"
          onClick={() => setActiveTab("attendance")}
        >
          <Clock className="size-4" />
          <span>{t("tabs.attendance")}</span>
        </Button>

        <Button
          type="button"
          variant={activeTab === "adjustments" ? "default" : "outline"}
          className="h-10 min-h-11 gap-2"
          onClick={() => setActiveTab("adjustments")}
        >
          <DollarSign className="size-4" />
          <span>{t("tabs.adjustments")}</span>
        </Button>
      </div>

      {activeTab === "payroll" && (
        <PayrollPermissionsTab
          currency={currency}
          staff={staff}
          onRefresh={() => refreshData(month)}
        />
      )}

      {activeTab === "attendance" && (
        <AttendanceTab
          staff={staff}
          attendances={attendances}
          onRefresh={() => refreshData(month)}
        />
      )}

      {activeTab === "adjustments" && (
        <AdjustmentsTab
          currency={currency}
          staff={staff}
          adjustments={adjustments}
          onRefresh={() => refreshData(month)}
        />
      )}
    </div>
  );
}
