"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Link2, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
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
  ChannelWebhookConfigView,
  ProductChannelMappingView,
} from "@/services/webhooks";

interface SkuMappingsTabProps {
  configs: ChannelWebhookConfigView[];
  products: Array<{
    id: string;
    name: string;
    price: number;
    categoryName: string;
    brandName: string;
  }>;
  mappings: ProductChannelMappingView[];
  onRefresh: () => Promise<void>;
}

export function SkuMappingsTab({
  configs,
  products,
  mappings,
  onRefresh,
}: SkuMappingsTabProps) {
  const t = useTranslations("webhooks.mappings");
  const tErr = useTranslations("webhooks");

  const [platformId, setPlatformId] = React.useState(configs[0]?.platformId ?? "");
  const [productId, setProductId] = React.useState(products[0]?.id ?? "");
  const [externalSku, setExternalSku] = React.useState("");
  const [externalName, setExternalName] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const [filterPlatformId, setFilterPlatformId] = React.useState("ALL");
  const [search, setSearch] = React.useState("");
  const [deactivatingId, setDeactivatingId] = React.useState<string | null>(null);

  async function handleSaveMapping(e: React.FormEvent) {
    e.preventDefault();
    if (!platformId || !productId || !externalSku.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/webhooks/mappings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platformId,
          productId,
          externalSku: externalSku.trim(),
          externalName: externalName.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || tErr("error"));

      toast.success(t("savedMapping"));
      setExternalSku("");
      setExternalName("");
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tErr("error"));
    } finally {
      setSaving(false);
    }
  }

  async function handleDeactivate(id: string) {
    setDeactivatingId(id);
    try {
      const res = await fetch(`/api/webhooks/mappings/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || tErr("error"));
      toast.success(t("deactivatedMapping"));
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tErr("error"));
    } finally {
      setDeactivatingId(null);
    }
  }

  const filteredMappings = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return mappings.filter((m) => {
      if (filterPlatformId !== "ALL" && m.platformId !== filterPlatformId) {
        return false;
      }
      if (!q) return true;
      return (
        m.externalSku.toLowerCase().includes(q) ||
        (m.externalName ?? "").toLowerCase().includes(q) ||
        m.productName.toLowerCase().includes(q)
      );
    });
  }, [mappings, filterPlatformId, search]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Link2 className="size-5 text-primary" />
            <span>{t("title")}</span>
          </CardTitle>
          <CardDescription>{t("desc")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleSaveMapping}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
          >
            <div className="space-y-1.5">
              <Label>{t("platformLabel")}</Label>
              <Select value={platformId} onValueChange={setPlatformId}>
                <SelectTrigger className="h-10 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {configs.map((c) => (
                    <SelectItem key={c.platformId} value={c.platformId}>
                      {c.platformName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>{t("productLabel")}</Label>
              <Select value={productId} onValueChange={setProductId}>
                <SelectTrigger className="h-10 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {products.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.brandName} — {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sku-code">{t("externalSkuLabel")}</Label>
              <Input
                id="sku-code"
                value={externalSku}
                onChange={(e) => setExternalSku(e.target.value)}
                placeholder={t("externalSkuPlaceholder")}
                className="h-10 font-mono text-xs"
                dir="ltr"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sku-ext-name">{t("externalNameLabel")}</Label>
              <Input
                id="sku-ext-name"
                value={externalName}
                onChange={(e) => setExternalName(e.target.value)}
                placeholder={t("externalNamePlaceholder")}
                className="h-10"
              />
            </div>

            <Button
              type="submit"
              className="h-10 min-h-11 gap-1.5 w-full"
              disabled={saving || !platformId || !productId}
            >
              <Plus className="size-4" />
              <span>{saving ? t("savingMapping") : t("saveMapping")}</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="size-4 text-muted-foreground absolute top-3 start-3 pointer-events-none" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("searchPlaceholder")}
              className="h-10 ps-9"
            />
          </div>
          <Select value={filterPlatformId} onValueChange={setFilterPlatformId}>
            <SelectTrigger className="h-10 w-full sm:w-56">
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
        </CardHeader>
        <CardContent>
          {filteredMappings.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              {t("empty")}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border/70">
              <Table className="table-fixed w-full">
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[15%] min-w-[110px]">
                      {t("cols.platform")}
                    </TableHead>
                    <TableHead className="w-[20%] min-w-[140px]">
                      {t("cols.externalSku")}
                    </TableHead>
                    <TableHead className="w-[22%] min-w-[140px]">
                      {t("cols.externalName")}
                    </TableHead>
                    <TableHead className="w-[23%] min-w-[150px]">
                      {t("cols.internalProduct")}
                    </TableHead>
                    <TableHead className="w-[10%] min-w-[90px]">
                      {t("cols.status")}
                    </TableHead>
                    <TableHead className="w-[10%] min-w-[90px] text-end">
                      {t("cols.actions")}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredMappings.map((m) => (
                    <TableRow key={m.id}>
                      <TableCell className="truncate font-medium">
                        {m.platformName}
                      </TableCell>
                      <TableCell className="font-mono text-xs truncate" dir="ltr">
                        {m.externalSku}
                      </TableCell>
                      <TableCell className="truncate text-muted-foreground">
                        {m.externalName || "—"}
                      </TableCell>
                      <TableCell className="truncate font-medium">
                        {m.productName}
                      </TableCell>
                      <TableCell>
                        <Badge variant={m.isActive ? "default" : "secondary"}>
                          {m.isActive ? t("active") : t("inactive")}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-end">
                        {m.isActive && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="min-h-11 text-destructive hover:text-destructive"
                            disabled={deactivatingId === m.id}
                            onClick={() => handleDeactivate(m.id)}
                          >
                            {t("deactivate")}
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
