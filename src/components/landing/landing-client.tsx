"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import {
  Activity,
  ArrowUpRight,
  Boxes,
  Check,
  ChefHat,
  Copy,
  Flame,
  ShieldCheck,
  Users,
  Webhook,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  MARKET_CONFIGS,
  PRICING_TIERS,
  type MarketRegion,
} from "@/lib/commercial";
import { ProfitCalculator } from "./profit-calculator";

interface LandingClientProps {
  locale: string;
}

export function LandingClient({ locale }: LandingClientProps) {
  const t = useTranslations("landing");
  const [region, setRegion] = React.useState<MarketRegion>("EG");
  const [copiedSummary, setCopiedSummary] = React.useState(false);

  const market = MARKET_CONFIGS[region];
  const tiers = PRICING_TIERS[region];

  async function handleCopyPilotSummary() {
    const growth = tiers.find((item) => item.key === "growth") ?? tiers[0];
    const summary =
      locale === "ar"
        ? `Order Control System — عرض Founding Pilot (${market.currencyCode}):\n- باقة ${t("pricing.tiers.growth.name")}: ${growth.pilotPrice} ${market.currencySymbol}/شهرياً بدلاً من ${growth.monthlyPrice}\n- يشمل: بوابة Webhooks، مخزون بالوصفات BOM + خصم تلقائي + Auto-86، شاشة مطبخ KDS، وحضور ورواتب الموظفين.`
        : `Order Control System — Founding Pilot Offer (${market.currencyCode}):\n- ${t("pricing.tiers.growth.name")}: ${growth.pilotPrice} ${market.currencySymbol}/mo (Reg. ${growth.monthlyPrice})\n- Includes: HMAC Webhooks Gateway, Recipe BOM COGS + Auto-86ing, Touch KDS & Staff Payroll.`;

    try {
      await navigator.clipboard.writeText(summary);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2500);
    } catch {
      // Clipboard may be blocked in restricted browser contexts
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1536px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 h-16">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-500 via-orange-600 to-rose-600 text-white shadow-sm">
              <Flame className="size-5" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="truncate text-sm sm:text-base font-bold leading-tight">
                {t("brandName")}
              </span>
              <span className="hidden sm:inline truncate text-[11px] text-muted-foreground leading-tight">
                {t("brandSub")}
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition-colors">
              {t("nav.features")}
            </a>
            <a href="#calculator" className="hover:text-foreground transition-colors">
              {t("nav.calculator")}
            </a>
            <a href="#pricing" className="hover:text-foreground transition-colors">
              {t("nav.pricing")}
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <ThemeSwitcher />
            <LanguageSwitcher locale={locale} />
            <Link href="/login">
              <Button className="h-10 min-h-11 px-4 font-semibold gap-1.5">
                <span>{t("nav.signIn")}</span>
                <ArrowUpRight className="size-4" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section + Live Dispatch Telemetry Signature */}
        <section className="mx-auto max-w-[1536px] px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <Badge
                variant="outline"
                className="border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 px-3 py-1 text-xs font-medium"
              >
                {t("hero.eyebrow")}
              </Badge>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.18]">
                {t("hero.title")}
              </h1>

              <p className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-2xl">
                {t("hero.subtitle")}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a href="#pricing">
                  <Button className="h-11 min-h-11 px-6 text-sm font-semibold shadow-sm">
                    {t("hero.primaryCta")}
                  </Button>
                </a>
                <a href="#calculator">
                  <Button
                    variant="outline"
                    className="h-11 min-h-11 px-6 text-sm font-semibold"
                  >
                    {t("hero.secondaryCta")}
                  </Button>
                </a>
                <Link href="/login">
                  <Button
                    variant="ghost"
                    className="h-11 min-h-11 px-4 text-sm font-medium gap-1.5"
                  >
                    <span>{t("hero.loginCta")}</span>
                    <ArrowUpRight className="size-4" />
                  </Button>
                </Link>
              </div>
            </div>

            {/* Signature Visual: Kitchen Dispatch Telemetry Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-slate-800 bg-slate-950 text-slate-100 p-5 sm:p-6 shadow-2xl space-y-4">
                <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="size-2.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-xs font-semibold tracking-wide text-slate-200">
                      {t("telemetry.title")}
                    </span>
                  </div>
                  <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 font-mono text-[11px]">
                    {t("telemetry.statusLive")}
                  </Badge>
                </div>

                <div className="flex items-center justify-between font-mono text-xs text-slate-400">
                  <span>{t("telemetry.sampleOrderNo")}</span>
                  <span className="text-amber-400">04:18 PREP</span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3">
                    <div className="text-[11px] text-slate-400">
                      {t("telemetry.brandLabel")}
                    </div>
                    <div className="text-sm font-bold text-white mt-1">
                      {t("telemetry.sampleBrand")}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3">
                    <div className="text-[11px] text-slate-400">
                      {t("telemetry.channelLabel")}
                    </div>
                    <div className="text-sm font-bold text-orange-400 font-mono mt-1">
                      {t("telemetry.sampleChannel")}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3">
                    <div className="text-[11px] text-slate-400">
                      {t("telemetry.cogsLabel")}
                    </div>
                    <div className="text-base font-bold font-mono tabular-nums text-amber-300 mt-1">
                      88.50 {market.currencySymbol}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-900/90 border border-emerald-500/30 p-3">
                    <div className="text-[11px] text-slate-400">
                      {t("telemetry.netMarginLabel")}
                    </div>
                    <div className="text-base font-bold font-mono tabular-nums text-emerald-400 mt-1">
                      +127.50 {market.currencySymbol}
                    </div>
                  </div>
                </div>

                <div className="space-y-2 pt-1 text-xs font-mono">
                  <div className="flex items-center gap-2 rounded-lg bg-slate-900 border border-slate-800 px-3 py-2 text-sky-300">
                    <ShieldCheck className="size-4 shrink-0" />
                    <span className="truncate">{t("telemetry.webhookBadge")}</span>
                  </div>
                  <div className="flex items-center gap-2 rounded-lg bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-rose-300">
                    <Activity className="size-4 shrink-0" />
                    <span className="truncate">{t("telemetry.auto86Badge")}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4 Core Operational Pillars */}
        <section
          id="features"
          className="border-y border-border/60 bg-muted/30 py-14"
        >
          <div className="mx-auto max-w-[1536px] px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="max-w-2xl space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                {t("pillars.heading")}
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground">
                {t("pillars.subheading")}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <CardHeader>
                  <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary mb-2">
                    <Webhook className="size-5" />
                  </div>
                  <CardTitle className="text-base">
                    {t("pillars.items.webhooks.title")}
                  </CardTitle>
                  <CardDescription>
                    {t("pillars.items.webhooks.desc")}
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card>
                <CardHeader>
                  <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 mb-2">
                    <Boxes className="size-5" />
                  </div>
                  <CardTitle className="text-base">
                    {t("pillars.items.bom.title")}
                  </CardTitle>
                  <CardDescription>{t("pillars.items.bom.desc")}</CardDescription>
                </CardHeader>
              </Card>

              <Card>
                <CardHeader>
                  <div className="flex size-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 mb-2">
                    <ChefHat className="size-5" />
                  </div>
                  <CardTitle className="text-base">
                    {t("pillars.items.kds.title")}
                  </CardTitle>
                  <CardDescription>{t("pillars.items.kds.desc")}</CardDescription>
                </CardHeader>
              </Card>

              <Card>
                <CardHeader>
                  <div className="flex size-10 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 mb-2">
                    <Users className="size-5" />
                  </div>
                  <CardTitle className="text-base">
                    {t("pillars.items.staff.title")}
                  </CardTitle>
                  <CardDescription>
                    {t("pillars.items.staff.desc")}
                  </CardDescription>
                </CardHeader>
              </Card>
            </div>
          </div>
        </section>

        {/* Interactive Margin Calculator */}
        <section
          id="calculator"
          className="mx-auto max-w-[1536px] px-4 sm:px-6 lg:px-8 py-14"
        >
          <ProfitCalculator region={region} onRegionChange={setRegion} />
        </section>

        {/* Commercial Pricing & Founding Pilot */}
        <section
          id="pricing"
          className="border-t border-border/60 bg-muted/20 py-14"
        >
          <div className="mx-auto max-w-[1536px] px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="max-w-2xl space-y-2">
                <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30">
                  {t("pricing.pilotBadge")}
                </Badge>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                  {t("pricing.heading")}
                </h2>
                <p className="text-sm sm:text-base text-muted-foreground">
                  {t("pricing.subheading")}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {tiers.map((tier) => (
                <Card
                  key={tier.key}
                  className={
                    tier.highlighted
                      ? "border-primary shadow-lg ring-1 ring-primary/30"
                      : "border-border/70"
                  }
                >
                  <CardHeader className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="text-lg">
                        {t(`pricing.tiers.${tier.key}.name`)}
                      </CardTitle>
                      {tier.highlighted && (
                        <Badge variant="default" className="text-[11px]">
                          {t("pricing.popularBadge")}
                        </Badge>
                      )}
                    </div>
                    <CardDescription>
                      {t(`pricing.tiers.${tier.key}.desc`)}
                    </CardDescription>
                    <div className="pt-2">
                      <div className="flex items-baseline gap-1.5 font-mono tabular-nums">
                        <span className="text-3xl font-extrabold">
                          {tier.pilotPrice.toLocaleString()} {market.currencySymbol}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {t("pricing.perMonth")}
                        </span>
                      </div>
                      <div className="text-xs text-muted-foreground font-mono line-through mt-0.5">
                        {t("pricing.regularPrice")} {tier.monthlyPrice.toLocaleString()}{" "}
                        {market.currencySymbol}
                      </div>
                      <div className="text-xs font-semibold text-primary mt-2">
                        {t("pricing.brandsPrefix")} {tier.brandsLimit}{" "}
                        {t("pricing.brandsSuffix")}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <Link href="/login" className="block">
                      <Button
                        variant={tier.highlighted ? "default" : "outline"}
                        className="h-10 min-h-11 w-full font-semibold"
                      >
                        {t(`pricing.tiers.${tier.key}.cta`)}
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="rounded-xl border border-border bg-card p-4 text-xs sm:text-sm text-muted-foreground">
              {t("pricing.zatcaNote")}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="mx-auto max-w-[1536px] px-4 sm:px-6 lg:px-8 py-14">
          <div className="rounded-2xl border border-border bg-slate-950 text-white p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-bold">{t("finalCta.title")}</h2>
              <p className="text-sm sm:text-base text-slate-300">
                {t("finalCta.subtitle")}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link href="/login">
                <Button className="h-11 min-h-11 px-6 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold">
                  {t("finalCta.loginBtn")}
                </Button>
              </Link>
              <Button
                type="button"
                variant="outline"
                className="h-11 min-h-11 px-5 border-slate-700 bg-slate-900 text-white hover:bg-slate-800 gap-2"
                onClick={handleCopyPilotSummary}
              >
                {copiedSummary ? (
                  <Check className="size-4 text-emerald-400" />
                ) : (
                  <Copy className="size-4" />
                )}
                <span>{t("finalCta.copySummaryBtn")}</span>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/60 py-6">
        <div className="mx-auto max-w-[1536px] px-4 sm:px-6 lg:px-8 text-center text-xs text-muted-foreground">
          {t("footer.copyright")}
        </div>
      </footer>
    </div>
  );
}
