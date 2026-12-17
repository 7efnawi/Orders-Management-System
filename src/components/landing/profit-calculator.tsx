"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Calculator, TrendingUp } from "lucide-react";
import {
  MARKET_CONFIGS,
  calculateKitchenMarginImpact,
  type MarketRegion,
} from "@/lib/commercial";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface ProfitCalculatorProps {
  region: MarketRegion;
  onRegionChange: (next: MarketRegion) => void;
}

export function ProfitCalculator({
  region,
  onRegionChange,
}: ProfitCalculatorProps) {
  const t = useTranslations("landing.calculator");
  const market = MARKET_CONFIGS[region];

  const [monthlyOrders, setMonthlyOrders] = React.useState(
    String(market.defaultMonthlyOrders)
  );
  const [avgOrderValue, setAvgOrderValue] = React.useState(
    String(market.defaultAvgOrder)
  );
  const [commissionRatePct, setCommissionRatePct] = React.useState(
    String(market.defaultCommissionPct)
  );
  const [foodCostPct, setFoodCostPct] = React.useState(
    String(market.defaultFoodCostPct)
  );
  const [wastagePct, setWastagePct] = React.useState(
    String(market.defaultWastagePct)
  );

  function selectRegion(next: MarketRegion) {
    const cfg = MARKET_CONFIGS[next];
    onRegionChange(next);
    setMonthlyOrders(String(cfg.defaultMonthlyOrders));
    setAvgOrderValue(String(cfg.defaultAvgOrder));
    setCommissionRatePct(String(cfg.defaultCommissionPct));
    setFoodCostPct(String(cfg.defaultFoodCostPct));
    setWastagePct(String(cfg.defaultWastagePct));
  }

  const impact = React.useMemo(
    () =>
      calculateKitchenMarginImpact({
        monthlyOrders: Number(monthlyOrders) || 0,
        avgOrderValue: Number(avgOrderValue) || 0,
        commissionRatePct: Number(commissionRatePct) || 0,
        foodCostPct: Number(foodCostPct) || 0,
        wastagePct: Number(wastagePct) || 0,
      }),
    [
      monthlyOrders,
      avgOrderValue,
      commissionRatePct,
      foodCostPct,
      wastagePct,
    ]
  );

  return (
    <Card className="border-border/80 bg-card/95 shadow-lg">
      <CardHeader className="border-b border-border/60 pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <Calculator className="size-5" />
            </div>
            <CardTitle className="text-xl">{t("heading")}</CardTitle>
          </div>

          <div className="flex items-center gap-1.5" role="group" aria-label={t("regionLabel")}>
            {(["EG", "SA", "AE"] as MarketRegion[]).map((code) => (
              <Button
                key={code}
                type="button"
                variant={region === code ? "default" : "outline"}
                className="h-10 min-h-11 px-3 font-mono text-xs"
                onClick={() => selectRegion(code)}
              >
                {code} ({MARKET_CONFIGS[code].currencyCode})
              </Button>
            ))}
          </div>
        </div>
        <p className="text-sm text-muted-foreground pt-1">{t("subheading")}</p>
      </CardHeader>

      <CardContent className="pt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="calc-orders">{t("ordersLabel")}</Label>
            <Input
              id="calc-orders"
              type="number"
              min="0"
              value={monthlyOrders}
              onChange={(e) => setMonthlyOrders(e.target.value)}
              className="h-10 font-mono tabular-nums"
              dir="ltr"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="calc-aov">
              {t("aovLabel")} ({market.currencySymbol})
            </Label>
            <Input
              id="calc-aov"
              type="number"
              min="0"
              value={avgOrderValue}
              onChange={(e) => setAvgOrderValue(e.target.value)}
              className="h-10 font-mono tabular-nums"
              dir="ltr"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="calc-comm">{t("commissionLabel")}</Label>
            <Input
              id="calc-comm"
              type="number"
              min="0"
              max="100"
              step="0.5"
              value={commissionRatePct}
              onChange={(e) => setCommissionRatePct(e.target.value)}
              className="h-10 font-mono tabular-nums"
              dir="ltr"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="calc-cogs">{t("foodCostLabel")}</Label>
            <Input
              id="calc-cogs"
              type="number"
              min="0"
              max="100"
              step="0.5"
              value={foodCostPct}
              onChange={(e) => setFoodCostPct(e.target.value)}
              className="h-10 font-mono tabular-nums"
              dir="ltr"
            />
          </div>

          <div className="sm:col-span-2 space-y-1.5">
            <Label htmlFor="calc-waste">{t("wastageLabel")}</Label>
            <Input
              id="calc-waste"
              type="number"
              min="0"
              max="100"
              step="0.5"
              value={wastagePct}
              onChange={(e) => setWastagePct(e.target.value)}
              className="h-10 font-mono tabular-nums"
              dir="ltr"
            />
          </div>
        </div>

        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl border border-border/70 bg-muted/40 p-4">
            <div className="text-xs text-muted-foreground">{t("grossRevenue")}</div>
            <div className="text-xl font-bold font-mono tabular-nums mt-1">
              {impact.grossRevenue.toLocaleString()} {market.currencySymbol}
            </div>
          </div>

          <div className="rounded-xl border border-border/70 bg-muted/40 p-4">
            <div className="text-xs text-muted-foreground">{t("commissionsPaid")}</div>
            <div className="text-xl font-bold font-mono tabular-nums mt-1 text-amber-600 dark:text-amber-400">
              -{impact.commissionCost.toLocaleString()} {market.currencySymbol}
            </div>
          </div>

          <div className="rounded-xl border border-border/70 bg-muted/40 p-4">
            <div className="text-xs text-muted-foreground">{t("wastageLeakage")}</div>
            <div className="text-xl font-bold font-mono tabular-nums mt-1 text-rose-600 dark:text-rose-400">
              -{impact.wastageCost.toLocaleString()} {market.currencySymbol}
            </div>
          </div>

          <div className="rounded-xl border border-border/70 bg-muted/40 p-4">
            <div className="text-xs text-muted-foreground">{t("currentNet")}</div>
            <div className="text-xl font-bold font-mono tabular-nums mt-1">
              {impact.currentNetContribution.toLocaleString()} {market.currencySymbol}
            </div>
          </div>

          <div className="sm:col-span-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                <TrendingUp className="size-4" />
                <span>{t("monthlyRecovery")}</span>
              </div>
              <div className="text-2xl font-extrabold font-mono tabular-nums text-emerald-700 dark:text-emerald-300 mt-1">
                +{impact.recoverableMonthlySavings.toLocaleString()} {market.currencySymbol}
              </div>
            </div>
            <div className="sm:text-end">
              <div className="text-xs text-muted-foreground">{t("annualGain")}</div>
              <div className="text-xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-300 mt-0.5">
                +{impact.estimatedAnnualGain.toLocaleString()} {market.currencySymbol}
              </div>
            </div>
          </div>

          <p className="sm:col-span-2 text-xs text-muted-foreground">
            {t("assumptionNote")}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
