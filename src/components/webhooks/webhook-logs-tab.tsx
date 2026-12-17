"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  Eye,
  RefreshCw,
  RotateCcw,
  Search,
} from "lucide-react";
import { WebhookDirection, WebhookStatus } from "@/types/enums";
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
  ChannelWebhookConfigView,
  WebhookLogView,
} from "@/services/webhooks";

interface WebhookLogsTabProps {
  configs: ChannelWebhookConfigView[];
  initialLogsData: {
    logs: WebhookLogView[];
    pagination: {
      page: number;
      pageSize: number;
      totalItems: number;
      totalPages: number;
    };
  };
  onStatsChange: () => Promise<void>;
}

const STATUS_BADGE_CLASS: Record<WebhookStatus, string> = {
  PROCESSED: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
  DUPLICATE: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30",
  FAILED: "bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30",
  RECEIVED: "bg-sky-500/15 text-sky-700 dark:text-sky-400 border-sky-500/30",
};

export function WebhookLogsTab({
  configs,
  initialLogsData,
  onStatsChange,
}: WebhookLogsTabProps) {
  const t = useTranslations("webhooks.logs");
  const tErr = useTranslations("webhooks");

  const [logs, setLogs] = React.useState<WebhookLogView[]>(initialLogsData.logs);
  const [page, setPage] = React.useState(initialLogsData.pagination.page);
  const [totalPages, setTotalPages] = React.useState(
    initialLogsData.pagination.totalPages
  );

  const [direction, setDirection] = React.useState("ALL");
  const [status, setStatus] = React.useState("ALL");
  const [platformId, setPlatformId] = React.useState("ALL");
  const [search, setSearch] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  const [inspectLog, setInspectLog] = React.useState<WebhookLogView | null>(null);
  const [replayingId, setReplayingId] = React.useState<string | null>(null);

  const fetchLogs = React.useCallback(
    async (targetPage = page) => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          page: String(targetPage),
          pageSize: "25",
        });
        if (direction !== "ALL") params.set("direction", direction);
        if (status !== "ALL") params.set("status", status);
        if (platformId !== "ALL") params.set("platformId", platformId);
        if (search.trim()) params.set("search", search.trim());

        const res = await fetch(`/api/webhooks/logs?${params.toString()}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || tErr("error"));
        setLogs(data.logs);
        setPage(data.pagination.page);
        setTotalPages(data.pagination.totalPages);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : tErr("error"));
      } finally {
        setLoading(false);
      }
    },
    [direction, status, platformId, search, page, tErr]
  );

  const isFirstRender = React.useRef(true);
  React.useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const timer = setTimeout(() => {
      fetchLogs(1);
    }, 200);
    return () => clearTimeout(timer);
  }, [direction, status, platformId, search, fetchLogs]);

  async function handleReplay(id: string) {
    setReplayingId(id);
    try {
      const res = await fetch(`/api/webhooks/logs/${id}/replay`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || tErr("error"));

      if (data.log?.status === WebhookStatus.PROCESSED) {
        toast.success(t("replayedSuccess"));
      } else {
        toast.error(t("replayedFailed"));
      }
      await Promise.all([fetchLogs(page), onStatsChange()]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tErr("error"));
    } finally {
      setReplayingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t("title")}</CardTitle>
          <CardDescription>{t("desc")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="relative lg:col-span-2">
              <Search className="size-4 text-muted-foreground absolute top-3 start-3 pointer-events-none" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("searchPlaceholder")}
                className="h-10 ps-9"
              />
            </div>

            <Select value={direction} onValueChange={setDirection}>
              <SelectTrigger className="h-10 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">{t("allDirections")}</SelectItem>
                <SelectItem value={WebhookDirection.INBOUND}>
                  {t("directions.INBOUND")}
                </SelectItem>
                <SelectItem value={WebhookDirection.OUTBOUND}>
                  {t("directions.OUTBOUND")}
                </SelectItem>
              </SelectContent>
            </Select>

            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="h-10 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">{t("allStatuses")}</SelectItem>
                {Object.values(WebhookStatus).map((st) => (
                  <SelectItem key={st} value={st}>
                    {t(`statuses.${st}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="flex items-center gap-2">
              <Select value={platformId} onValueChange={setPlatformId}>
                <SelectTrigger className="h-10 flex-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">{t("allPlatforms")}</SelectItem>
                  {configs.map((c) => (
                    <SelectItem key={c.platformId} value={c.platformId}>
                      {c.platformName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                type="button"
                variant="outline"
                className="h-10 min-h-11 px-3 shrink-0"
                disabled={loading}
                onClick={() => fetchLogs(page)}
                aria-label={t("refresh")}
              >
                <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
              </Button>
            </div>
          </div>

          {logs.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              {t("empty")}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border/70">
              <Table className="table-fixed w-full">
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[15%] min-w-[130px]">{t("cols.time")}</TableHead>
                    <TableHead className="w-[11%] min-w-[95px]">{t("cols.direction")}</TableHead>
                    <TableHead className="w-[13%] min-w-[100px]">{t("cols.channel")}</TableHead>
                    <TableHead className="w-[23%] min-w-[160px]">{t("cols.event")}</TableHead>
                    <TableHead className="w-[14%] min-w-[110px]">{t("cols.order")}</TableHead>
                    <TableHead className="w-[11%] min-w-[90px]">{t("cols.status")}</TableHead>
                    <TableHead className="w-[13%] min-w-[120px] text-end">{t("cols.actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="font-mono tabular-nums text-xs truncate">
                        {new Date(log.createdAt).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">
                          {t(`directions.${log.direction}`)}
                        </Badge>
                      </TableCell>
                      <TableCell className="truncate font-medium">
                        {log.platformName || log.channelKey || "—"}
                      </TableCell>
                      <TableCell className="truncate">
                        <div className="font-mono text-xs truncate">{log.eventType}</div>
                        {log.externalOrderId && (
                          <div className="font-mono text-[11px] text-muted-foreground truncate">
                            #{log.externalOrderId}
                          </div>
                        )}
                        {log.errorMessage && (
                          <div className="text-[11px] text-rose-600 dark:text-rose-400 truncate">
                            {log.errorMessage}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="font-mono tabular-nums text-xs truncate">
                        {log.orderNumber || (log.httpStatus ? `HTTP ${log.httpStatus}` : "—")}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={STATUS_BADGE_CLASS[log.status]}
                        >
                          {t(`statuses.${log.status}`)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-end">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="min-h-11 px-2"
                            onClick={() => setInspectLog(log)}
                          >
                            <Eye className="size-4" />
                          </Button>
                          {log.status === WebhookStatus.FAILED && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="min-h-11 gap-1"
                              disabled={replayingId === log.id}
                              onClick={() => handleReplay(log.id)}
                            >
                              <RotateCcw
                                className={`size-3.5 ${
                                  replayingId === log.id ? "animate-spin" : ""
                                }`}
                              />
                              <span className="hidden xl:inline">
                                {replayingId === log.id ? t("replaying") : t("replay")}
                              </span>
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <span className="text-xs text-muted-foreground font-mono tabular-nums">
              {t("pageInfo", { page, totalPages })}
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                className="h-10 min-h-11"
                disabled={page <= 1 || loading}
                onClick={() => fetchLogs(page - 1)}
              >
                {t("prevPage")}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-10 min-h-11"
                disabled={page >= totalPages || loading}
                onClick={() => fetchLogs(page + 1)}
              >
                {t("nextPage")}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog
        open={Boolean(inspectLog)}
        onOpenChange={(open) => !open && setInspectLog(null)}
      >
        <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between gap-2">
              <span>{t("payloadModalTitle")}</span>
              {inspectLog && (
                <Badge variant="outline" className="font-mono text-xs">
                  {t("attempts", { count: inspectLog.attemptCount })}
                </Badge>
              )}
            </DialogTitle>
          </DialogHeader>
          {inspectLog && (
            <div className="space-y-4">
              {inspectLog.requestHeaders && (
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-muted-foreground">
                    {t("requestHeadersLabel")}
                  </div>
                  <pre
                    className="rounded-lg bg-muted p-3 text-xs font-mono overflow-x-auto"
                    dir="ltr"
                  >
                    {JSON.stringify(inspectLog.requestHeaders, null, 2)}
                  </pre>
                </div>
              )}

              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-muted-foreground">
                  {t("payloadLabel")}
                </div>
                <pre
                  className="rounded-lg bg-muted p-3 text-xs font-mono overflow-x-auto"
                  dir="ltr"
                >
                  {JSON.stringify(inspectLog.payload, null, 2)}
                </pre>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-muted-foreground">
                  {t("responseLabel")}
                </div>
                <pre
                  className="rounded-lg bg-muted p-3 text-xs font-mono overflow-x-auto"
                  dir="ltr"
                >
                  {JSON.stringify(
                    {
                      httpStatus: inspectLog.httpStatus,
                      status: inspectLog.status,
                      errorCode: inspectLog.errorCode,
                      errorMessage: inspectLog.errorMessage,
                      responseBody: inspectLog.responseBody,
                    },
                    null,
                    2
                  )}
                </pre>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
