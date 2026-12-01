"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Layers, Plus, Percent, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export interface ManagedBrandItem {
  id: string;
  name: string;
  hexColor?: string | null;
  badgeLabel?: string | null;
  isDefault?: boolean;
  isActive: boolean;
}

export interface ManagedPlatformItem {
  id: string;
  name: string;
  key?: string | null;
  hexColor?: string | null;
  commissionRate: number;
  isDirect: boolean;
  isActive: boolean;
}

interface BrandsChannelsCardProps {
  initialBrands: ManagedBrandItem[];
  initialPlatforms: ManagedPlatformItem[];
}

export function BrandsChannelsCard({
  initialBrands,
  initialPlatforms,
}: BrandsChannelsCardProps) {
  const t = useTranslations("settings.brandsChannels");
  const tErr = useTranslations("settings");

  const [brands, setBrands] = React.useState<ManagedBrandItem[]>(initialBrands);
  const [platforms, setPlatforms] = React.useState<ManagedPlatformItem[]>(initialPlatforms);

  // New brand state
  const [brandName, setBrandName] = React.useState("");
  const [brandColor, setBrandColor] = React.useState("#2563eb");
  const [brandBadge, setBadgeLabel] = React.useState("");
  const [addingBrand, setAddingBrand] = React.useState(false);

  // New channel state
  const [channelName, setChannelName] = React.useState("");
  const [channelColor, setChannelColor] = React.useState("#ff5a00");
  const [channelCommission, setChannelCommission] = React.useState("0");
  const [channelDirect, setChannelDirect] = React.useState(false);
  const [addingChannel, setAddingChannel] = React.useState(false);

  async function handleAddBrand(e: React.FormEvent) {
    e.preventDefault();
    const clean = brandName.trim();
    if (!clean) return;

    setAddingBrand(true);
    try {
      const res = await fetch("/api/menu/brands", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: clean,
          hexColor: brandColor,
          badgeLabel: brandBadge.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || tErr("error"));

      setBrands((prev) => [...prev, data]);
      setBrandName("");
      setBadgeLabel("");
      toast.success(t("brandAdded"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tErr("error"));
    } finally {
      setAddingBrand(false);
    }
  }

  async function toggleBrandActive(brand: ManagedBrandItem) {
    const nextActive = !brand.isActive;
    try {
      const res = await fetch(`/api/menu/brands/${brand.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: nextActive }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || tErr("error"));

      setBrands((prev) =>
        prev.map((b) => (b.id === brand.id ? { ...b, isActive: data.brand.isActive } : b))
      );
      toast.success(t("brandUpdated"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tErr("error"));
    }
  }

  async function handleAddChannel(e: React.FormEvent) {
    e.preventDefault();
    const clean = channelName.trim();
    if (!clean) return;

    const commissionRate = Math.max(0, Math.min(100, Number(channelCommission) || 0));
    setAddingChannel(true);
    try {
      const res = await fetch("/api/lookups/platforms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: clean,
          hexColor: channelColor,
          commissionRate: channelDirect ? 0 : commissionRate,
          isDirect: channelDirect,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || tErr("error"));

      setPlatforms((prev) => [...prev, data.platform]);
      setChannelName("");
      setChannelCommission("0");
      setChannelDirect(false);
      toast.success(t("channelAdded"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tErr("error"));
    } finally {
      setAddingChannel(false);
    }
  }

  async function updateChannelCommission(platform: ManagedPlatformItem, rateStr: string) {
    const rate = Math.max(0, Math.min(100, Number(rateStr) || 0));
    if (rate === platform.commissionRate) return;
    try {
      const res = await fetch(`/api/lookups/platforms/${platform.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ commissionRate: rate }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || tErr("error"));

      setPlatforms((prev) =>
        prev.map((p) => (p.id === platform.id ? data.platform : p))
      );
      toast.success(t("channelUpdated"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tErr("error"));
    }
  }

  async function toggleChannelActive(platform: ManagedPlatformItem) {
    const nextActive = !platform.isActive;
    try {
      const res = await fetch(`/api/lookups/platforms/${platform.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: nextActive }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || tErr("error"));

      setPlatforms((prev) =>
        prev.map((p) => (p.id === platform.id ? data.platform : p))
      );
      toast.success(t("channelUpdated"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tErr("error"));
    }
  }

  return (
    <Card className="shadow-2xs">
      <CardHeader className="pb-4">
        <div className="flex items-center gap-2 text-foreground font-semibold">
          <Layers className="size-4 text-primary" />
          <CardTitle className="text-base">{t("title")}</CardTitle>
        </div>
        <CardDescription>{t("desc")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Section 1: Brands */}
        <div className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {t("brandsTitle")}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {brands.map((brand) => (
              <div
                key={brand.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-muted/20 px-3 py-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="size-3 rounded-full shrink-0 border border-black/10"
                    style={{ backgroundColor: brand.hexColor || "#64748b" }}
                  />
                  <span className="text-sm font-medium truncate">{brand.name}</span>
                  {brand.badgeLabel && (
                    <Badge variant="outline" className="text-[10px] font-mono px-1.5 py-0">
                      {brand.badgeLabel}
                    </Badge>
                  )}
                </div>
                <Switch
                  checked={brand.isActive}
                  onCheckedChange={() => toggleBrandActive(brand)}
                  aria-label={brand.name}
                />
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Input
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              placeholder={t("brandNamePlaceholder")}
              className="h-10 flex-1 min-w-[160px] text-sm"
            />
            <Input
              value={brandBadge}
              onChange={(e) => setBadgeLabel(e.target.value)}
              placeholder={t("badgeLabelPlaceholder")}
              maxLength={6}
              className="h-10 w-24 text-sm font-mono uppercase"
              dir="ltr"
            />
            <input
              type="color"
              value={brandColor}
              onChange={(e) => setBrandColor(e.target.value)}
              className="h-10 w-11 rounded-md border border-input bg-background p-1 cursor-pointer"
              aria-label="Brand color"
            />
            <Button
              type="button"
              variant="secondary"
              onClick={handleAddBrand}
              disabled={addingBrand || !brandName.trim()}
              className="h-10 px-3 gap-1.5"
            >
              <Plus className="size-4" />
              <span>{t("addBrand")}</span>
            </Button>
          </div>
        </div>

        <div className="border-t border-border/60" />

        {/* Section 2: Sales Channels */}
        <div className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Globe className="size-3.5" />
            <span>{t("channelsTitle")}</span>
          </h3>

          <div className="space-y-2">
            {platforms.map((platform) => (
              <div
                key={platform.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 bg-muted/20 px-3 py-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="size-3 rounded-full shrink-0 border border-black/10"
                    style={{ backgroundColor: platform.hexColor || "#64748b" }}
                  />
                  <span className="text-sm font-medium truncate">{platform.name}</span>
                  {platform.isDirect && (
                    <Badge variant="secondary" className="text-[10px]">
                      0%
                    </Badge>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <Percent className="size-3 text-muted-foreground" />
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      step={0.5}
                      defaultValue={platform.commissionRate}
                      onBlur={(e) => updateChannelCommission(platform, e.target.value)}
                      className="h-8 w-20 text-xs font-mono tabular-nums"
                      dir="ltr"
                      aria-label={`${platform.name} commission`}
                    />
                  </div>
                  <Switch
                    checked={platform.isActive}
                    onCheckedChange={() => toggleChannelActive(platform)}
                    aria-label={platform.name}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Input
              value={channelName}
              onChange={(e) => setChannelName(e.target.value)}
              placeholder={t("channelNamePlaceholder")}
              className="h-10 flex-1 min-w-[160px] text-sm"
            />
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-muted-foreground whitespace-nowrap">
                {t("commissionLabel")}
              </span>
              <Input
                type="number"
                min={0}
                max={100}
                step={0.5}
                value={channelDirect ? "0" : channelCommission}
                onChange={(e) => setChannelCommission(e.target.value)}
                disabled={channelDirect}
                className="h-10 w-20 text-sm font-mono tabular-nums"
                dir="ltr"
              />
            </div>
            <input
              type="color"
              value={channelColor}
              onChange={(e) => setChannelColor(e.target.value)}
              className="h-10 w-11 rounded-md border border-input bg-background p-1 cursor-pointer"
              aria-label="Channel color"
            />
            <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer px-1">
              <input
                type="checkbox"
                checked={channelDirect}
                onChange={(e) => setChannelDirect(e.target.checked)}
                className="rounded border-input"
              />
              <span>{t("directChannel")}</span>
            </label>
            <Button
              type="button"
              variant="secondary"
              onClick={handleAddChannel}
              disabled={addingChannel || !channelName.trim()}
              className="h-10 px-3 gap-1.5"
            >
              <Plus className="size-4" />
              <span>{t("addChannel")}</span>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
