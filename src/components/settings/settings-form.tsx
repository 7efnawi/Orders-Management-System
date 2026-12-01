"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  Store,
  Receipt,
  Sliders,
  Save,
  CheckCircle2,
  Phone,
  MapPin,
  FileText,
  DollarSign,
  Percent,
  Image as ImageIcon,
  Volume2,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { StoreSettingsData } from "@/services/storeSettings";
import {
  BrandsChannelsCard,
  type ManagedBrandItem,
  type ManagedPlatformItem,
} from "./brands-channels-card";

interface SettingsFormProps {
  initialSettings: StoreSettingsData;
  initialBrands?: ManagedBrandItem[];
  initialPlatforms?: ManagedPlatformItem[];
}

export function SettingsForm({
  initialSettings,
  initialBrands = [],
  initialPlatforms = [],
}: SettingsFormProps) {
  const t = useTranslations("settings");
  const [loading, setLoading] = React.useState(false);

  // Form State
  const [storeName, setStoreName] = React.useState(initialSettings.storeName);
  const [logoUrl, setLogoUrl] = React.useState(initialSettings.logoUrl || "");
  const [phone, setPhone] = React.useState(initialSettings.phone || "");
  const [address, setAddress] = React.useState(initialSettings.address || "");
  const [taxNumber, setTaxNumber] = React.useState(initialSettings.taxNumber || "");
  const [taxRate, setTaxRate] = React.useState(String(initialSettings.taxRate ?? 0));
  const [currency, setCurrency] = React.useState(initialSettings.currency || "ج.م");
  const [currencyCode, setCurrencyCode] = React.useState(
    initialSettings.currencyCode || "EGP"
  );
  const [industryPreset, setIndustryPreset] = React.useState(
    initialSettings.industryPreset || "general"
  );
  const [receiptHeader, setReceiptHeader] = React.useState(
    initialSettings.receiptHeader || ""
  );
  const [receiptFooter, setReceiptFooter] = React.useState(
    initialSettings.receiptFooter || ""
  );
  const [allowTakeaway, setAllowTakeaway] = React.useState(
    initialSettings.allowTakeaway
  );
  const [soundAlerts, setSoundAlerts] = React.useState(
    initialSettings.soundAlerts
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!storeName.trim()) {
      toast.error(t("profile.storeName") + " مطلوب");
      return;
    }

    const parsedTaxRate = Math.max(0, Math.min(100, Number(taxRate) || 0));

    setLoading(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeName: storeName.trim(),
          logoUrl: logoUrl.trim() || null,
          phone: phone.trim() || null,
          address: address.trim() || null,
          taxNumber: taxNumber.trim() || null,
          taxRate: parsedTaxRate,
          currency: currency.trim() || "ج.م",
          currencyCode: currencyCode.trim().toUpperCase() || "EGP",
          industryPreset,
          receiptHeader: receiptHeader.trim() || null,
          receiptFooter: receiptFooter.trim() || null,
          allowTakeaway,
          soundAlerts,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || t("error"));
      }

      toast.success(t("saved"), {
        icon: <CheckCircle2 className="size-4 text-emerald-500" />,
      });
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : t("error");
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1440px] flex flex-col gap-6 p-4 sm:p-6 lg:p-8">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-5">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Store className="size-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              {t("title")}
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              {t("subtitle")}
            </p>
          </div>
        </div>

        <Button
          type="button"
          onClick={handleSubmit}
          disabled={loading}
          className="h-10 px-5 gap-2 shadow-xs shrink-0 self-start sm:self-auto"
        >
          <Save className="size-4" />
          <span>{loading ? t("saving") : t("save")}</span>
        </Button>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Form Cards */}
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-6">
          {/* Card 1: Store Basic Profile */}
          <Card className="shadow-2xs">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-2 text-foreground font-semibold">
                <Store className="size-4 text-primary" />
                <CardTitle className="text-base">{t("profile.title")}</CardTitle>
              </div>
              <CardDescription>{t("profile.desc")}</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="storeName" className="text-xs font-medium">
                  {t("profile.storeName")} <span className="text-destructive">*</span>
                </Label>
                <div className="relative">
                  <Input
                    id="storeName"
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    placeholder={t("profile.storeNamePlaceholder")}
                    className="h-10 text-sm"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="logoUrl" className="text-xs font-medium flex items-center gap-1.5">
                  <ImageIcon className="size-3.5 text-muted-foreground" />
                  {t("profile.logoUrl")}
                </Label>
                <Input
                  id="logoUrl"
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  placeholder={t("profile.logoUrlPlaceholder")}
                  className="h-10 text-sm font-mono"
                  dir="ltr"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="phone" className="text-xs font-medium flex items-center gap-1.5">
                  <Phone className="size-3.5 text-muted-foreground" />
                  {t("profile.phone")}
                </Label>
                <Input
                  id="phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={t("profile.phonePlaceholder")}
                  className="h-10 text-sm font-mono"
                  dir="ltr"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="currency" className="text-xs font-medium flex items-center gap-1.5">
                  <DollarSign className="size-3.5 text-muted-foreground" />
                  {t("profile.currency")}
                </Label>
                <Input
                  id="currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  placeholder={t("profile.currencyPlaceholder")}
                  className="h-10 text-sm font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="currencyCode" className="text-xs font-medium flex items-center gap-1.5">
                  <DollarSign className="size-3.5 text-muted-foreground" />
                  {t("profile.currencyCode")}
                </Label>
                <Input
                  id="currencyCode"
                  value={currencyCode}
                  onChange={(e) => setCurrencyCode(e.target.value.toUpperCase())}
                  placeholder={t("profile.currencyCodePlaceholder")}
                  maxLength={6}
                  className="h-10 text-sm font-mono uppercase"
                  dir="ltr"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="taxRate" className="text-xs font-medium flex items-center gap-1.5">
                  <Percent className="size-3.5 text-muted-foreground" />
                  {t("profile.taxRate")}
                </Label>
                <Input
                  id="taxRate"
                  type="number"
                  min={0}
                  max={100}
                  step={0.5}
                  value={taxRate}
                  onChange={(e) => setTaxRate(e.target.value)}
                  placeholder={t("profile.taxRatePlaceholder")}
                  className="h-10 text-sm font-mono tabular-nums"
                  dir="ltr"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="industryPreset" className="text-xs font-medium">
                  {t("profile.industryPreset")}
                </Label>
                <select
                  id="industryPreset"
                  value={industryPreset}
                  onChange={(e) => setIndustryPreset(e.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-2xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <option value="general">{t("profile.industryPresets.general")}</option>
                  <option value="cloud_kitchen">{t("profile.industryPresets.cloud_kitchen")}</option>
                  <option value="burger_grill">{t("profile.industryPresets.burger_grill")}</option>
                  <option value="cafe_bakery">{t("profile.industryPresets.cafe_bakery")}</option>
                </select>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="address" className="text-xs font-medium flex items-center gap-1.5">
                  <MapPin className="size-3.5 text-muted-foreground" />
                  {t("profile.address")}
                </Label>
                <Input
                  id="address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={t("profile.addressPlaceholder")}
                  className="h-10 text-sm"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="taxNumber" className="text-xs font-medium flex items-center gap-1.5">
                  <FileText className="size-3.5 text-muted-foreground" />
                  {t("profile.taxNumber")}
                </Label>
                <Input
                  id="taxNumber"
                  value={taxNumber}
                  onChange={(e) => setTaxNumber(e.target.value)}
                  placeholder={t("profile.taxNumberPlaceholder")}
                  className="h-10 text-sm font-mono"
                  dir="ltr"
                />
              </div>
            </CardContent>
          </Card>

          <BrandsChannelsCard
            initialBrands={initialBrands}
            initialPlatforms={initialPlatforms}
          />

          {/* Card 2: Receipt Customization */}
          <Card className="shadow-2xs">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-2 text-foreground font-semibold">
                <Receipt className="size-4 text-primary" />
                <CardTitle className="text-base">{t("receipt.title")}</CardTitle>
              </div>
              <CardDescription>{t("receipt.desc")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="receiptHeader" className="text-xs font-medium">
                  {t("receipt.receiptHeader")}
                </Label>
                <Input
                  id="receiptHeader"
                  value={receiptHeader}
                  onChange={(e) => setReceiptHeader(e.target.value)}
                  placeholder={t("receipt.receiptHeaderPlaceholder")}
                  className="h-10 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="receiptFooter" className="text-xs font-medium">
                  {t("receipt.receiptFooter")}
                </Label>
                <Textarea
                  id="receiptFooter"
                  value={receiptFooter}
                  onChange={(e) => setReceiptFooter(e.target.value)}
                  placeholder={t("receipt.receiptFooterPlaceholder")}
                  className="min-h-[80px] text-sm resize-none"
                />
              </div>
            </CardContent>
          </Card>

          {/* Card 3: Operations Capabilities */}
          <Card className="shadow-2xs">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-2 text-foreground font-semibold">
                <Sliders className="size-4 text-primary" />
                <CardTitle className="text-base">{t("operations.title")}</CardTitle>
              </div>
              <CardDescription>{t("operations.desc")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5 divide-y divide-border/60">
              <div className="flex items-center justify-between gap-4 pt-1">
                <div className="space-y-0.5">
                  <Label htmlFor="allowTakeaway" className="text-sm font-medium flex items-center gap-2 cursor-pointer">
                    <ShoppingBag className="size-4 text-primary" />
                    {t("operations.allowTakeaway")}
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    {t("operations.allowTakeawayDesc")}
                  </p>
                </div>
                <Switch
                  id="allowTakeaway"
                  checked={allowTakeaway}
                  onCheckedChange={setAllowTakeaway}
                />
              </div>

              <div className="flex items-center justify-between gap-4 pt-4">
                <div className="space-y-0.5">
                  <Label htmlFor="soundAlerts" className="text-sm font-medium flex items-center gap-2 cursor-pointer">
                    <Volume2 className="size-4 text-primary" />
                    {t("operations.soundAlerts")}
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    {t("operations.soundAlertsDesc")}
                  </p>
                </div>
                <Switch
                  id="soundAlerts"
                  checked={soundAlerts}
                  onCheckedChange={setSoundAlerts}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Live Thermal Receipt Preview */}
        <div className="lg:col-span-5 xl:col-span-4">
          <div className="sticky top-20 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Sparkles className="size-3.5 text-primary" />
                {t("receipt.livePreview")}
              </span>
              <span className="text-[11px] font-mono text-muted-foreground/80 bg-muted/60 px-2 py-0.5 rounded-sm">
                80mm Thermal
              </span>
            </div>

            {/* Thermal Slip Mockup */}
            <div className="bg-card border-2 border-border/80 rounded-xl p-5 shadow-sm font-mono text-[11px] leading-relaxed text-foreground flex flex-col gap-3">
              {/* Receipt Header */}
              <div className="text-center pb-3 border-b border-dashed border-border/80 space-y-1">
                {logoUrl && (
                  <div className="flex justify-center pb-1">
                    <img
                      src={logoUrl}
                      alt={storeName || "Logo"}
                      className="size-10 object-contain rounded-md"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = "none";
                      }}
                    />
                  </div>
                )}
                <div className="text-sm font-bold tracking-tight">
                  {storeName.toUpperCase() || "STORE NAME"}
                </div>
                {receiptHeader && (
                  <div className="text-[10px] text-muted-foreground italic">
                    {receiptHeader}
                  </div>
                )}
                {address && (
                  <div className="text-[10px] text-muted-foreground">
                    📍 {address}
                  </div>
                )}
                {phone && (
                  <div className="text-[10px] text-muted-foreground font-mono">
                    ☎ {phone}
                  </div>
                )}
                {taxNumber && (
                  <div className="text-[10px] text-muted-foreground font-mono">
                    TRN: {taxNumber}
                  </div>
                )}
              </div>

              {/* Order Meta Sample */}
              <div className="text-[10px] space-y-0.5 py-1 text-muted-foreground">
                <div className="flex justify-between">
                  <span>ORDER #POS-2026</span>
                  <span>DELIVERY</span>
                </div>
                <div className="flex justify-between">
                  <span>DATE: 2026-09-19 15:30</span>
                  <span>CASHIER: Ahmed</span>
                </div>
              </div>

              {/* Items Sample */}
              <div className="py-2 border-y border-dashed border-border/80 space-y-1.5">
                <div className="flex justify-between font-semibold text-foreground">
                  <span>2x Classic Signature Meal</span>
                  <span>260.00 {currency}</span>
                </div>
                <div className="flex justify-between font-semibold text-foreground">
                  <span>1x Fresh Craft Beverage</span>
                  <span>140.00 {currency}</span>
                </div>
              </div>

              {/* Financials Sample */}
              {(() => {
                const parsedTax = Math.max(0, Math.min(100, Number(taxRate) || 0));
                const sampleSubtotal = 400;
                const sampleDelivery = 35;
                const sampleTax = Math.round((sampleSubtotal * parsedTax) / 100 * 100) / 100;
                const sampleTotal = sampleSubtotal + sampleDelivery + sampleTax;
                return (
                  <div className="space-y-1 text-[11px] pt-1">
                    <div className="flex justify-between text-muted-foreground">
                      <span>Subtotal:</span>
                      <span>400.00 {currency}</span>
                    </div>
                    {parsedTax > 0 && (
                      <div className="flex justify-between text-muted-foreground">
                        <span>Tax ({parsedTax}%):</span>
                        <span>{sampleTax.toFixed(2)} {currency}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-muted-foreground">
                      <span>Delivery Fee:</span>
                      <span>35.00 {currency}</span>
                    </div>
                    <div className="flex justify-between font-bold text-sm text-foreground pt-1.5 border-t border-dashed border-border/80">
                      <span>TOTAL:</span>
                      <span>{sampleTotal.toFixed(2)} {currency}</span>
                    </div>
                  </div>
                );
              })()}
              <div className="space-y-1 text-[11px]">
                <div className="flex justify-between text-[10px] text-muted-foreground">
                  <span>Payment:</span>
                  <span>CASH</span>
                </div>
              </div>

              {/* Receipt Footer */}
              <div className="text-center pt-3 border-t border-dashed border-border/80 text-[10px] text-muted-foreground space-y-1">
                <div className="font-semibold text-foreground">
                  {receiptFooter || "شكراً لتعاملكم معنا"}
                </div>
                <div className="text-[9px] text-muted-foreground/60">
                  *** POWERED BY ORDER CONTROL SYSTEM ***
                </div>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
