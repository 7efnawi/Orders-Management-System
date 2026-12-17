"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  Copy,
  KeyRound,
  RefreshCw,
  Send,
  Settings2,
  ShieldAlert,
  CheckCircle2,
  Code2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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
import type { ChannelWebhookConfigView } from "@/services/webhooks";

interface ChannelConfigsTabProps {
  configs: ChannelWebhookConfigView[];
  brands: Array<{ id: string; name: string }>;
  onRefresh: () => Promise<void>;
}

const SAMPLE_INBOUND_JSON = JSON.stringify(
  {
    externalOrderId: "EXT-10042",
    brandName: "Smash Burger",
    customer: {
      name: "Ahmed Hassan",
      phone: "01012345678",
      address: "15 El Tahrir St, Cairo",
    },
    items: [
      { sku: "SMASH-DBL-01", quantity: 2 },
    ],
    paymentMethod: "ONLINE",
    discount: 0,
    notes: "No onions",
  },
  null,
  2
);

export function ChannelConfigsTab({
  configs,
  brands,
  onRefresh,
}: ChannelConfigsTabProps) {
  const t = useTranslations("webhooks.configs");
  const tErr = useTranslations("webhooks");

  const [editing, setEditing] = React.useState<ChannelWebhookConfigView | null>(null);
  const [isEnabled, setIsEnabled] = React.useState(true);
  const [defaultBrandId, setDefaultBrandId] = React.useState<string>("__auto__");
  const [outboundUrl, setOutboundUrl] = React.useState("");
  const [eventOrderStatus, setEventOrderStatus] = React.useState(true);
  const [eventItemAvail, setEventItemAvail] = React.useState(true);
  const [autoConfirmInbound, setAutoConfirmInbound] = React.useState(false);

  const [saving, setSaving] = React.useState(false);
  const [rotatingId, setRotatingId] = React.useState<string | null>(null);
  const [testingId, setTestingId] = React.useState<string | null>(null);

  const [revealedCredentials, setRevealedCredentials] = React.useState<{
    platformName: string;
    apiKey?: string;
    webhookSecret?: string;
  } | null>(null);

  const origin = React.useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => ""
  );

  function openEditor(cfg: ChannelWebhookConfigView) {
    setEditing(cfg);
    setIsEnabled(cfg.isConfigured ? cfg.isEnabled : true);
    setDefaultBrandId(cfg.defaultBrandId || "__auto__");
    setOutboundUrl(cfg.outboundUrl || "");
    setEventOrderStatus(cfg.outboundEvents.includes("ORDER_STATUS_CHANGED"));
    setEventItemAvail(cfg.outboundEvents.includes("ITEM_AVAILABILITY_CHANGED"));
    setAutoConfirmInbound(cfg.autoConfirmInbound);
  }

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(t("copied"));
    } catch {
      toast.error(tErr("error"));
    }
  }

  async function handleSaveConfig(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const outboundEvents: string[] = [];
      if (eventOrderStatus) outboundEvents.push("ORDER_STATUS_CHANGED");
      if (eventItemAvail) outboundEvents.push("ITEM_AVAILABILITY_CHANGED");

      const res = await fetch(`/api/webhooks/configs/${editing.platformId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isEnabled,
          defaultBrandId: defaultBrandId === "__auto__" ? null : defaultBrandId,
          outboundUrl: outboundUrl.trim() || null,
          outboundEvents,
          autoConfirmInbound,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || tErr("error"));

      if (data.issuedApiKey || data.issuedWebhookSecret) {
        setRevealedCredentials({
          platformName: editing.platformName,
          apiKey: data.issuedApiKey,
          webhookSecret: data.issuedWebhookSecret,
        });
      }
      toast.success(t("saved"));
      setEditing(null);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tErr("error"));
    } finally {
      setSaving(false);
    }
  }

  async function handleRotate(cfg: ChannelWebhookConfigView) {
    setRotatingId(cfg.platformId);
    try {
      const res = await fetch(`/api/webhooks/configs/${cfg.platformId}/rotate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target: "both" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || tErr("error"));

      setRevealedCredentials({
        platformName: cfg.platformName,
        apiKey: data.issuedApiKey,
        webhookSecret: data.issuedWebhookSecret,
      });
      toast.success(t("rotated"));
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tErr("error"));
    } finally {
      setRotatingId(null);
    }
  }

  async function handleTestOutbound(cfg: ChannelWebhookConfigView) {
    setTestingId(cfg.platformId);
    try {
      const res = await fetch(`/api/webhooks/configs/${cfg.platformId}/test`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || tErr("error"));

      if (data.log?.status === "PROCESSED") {
        toast.success(t("testSuccess"));
      } else {
        toast.error(t("testFailed"));
      }
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tErr("error"));
    } finally {
      setTestingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {revealedCredentials && (
        <Card className="border-amber-500/50 bg-amber-500/5">
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="size-5 text-amber-600 dark:text-amber-400 shrink-0" />
                <div>
                  <CardTitle className="text-base">
                    {t("credentialsWarningTitle")} — {revealedCredentials.platformName}
                  </CardTitle>
                  <CardDescription>{t("credentialsWarningDesc")}</CardDescription>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="min-h-11"
                onClick={() => setRevealedCredentials(null)}
              >
                ×
              </Button>
            </div>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {revealedCredentials.apiKey && (
              <div className="space-y-1.5">
                <Label className="text-xs">{t("apiKeyLabel")}</Label>
                <div className="flex items-center gap-2">
                  <Input
                    readOnly
                    value={revealedCredentials.apiKey}
                    className="h-10 font-mono text-xs bg-background"
                    dir="ltr"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 min-h-11 shrink-0"
                    onClick={() => copyText(revealedCredentials.apiKey!)}
                  >
                    <Copy className="size-4" />
                  </Button>
                </div>
              </div>
            )}
            {revealedCredentials.webhookSecret && (
              <div className="space-y-1.5">
                <Label className="text-xs">{t("hmacSecretLabel")}</Label>
                <div className="flex items-center gap-2">
                  <Input
                    readOnly
                    value={revealedCredentials.webhookSecret}
                    className="h-10 font-mono text-xs bg-background"
                    dir="ltr"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 min-h-11 shrink-0"
                    onClick={() => copyText(revealedCredentials.webhookSecret!)}
                  >
                    <Copy className="size-4" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-lg">{t("title")}</CardTitle>
            <CardDescription>{t("desc")}</CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            className="h-10 min-h-11 gap-2 shrink-0"
            onClick={() => copyText(SAMPLE_INBOUND_JSON)}
          >
            <Code2 className="size-4" />
            <span>{t("copyExampleBtn")}</span>
          </Button>
        </CardHeader>
        <CardContent className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {configs.map((cfg) => {
            const inboundPath = cfg.platformKey
              ? `/api/v1/webhooks/orders/${cfg.platformKey}`
              : null;
            const fullInboundUrl =
              inboundPath && origin ? `${origin}${inboundPath}` : inboundPath;

            return (
              <div
                key={cfg.platformId}
                className="flex flex-col justify-between gap-4 rounded-xl border border-border/70 bg-card p-4 shadow-2xs"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-bold text-base truncate">
                        {cfg.platformName}
                      </span>
                      {cfg.platformKey && (
                        <Badge variant="outline" className="font-mono text-xs">
                          {cfg.platformKey}
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Badge
                        variant={cfg.isConfigured ? "default" : "secondary"}
                        className="text-xs"
                      >
                        {cfg.isConfigured ? t("configured") : t("notConfigured")}
                      </Badge>
                      {cfg.isConfigured && (
                        <Badge
                          variant={cfg.isEnabled ? "outline" : "destructive"}
                          className="text-xs"
                        >
                          {cfg.isEnabled ? t("enabled") : t("disabled")}
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">
                      {t("inboundUrlLabel")}
                    </Label>
                    {fullInboundUrl ? (
                      <div className="flex items-center gap-2">
                        <Input
                          readOnly
                          value={fullInboundUrl}
                          className="h-10 font-mono text-xs bg-muted/40"
                          dir="ltr"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          className="h-10 min-h-11 shrink-0 gap-1.5"
                          onClick={() => copyText(fullInboundUrl)}
                        >
                          <Copy className="size-3.5" />
                          <span className="hidden sm:inline">{t("copyUrl")}</span>
                        </Button>
                      </div>
                    ) : (
                      <p className="text-xs text-amber-600 dark:text-amber-400">
                        {t("channelKeyMissing")}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground pt-1">
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                      <KeyRound className="size-3.5" />
                      {cfg.apiKeyPrefix ? `${cfg.apiKeyPrefix}••••` : t("noKeyYet")}
                    </span>
                    {cfg.hasWebhookSecret && (
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="size-3.5" />
                        HMAC-SHA256
                      </span>
                    )}
                    {cfg.outboundUrl && (
                      <span className="truncate max-w-[240px] font-mono" dir="ltr">
                        → {cfg.outboundUrl}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/60">
                  <Button
                    type="button"
                    variant="default"
                    className="h-10 min-h-11 gap-1.5"
                    onClick={() => openEditor(cfg)}
                  >
                    <Settings2 className="size-4" />
                    <span>{t("configureBtn")}</span>
                  </Button>

                  {cfg.isConfigured && (
                    <Button
                      type="button"
                      variant="outline"
                      className="h-10 min-h-11 gap-1.5"
                      disabled={rotatingId === cfg.platformId}
                      onClick={() => handleRotate(cfg)}
                    >
                      <RefreshCw
                        className={`size-4 ${
                          rotatingId === cfg.platformId ? "animate-spin" : ""
                        }`}
                      />
                      <span>
                        {rotatingId === cfg.platformId
                          ? t("rotating")
                          : t("rotateCredentials")}
                      </span>
                    </Button>
                  )}

                  {cfg.isConfigured && cfg.outboundUrl && (
                    <Button
                      type="button"
                      variant="secondary"
                      className="h-10 min-h-11 gap-1.5"
                      disabled={testingId === cfg.platformId}
                      onClick={() => handleTestOutbound(cfg)}
                    >
                      <Send className="size-4" />
                      <span>
                        {testingId === cfg.platformId ? t("testing") : t("testPing")}
                      </span>
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {t("configureBtn")} — {editing?.platformName}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveConfig} className="space-y-4">
            <div className="flex items-center justify-between rounded-lg border p-3">
              <Label htmlFor="wh-enabled" className="cursor-pointer">
                {t("enabled")}
              </Label>
              <Switch
                id="wh-enabled"
                checked={isEnabled}
                onCheckedChange={setIsEnabled}
              />
            </div>

            <div className="space-y-1.5">
              <Label>{t("defaultBrandLabel")}</Label>
              <Select value={defaultBrandId} onValueChange={setDefaultBrandId}>
                <SelectTrigger className="h-10 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__auto__">{t("autoSelectBrand")}</SelectItem>
                  {brands.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="wh-outbound-url">{t("outboundUrlLabel")}</Label>
              <Input
                id="wh-outbound-url"
                type="url"
                value={outboundUrl}
                onChange={(e) => setOutboundUrl(e.target.value)}
                placeholder={t("outboundUrlPlaceholder")}
                className="h-10 font-mono text-xs"
                dir="ltr"
              />
            </div>

            <div className="space-y-2 rounded-lg border p-3">
              <Label className="text-xs font-semibold">{t("outboundEventsLabel")}</Label>
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="ev-order-status" className="text-xs cursor-pointer">
                  {t("eventOrderStatus")}
                </Label>
                <Switch
                  id="ev-order-status"
                  checked={eventOrderStatus}
                  onCheckedChange={setEventOrderStatus}
                />
              </div>
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="ev-item-avail" className="text-xs cursor-pointer">
                  {t("eventItemAvail")}
                </Label>
                <Switch
                  id="ev-item-avail"
                  checked={eventItemAvail}
                  onCheckedChange={setEventItemAvail}
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3">
              <Label htmlFor="wh-autoconfirm" className="text-xs cursor-pointer">
                {t("autoConfirmLabel")}
              </Label>
              <Switch
                id="wh-autoconfirm"
                checked={autoConfirmInbound}
                onCheckedChange={setAutoConfirmInbound}
              />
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
                {saving ? t("saving") : t("saveConfig")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
