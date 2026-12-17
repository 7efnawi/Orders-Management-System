"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  CopyCheck,
  Link2,
  ScrollText,
  Webhook,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type {
  ChannelWebhookConfigView,
  ProductChannelMappingView,
  WebhookLogView,
} from "@/services/webhooks";
import { ChannelConfigsTab } from "./channel-configs-tab";
import { SkuMappingsTab } from "./sku-mappings-tab";
import { WebhookLogsTab } from "./webhook-logs-tab";

interface WebhooksClientProps {
  initialConfigs: ChannelWebhookConfigView[];
  initialMappings: ProductChannelMappingView[];
  initialLogsData: {
    logs: WebhookLogView[];
    pagination: {
      page: number;
      pageSize: number;
      totalItems: number;
      totalPages: number;
    };
    stats: {
      total: number;
      processed: number;
      failed: number;
      duplicate: number;
    };
  };
  brands: Array<{ id: string; name: string }>;
  products: Array<{
    id: string;
    name: string;
    price: number;
    categoryName: string;
    brandName: string;
  }>;
}

type TabKey = "endpoints" | "mappings" | "logs";

export function WebhooksClient({
  initialConfigs,
  initialMappings,
  initialLogsData,
  brands,
  products,
}: WebhooksClientProps) {
  const t = useTranslations("webhooks");

  const [activeTab, setActiveTab] = React.useState<TabKey>("endpoints");
  const [configs, setConfigs] = React.useState<ChannelWebhookConfigView[]>(initialConfigs);
  const [mappings, setMappings] = React.useState<ProductChannelMappingView[]>(initialMappings);
  const [stats, setStats] = React.useState(initialLogsData.stats);

  const refreshConfigs = React.useCallback(async () => {
    const res = await fetch("/api/webhooks/configs");
    if (res.ok) {
      const data = await res.json();
      setConfigs(data.configs ?? []);
    }
  }, []);

  const refreshMappings = React.useCallback(async () => {
    const res = await fetch("/api/webhooks/mappings?includeInactive=true");
    if (res.ok) {
      const data = await res.json();
      setMappings(data.mappings ?? []);
    }
  }, []);

  const refreshStats = React.useCallback(async () => {
    const res = await fetch("/api/webhooks/logs?page=1&pageSize=1");
    if (res.ok) {
      const data = await res.json();
      if (data.stats) setStats(data.stats);
    }
  }, []);

  const refreshConfigsAndStats = React.useCallback(async () => {
    await Promise.all([refreshConfigs(), refreshStats()]);
  }, [refreshConfigs, refreshStats]);

  return (
    <div className="mx-auto w-full max-w-[1536px] p-4 sm:p-6 lg:p-8 space-y-6">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2.5">
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Webhook className="size-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{t("title")}</h1>
            <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
          </div>
        </div>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">{t("kpi.totalEvents")}</p>
              <p className="text-2xl font-bold font-mono tabular-nums mt-1">
                {stats.total}
              </p>
            </div>
            <Activity className="size-5 text-muted-foreground" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">{t("kpi.processedEvents")}</p>
              <p className="text-2xl font-bold font-mono tabular-nums mt-1 text-emerald-600 dark:text-emerald-400">
                {stats.processed}
              </p>
            </div>
            <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-400" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">{t("kpi.failedEvents")}</p>
              <p className="text-2xl font-bold font-mono tabular-nums mt-1 text-rose-600 dark:text-rose-400">
                {stats.failed}
              </p>
            </div>
            <AlertTriangle className="size-5 text-rose-600 dark:text-rose-400" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">{t("kpi.duplicateEvents")}</p>
              <p className="text-2xl font-bold font-mono tabular-nums mt-1 text-amber-600 dark:text-amber-400">
                {stats.duplicate}
              </p>
            </div>
            <CopyCheck className="size-5 text-amber-600 dark:text-amber-400" />
          </CardContent>
        </Card>
      </div>

      {/* Symmetrical Tab Navigation (>= 44px touch target) */}
      <div className="flex flex-wrap gap-2 border-b border-border/70 pb-3">
        <Button
          type="button"
          variant={activeTab === "endpoints" ? "default" : "outline"}
          className="h-10 min-h-11 gap-2"
          onClick={() => setActiveTab("endpoints")}
        >
          <Webhook className="size-4" />
          <span>{t("tabs.endpoints")}</span>
        </Button>

        <Button
          type="button"
          variant={activeTab === "mappings" ? "default" : "outline"}
          className="h-10 min-h-11 gap-2"
          onClick={() => setActiveTab("mappings")}
        >
          <Link2 className="size-4" />
          <span>{t("tabs.mappings")}</span>
        </Button>

        <Button
          type="button"
          variant={activeTab === "logs" ? "default" : "outline"}
          className="h-10 min-h-11 gap-2"
          onClick={() => setActiveTab("logs")}
        >
          <ScrollText className="size-4" />
          <span>{t("tabs.logs")}</span>
        </Button>
      </div>

      {activeTab === "endpoints" && (
        <ChannelConfigsTab
          configs={configs}
          brands={brands}
          onRefresh={refreshConfigsAndStats}
        />
      )}

      {activeTab === "mappings" && (
        <SkuMappingsTab
          configs={configs}
          products={products}
          mappings={mappings}
          onRefresh={refreshMappings}
        />
      )}

      {activeTab === "logs" && (
        <WebhookLogsTab
          configs={configs}
          initialLogsData={initialLogsData}
          onStatsChange={refreshStats}
        />
      )}
    </div>
  );
}
