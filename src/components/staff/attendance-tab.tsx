"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { LogIn, LogOut } from "lucide-react";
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
  StaffAttendanceView,
  StaffMemberOverview,
} from "@/services/staff";

interface AttendanceTabProps {
  staff: StaffMemberOverview[];
  attendances: StaffAttendanceView[];
  onRefresh: () => Promise<void>;
}

export function AttendanceTab({
  staff,
  attendances,
  onRefresh,
}: AttendanceTabProps) {
  const t = useTranslations("staff.attendance");
  const tErr = useTranslations("staff");

  const activeStaff = React.useMemo(() => staff.filter((s) => s.isActive), [staff]);
  const [userId, setUserId] = React.useState(activeStaff[0]?.id ?? "");
  const [notes, setNotes] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [clockingOutId, setClockingOutId] = React.useState<string | null>(null);

  async function handleClockIn(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/staff/attendance/clock-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          notes: notes.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || tErr("error"));
      toast.success(t("clockedInSuccess"));
      setNotes("");
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tErr("error"));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleClockOut(attendanceId: string) {
    setClockingOutId(attendanceId);
    try {
      const res = await fetch(`/api/staff/attendance/${attendanceId}/clock-out`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || tErr("error"));
      toast.success(t("clockedOutSuccess"));
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tErr("error"));
    } finally {
      setClockingOutId(null);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t("clockInBtn")}</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleClockIn}
            className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end"
          >
            <div className="space-y-1.5">
              <Label>{t("selectEmployee")}</Label>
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
              <Label htmlFor="att-notes">{t("notes")}</Label>
              <Input
                id="att-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="h-10"
              />
            </div>

            <Button
              type="submit"
              className="h-10 min-h-11 gap-1.5"
              disabled={submitting || !userId}
            >
              <LogIn className="size-4" />
              <span>{t("clockInBtn")}</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          {attendances.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              {t("empty")}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border/70">
              <Table className="table-fixed w-full">
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[22%] min-w-[140px]">{t("cols.employee")}</TableHead>
                    <TableHead className="w-[20%] min-w-[145px]">{t("cols.clockIn")}</TableHead>
                    <TableHead className="w-[20%] min-w-[145px]">{t("cols.clockOut")}</TableHead>
                    <TableHead className="w-[12%] min-w-[90px]">{t("cols.duration")}</TableHead>
                    <TableHead className="w-[16%] min-w-[120px]">{t("cols.notes")}</TableHead>
                    <TableHead className="w-[10%] min-w-[90px] text-end">{t("cols.actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {attendances.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="font-semibold truncate">{a.userName}</TableCell>
                      <TableCell className="font-mono tabular-nums text-xs">
                        {new Date(a.clockInAt).toLocaleString()}
                      </TableCell>
                      <TableCell className="font-mono tabular-nums text-xs">
                        {a.clockOutAt ? (
                          new Date(a.clockOutAt).toLocaleString()
                        ) : (
                          <Badge variant="default">{t("activeNow")}</Badge>
                        )}
                      </TableCell>
                      <TableCell className="font-mono tabular-nums text-xs">
                        {a.workedMinutes}m
                      </TableCell>
                      <TableCell className="truncate text-xs text-muted-foreground">
                        {a.notes || "—"}
                      </TableCell>
                      <TableCell className="text-end">
                        {!a.clockOutAt && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="min-h-11 gap-1"
                            disabled={clockingOutId === a.id}
                            onClick={() => handleClockOut(a.id)}
                          >
                            <LogOut className="size-3.5" />
                          </Button>
                        )}
                      </TableCell>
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
