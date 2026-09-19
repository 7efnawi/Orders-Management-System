"use client";

import * as React from "react";
import { useTranslations, useLocale } from "next-intl";
import { Link } from "@/i18n/navigation";
import { OrderStatus, Role } from "@/types/enums";
import {
  Clock,
  Flame,
  AlertTriangle,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  RefreshCw,
  ChefHat,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  LayoutDashboard,
  UtensilsCrossed,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { LogoutButton } from "@/components/auth/logout-button";
import {
  playOrderChime,
  isAudioMuted,
  setAudioMuted,
  initAudioUnlock,
} from "@/lib/audioAlert";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export interface KitchenOrderItem {
  id: string;
  quantity: number;
  productName: string;
  productDescription?: string | null;
}

export interface KitchenOrder {
  id: string;
  orderNumber: string;
  externalId?: string | null;
  status: OrderStatus;
  createdAt: string | Date;
  confirmedAt?: string | Date | null;
  preparingAt?: string | Date | null;
  readyAt?: string | Date | null;
  notes?: string | null;
  brand: {
    id: string;
    name: string;
  };
  platform: {
    id: string;
    name: string;
  };
  customerName: string;
  items: KitchenOrderItem[];
}

interface KitchenScreenProps {
  initialBrands: Array<{ id: string; name: string }>;
  user: {
    id: string;
    name: string;
    email: string;
    role: Role;
  };
}

export function KitchenScreen({ initialBrands, user }: KitchenScreenProps) {
  const t = useTranslations("kitchen");
  const locale = useLocale();
  const isRtl = locale === "ar";

  // State
  const [orders, setOrders] = React.useState<KitchenOrder[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [selectedBrandId, setSelectedBrandId] = React.useState<string>("ALL");
  const [viewMode, setViewMode] = React.useState<"active" | "ready">("active");
  const [mobileColumn, setMobileColumn] = React.useState<"ALL" | "CONFIRMED" | "PREPARING">("ALL");
  const [audioMuted, setMutedState] = React.useState(false);
  const [isFullscreen, setIsFullscreen] = React.useState(false);
  const [currentTime, setCurrentTime] = React.useState<string>("");
  const [lastRefreshedAt, setLastRefreshedAt] = React.useState<Date>(new Date());
  const [transitioningId, setTransitioningId] = React.useState<string | null>(null);

  // Keep track of known order IDs to detect new orders for audio alert
  const knownOrderIdsRef = React.useRef<Set<string>>(new Set());
  const isFirstLoadRef = React.useRef(true);

  // Digital clock (ticking every second)
  React.useEffect(() => {
    function updateClock() {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString(locale === "ar" ? "ar-EG" : "en-US", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        })
      );
    }
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, [locale]);

  // Audio setup on mount
  React.useEffect(() => {
    setMutedState(isAudioMuted());
    const cleanupUnlock = initAudioUnlock();
    return () => cleanupUnlock();
  }, []);

  // Fullscreen state listener
  React.useEffect(() => {
    function onFullscreenChange() {
      setIsFullscreen(!!document.fullscreenElement);
    }
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  // Fetch kitchen orders
  const fetchOrders = React.useCallback(
    async (silent = false) => {
      if (!silent) setRefreshing(true);
      try {
        const params = new URLSearchParams();
        if (selectedBrandId !== "ALL") {
          params.append("brandId", selectedBrandId);
        }
        params.append("includeReady", "true");

        const res = await fetch(`/api/kitchen/orders?${params.toString()}`);
        if (!res.ok) throw new Error("Failed to load kitchen orders");

        const data: KitchenOrder[] = await res.json();

        // Detect new confirmed orders for audio chime
        const currentIds = new Set(data.map((o) => o.id));
        if (!isFirstLoadRef.current) {
          const hasNewConfirmed = data.some(
            (o) => o.status === OrderStatus.CONFIRMED && !knownOrderIdsRef.current.has(o.id)
          );
          if (hasNewConfirmed) {
            playOrderChime();
          }
        } else {
          isFirstLoadRef.current = false;
        }

        knownOrderIdsRef.current = currentIds;
        setOrders(data);
        setLastRefreshedAt(new Date());
      } catch (err) {
        console.error("Error fetching kitchen orders:", err);
        if (!silent) toast.error("تعذر تحديث طلبات المطبخ");
      } finally {
        setLoading(false);
        if (!silent) setRefreshing(false);
      }
    },
    [selectedBrandId]
  );

  // Initial fetch and 10s auto-refresh
  React.useEffect(() => {
    fetchOrders(false);
    const interval = setInterval(() => {
      fetchOrders(true);
    }, 10000);
    return () => clearInterval(interval);
  }, [fetchOrders]);

  // Toggle Mute
  const handleToggleMute = () => {
    const newState = !audioMuted;
    setAudioMuted(newState);
    setMutedState(newState);
    if (!newState) {
      playOrderChime();
    }
  };

  // Toggle Fullscreen
  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (err) {
      console.warn("Fullscreen request error:", err);
    }
  };

  // Status transition handler
  const handleStatusTransition = async (orderId: string, nextStatus: OrderStatus) => {
    setTransitioningId(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || "Failed to update order status");
      }

      // Optimistically update status in state
      setOrders((prev) =>
        prev.map((o) => {
          if (o.id === orderId) {
            return {
              ...o,
              status: nextStatus,
              preparingAt:
                nextStatus === OrderStatus.PREPARING ? new Date().toISOString() : o.preparingAt,
              readyAt: nextStatus === OrderStatus.READY ? new Date().toISOString() : o.readyAt,
            };
          }
          return o;
        })
      );

      toast.success(
        nextStatus === OrderStatus.PREPARING
          ? "تم بدء تحضير الطلب"
          : "تم تجهيز الطلب وهو جاهز للتسليم"
      );
    } catch (err: unknown) {
      const errorObj = err instanceof Error ? err : new Error(String(err));
      toast.error(errorObj.message);
    } finally {
      setTransitioningId(null);
    }
  };

  // Filtered orders
  const confirmedOrders = React.useMemo(
    () => orders.filter((o) => o.status === OrderStatus.CONFIRMED),
    [orders]
  );

  const preparingOrders = React.useMemo(
    () => orders.filter((o) => o.status === OrderStatus.PREPARING),
    [orders]
  );

  const readyOrders = React.useMemo(
    () => orders.filter((o) => o.status === OrderStatus.READY),
    [orders]
  );

  const totalActive = confirmedOrders.length + preparingOrders.length;

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-slate-950 text-slate-100">
      {/* ── Top Bar / Header ── */}
      <header className="flex h-20 shrink-0 items-center justify-between border-b border-slate-800 bg-slate-900/90 px-4 sm:px-6 backdrop-blur-md select-none">
        {/* Left / Start: Title & Live Clock */}
        <div className="flex items-center gap-4">
          <div className="flex size-12 items-center justify-center rounded-xl bg-orange-500/20 text-orange-400 border border-orange-500/40 shadow-inner">
            <ChefHat className="size-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black tracking-tight sm:text-2xl text-white">
                {t("title")}
              </h1>
              <Badge
                variant="outline"
                className="bg-orange-500/10 text-orange-400 border-orange-500/30 text-xs px-2 py-0.5 font-bold"
              >
                {t("totalActive", { count: totalActive })}
              </Badge>
            </div>
            <p className="text-xs font-mono tabular-nums text-slate-400 flex items-center gap-2">
              <Clock className="size-3.5 text-orange-400 animate-pulse" />
              <span className="font-semibold text-slate-200 text-sm tracking-wider">
                {currentTime || "--:--:--"}
              </span>
              <span className="text-[11px] text-slate-500 hidden sm:inline">
                ({t("autoRefresh")})
              </span>
            </p>
          </div>
        </div>

        {/* Center: Brand Filter Pills */}
        <div className="hidden lg:flex items-center gap-1.5 rounded-xl bg-slate-950/80 p-1.5 border border-slate-800">
          <button
            type="button"
            onClick={() => setSelectedBrandId("ALL")}
            className={cn(
              "px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer",
              selectedBrandId === "ALL"
                ? "bg-orange-500 text-white shadow-md shadow-orange-500/20"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-900"
            )}
          >
            {t("allBrands")}
          </button>
          {initialBrands.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setSelectedBrandId(b.id)}
              className={cn(
                "px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer",
                selectedBrandId === b.id
                  ? "bg-orange-500 text-white shadow-md shadow-orange-500/20"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-900"
              )}
            >
              {b.name}
            </button>
          ))}
        </div>

        {/* Right / End: Actions & Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* View Mode Toggle */}
          <div className="flex items-center rounded-lg bg-slate-950 p-1 border border-slate-800">
            <button
              type="button"
              onClick={() => setViewMode("active")}
              className={cn(
                "px-2.5 py-1 text-xs font-bold rounded-md transition-all cursor-pointer",
                viewMode === "active"
                  ? "bg-slate-800 text-white shadow-xs"
                  : "text-slate-400 hover:text-slate-200"
              )}
            >
              {t("activeTab")} ({totalActive})
            </button>
            <button
              type="button"
              onClick={() => setViewMode("ready")}
              className={cn(
                "px-2.5 py-1 text-xs font-bold rounded-md transition-all cursor-pointer",
                viewMode === "ready"
                  ? "bg-emerald-600/30 text-emerald-400 border border-emerald-500/40"
                  : "text-slate-400 hover:text-slate-200"
              )}
            >
              {t("readyTab")} ({readyOrders.length})
            </button>
          </div>

          {/* Sound Alert Toggle */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleToggleMute}
            title={audioMuted ? t("soundOff") : t("soundOn")}
            className={cn(
              "h-10 px-3 border-slate-700 bg-slate-800/80 cursor-pointer text-xs font-bold gap-1.5",
              audioMuted
                ? "text-slate-400 hover:text-slate-200"
                : "text-emerald-400 border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20"
            )}
          >
            {audioMuted ? (
              <>
                <VolumeX className="size-4" />
                <span className="hidden md:inline">{t("soundOff")}</span>
              </>
            ) : (
              <>
                <Volume2 className="size-4 animate-bounce" />
                <span className="hidden md:inline">{t("soundOn")}</span>
              </>
            )}
          </Button>

          {/* Fullscreen Toggle */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleToggleFullscreen}
            title={isFullscreen ? t("exitFullscreen") : t("fullscreen")}
            className="h-10 px-3 border-slate-700 bg-slate-800/80 text-slate-300 hover:text-white cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
          </Button>

          {/* Manual Refresh */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fetchOrders(false)}
            disabled={refreshing}
            title={t("refresh")}
            className="h-10 px-3 border-slate-700 bg-slate-800/80 text-slate-300 hover:text-white cursor-pointer"
          >
            <RefreshCw className={cn("size-4", refreshing && "animate-spin text-orange-400")} />
          </Button>

          {/* Dashboard Link for Owner/Manager */}
          {(user.role === Role.OWNER || user.role === Role.MANAGER) && (
            <Link
              href="/"
              className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-700 bg-slate-800/80 px-3 text-xs font-semibold text-slate-200 hover:bg-slate-700 hover:text-white transition-colors"
            >
              <LayoutDashboard className="size-4 mr-1.5 rtl:mr-0 rtl:ml-1.5" />
              <span className="hidden sm:inline">{t("backToDashboard")}</span>
            </Link>
          )}

          {/* Logout button for KITCHEN role */}
          {user.role === Role.KITCHEN && <LogoutButton />}
        </div>
      </header>

      {/* ── Main Prep Surface ── */}
      <main className="flex-1 min-h-0 overflow-y-auto md:overflow-hidden p-3 sm:p-4 md:p-6 bg-slate-950 flex flex-col">
        {loading ? (
          <div className="flex h-full w-full items-center justify-center flex-col gap-3">
            <ChefHat className="size-12 animate-pulse text-orange-500" />
            <p className="text-slate-400 font-semibold text-sm">{t("updating")}</p>
          </div>
        ) : viewMode === "ready" ? (
          /* Ready Orders View */
          <div className="flex-1 min-h-0 flex flex-col">
            <div className="mb-4 flex items-center justify-between shrink-0 select-none">
              <h2 className="text-lg font-bold text-emerald-400 flex items-center gap-2">
                <CheckCircle2 className="size-5" />
                {t("readyTab")} ({readyOrders.length})
              </h2>
            </div>
            {readyOrders.length === 0 ? (
              <div className="flex flex-1 items-center justify-center rounded-2xl border-2 border-dashed border-slate-800 p-8 text-center text-slate-500">
                <p className="text-base font-semibold">{t("noOrders")}</p>
              </div>
            ) : (
              <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 overflow-y-auto overscroll-contain touch-pan-y pb-8 pr-2 rtl:pr-0 rtl:pl-2 [scrollbar-width:thin] [scrollbar-color:theme(colors.slate.700)_transparent] [&::-webkit-scrollbar]:w-2.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-700 hover:[&::-webkit-scrollbar-thumb]:bg-slate-600 [&::-webkit-scrollbar-track]:bg-slate-900/40">
                {readyOrders.map((order) => (
                  <KitchenCard
                    key={order.id}
                    order={order}
                    isTransitioning={transitioningId === order.id}
                    onStatusChange={handleStatusTransition}
                    readOnly
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Active Prep Kanban Board (Queue vs Preparing) */
          <div className="flex-1 min-h-0 flex flex-col">
            {/* Mobile Column Switcher (< md) */}
            <div className="flex md:hidden items-center justify-center mb-3 shrink-0 select-none">
              <div className="grid grid-cols-3 rounded-xl bg-slate-900 p-1 border border-slate-800 w-full gap-1">
                <button
                  type="button"
                  onClick={() => setMobileColumn("ALL")}
                  className={cn(
                    "py-2 text-xs font-bold rounded-lg transition-all cursor-pointer text-center",
                    mobileColumn === "ALL"
                      ? "bg-slate-800 text-white shadow-xs"
                      : "text-slate-400 hover:text-slate-200"
                  )}
                >
                  {t("allColumns")} ({totalActive})
                </button>
                <button
                  type="button"
                  onClick={() => setMobileColumn("CONFIRMED")}
                  className={cn(
                    "py-2 text-xs font-bold rounded-lg transition-all cursor-pointer text-center",
                    mobileColumn === "CONFIRMED"
                      ? "bg-amber-500/25 text-amber-300 border border-amber-500/40 shadow-xs"
                      : "text-slate-400 hover:text-slate-200"
                  )}
                >
                  {t("confirmedColumn")} ({confirmedOrders.length})
                </button>
                <button
                  type="button"
                  onClick={() => setMobileColumn("PREPARING")}
                  className={cn(
                    "py-2 text-xs font-bold rounded-lg transition-all cursor-pointer text-center",
                    mobileColumn === "PREPARING"
                      ? "bg-orange-500/25 text-orange-300 border border-orange-500/40 shadow-xs"
                      : "text-slate-400 hover:text-slate-200"
                  )}
                >
                  {t("preparingColumn")} ({preparingOrders.length})
                </button>
              </div>
            </div>

            {/* Prep Columns Grid */}
            <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
              {/* Column 1: CONFIRMED (في الانتظار) */}
              <div
                className={cn(
                  "flex h-full min-h-0 flex-col rounded-2xl border border-slate-800/80 bg-slate-900/50 p-3 sm:p-4 shadow-xl",
                  mobileColumn !== "ALL" && mobileColumn !== "CONFIRMED" && "hidden md:flex"
                )}
              >
                {/* Column Header */}
                <div className="mb-3 sm:mb-4 flex items-center justify-between border-b border-slate-800 pb-3 shrink-0 select-none">
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-4 rounded-full bg-amber-500 animate-ping opacity-75" />
                    <span className="flex size-3 -ml-5.5 rtl:-ml-0 rtl:-mr-5.5 rounded-full bg-amber-500" />
                    <h2 className="text-lg font-extrabold text-amber-400">
                      {t("confirmedColumn")}
                    </h2>
                  </div>
                  <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/40 text-sm px-3 py-1 font-mono font-bold">
                    {confirmedOrders.length}
                  </Badge>
                </div>

                {/* Cards List */}
                <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y space-y-4 pr-2 rtl:pr-0 rtl:pl-2 pb-6 [scrollbar-width:thin] [scrollbar-color:theme(colors.slate.700)_transparent] [&::-webkit-scrollbar]:w-2.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-700 hover:[&::-webkit-scrollbar-thumb]:bg-slate-600 [&::-webkit-scrollbar-track]:bg-slate-900/40">
                  {confirmedOrders.length === 0 ? (
                    <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-800 text-slate-500">
                      <p className="text-sm font-semibold">{t("noOrders")}</p>
                    </div>
                  ) : (
                    confirmedOrders.map((order) => (
                      <KitchenCard
                        key={order.id}
                        order={order}
                        isTransitioning={transitioningId === order.id}
                        onStatusChange={handleStatusTransition}
                        actionType="startPrep"
                      />
                    ))
                  )}
                </div>
              </div>

              {/* Column 2: PREPARING (قيد التحضير) */}
              <div
                className={cn(
                  "flex h-full min-h-0 flex-col rounded-2xl border border-slate-800/80 bg-slate-900/50 p-3 sm:p-4 shadow-xl",
                  mobileColumn !== "ALL" && mobileColumn !== "PREPARING" && "hidden md:flex"
                )}
              >
                {/* Column Header */}
                <div className="mb-3 sm:mb-4 flex items-center justify-between border-b border-slate-800 pb-3 shrink-0 select-none">
                  <div className="flex items-center gap-2.5">
                    <Flame className="size-5 text-orange-500 animate-pulse" />
                    <h2 className="text-lg font-extrabold text-orange-400">
                      {t("preparingColumn")}
                    </h2>
                  </div>
                  <Badge className="bg-orange-500/20 text-orange-300 border-orange-500/40 text-sm px-3 py-1 font-mono font-bold">
                    {preparingOrders.length}
                  </Badge>
                </div>

                {/* Cards List */}
                <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y space-y-4 pr-2 rtl:pr-0 rtl:pl-2 pb-6 [scrollbar-width:thin] [scrollbar-color:theme(colors.slate.700)_transparent] [&::-webkit-scrollbar]:w-2.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-700 hover:[&::-webkit-scrollbar-thumb]:bg-slate-600 [&::-webkit-scrollbar-track]:bg-slate-900/40">
                  {preparingOrders.length === 0 ? (
                    <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-800 text-slate-500">
                      <p className="text-sm font-semibold">{t("noOrders")}</p>
                    </div>
                  ) : (
                    preparingOrders.map((order) => (
                      <KitchenCard
                        key={order.id}
                        order={order}
                        isTransitioning={transitioningId === order.id}
                        onStatusChange={handleStatusTransition}
                        actionType="markReady"
                      />
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

// ── Chef Ticket Card ──
function KitchenCard({
  order,
  isTransitioning,
  onStatusChange,
  actionType,
  readOnly = false,
}: {
  order: KitchenOrder;
  isTransitioning: boolean;
  onStatusChange: (id: string, next: OrderStatus) => void;
  actionType?: "startPrep" | "markReady";
  readOnly?: boolean;
}) {
  const t = useTranslations("kitchen");

  // Live timer calculation
  const [elapsed, setElapsed] = React.useState<number>(0);

  const startTime = React.useMemo(() => {
    const raw = order.preparingAt || order.confirmedAt || order.createdAt;
    return new Date(raw).getTime();
  }, [order.preparingAt, order.confirmedAt, order.createdAt]);

  React.useEffect(() => {
    function calc() {
      const diffSec = Math.max(0, Math.floor((Date.now() - startTime) / 1000));
      setElapsed(diffSec);
    }
    calc();
    const timer = setInterval(calc, 1000);
    return () => clearInterval(timer);
  }, [startTime]);

  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");
  const formattedTime = `${mm}:${ss}`;

  const isOverdue = elapsed >= 900; // >= 15 min
  const isWarning = elapsed >= 600 && !isOverdue; // 10-15 min

  // Extract concise sequence for oversized display (last 4 chars or full number)
  const shortNum = React.useMemo(() => {
    const parts = order.orderNumber.split("-");
    return parts.length >= 3 ? parts[parts.length - 1] : order.orderNumber;
  }, [order.orderNumber]);

  return (
    <div
      className={cn(
        "flex flex-col rounded-xl border bg-slate-900 transition-all p-4 shadow-md",
        isOverdue
          ? "border-red-500/80 ring-2 ring-red-500/50 bg-red-950/20"
          : isWarning
          ? "border-amber-500/70 ring-1 ring-amber-500/40 bg-amber-950/10"
          : "border-slate-800 hover:border-slate-700"
      )}
    >
      {/* Top Meta: Order ID & Timer */}
      <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black font-mono tracking-tight text-white">
              #{shortNum}
            </span>
            <span className="text-xs font-mono text-slate-400">
              {order.orderNumber}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <Badge
              variant="outline"
              className="bg-slate-800 text-slate-200 border-slate-700 text-xs font-semibold px-2 py-0.5"
            >
              {order.brand.name}
            </Badge>
            <Badge
              variant="outline"
              className="bg-indigo-500/15 text-indigo-300 border-indigo-500/40 text-xs font-semibold px-2 py-0.5"
            >
              {order.platform.name}
            </Badge>
            {order.customerName && (
              <span className="text-xs text-slate-400 truncate max-w-[120px]">
                {order.customerName}
              </span>
            )}
          </div>
        </div>

        {/* Timer Badge */}
        {!readOnly && (
          <div
            className={cn(
              "flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-mono text-xs font-bold tabular-nums border",
              isOverdue
                ? "bg-red-500/20 text-red-400 border-red-500/60 animate-pulse"
                : isWarning
                ? "bg-amber-500/20 text-amber-400 border-amber-500/50"
                : "bg-slate-800 text-slate-300 border-slate-700"
            )}
          >
            {isOverdue ? (
              <Flame className="size-3.5 text-red-400 animate-bounce" />
            ) : (
              <Clock className="size-3.5 text-slate-400" />
            )}
            <span>{formattedTime}</span>
          </div>
        )}
      </div>

      {/* Special Chef Notes (if any) */}
      {order.notes && (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5 text-amber-300">
          <AlertTriangle className="size-4 shrink-0 mt-0.5 text-amber-400" />
          <div className="text-xs font-bold leading-relaxed">
            <span className="underline mr-1 rtl:mr-0 rtl:ml-1">{t("notes")}</span>
            {order.notes}
          </div>
        </div>
      )}

      {/* Items List */}
      <div className="mt-3 flex-1 space-y-2 py-1">
        {order.items.map((item) => (
          <div
            key={item.id}
            className="flex items-start justify-between gap-3 rounded-lg bg-slate-950/60 p-2.5 border border-slate-800/80"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-orange-500/20 text-orange-400 font-mono text-sm font-black border border-orange-500/40">
                {item.quantity}x
              </span>
              <span className="text-base font-bold text-slate-100">
                {item.productName}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Large Touch Action Button (>= 56px height) */}
      {!readOnly && actionType && (
        <div className="mt-4 pt-2">
          {actionType === "startPrep" ? (
            <Button
              type="button"
              disabled={isTransitioning}
              onClick={() => onStatusChange(order.id, OrderStatus.PREPARING)}
              className="h-14 min-h-[56px] w-full text-base sm:text-lg font-black tracking-wide rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-[0.98] text-slate-950 shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
            >
              <Flame className="size-5 mr-2 rtl:mr-0 rtl:ml-2" />
              {isTransitioning ? t("updating") : t("startPrep")}
            </Button>
          ) : (
            <Button
              type="button"
              disabled={isTransitioning}
              onClick={() => onStatusChange(order.id, OrderStatus.READY)}
              className="h-14 min-h-[56px] w-full text-base sm:text-lg font-black tracking-wide rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white shadow-lg shadow-emerald-600/20 transition-all cursor-pointer"
            >
              <CheckCircle2 className="size-5 mr-2 rtl:mr-0 rtl:ml-2" />
              {isTransitioning ? t("updating") : t("markReady")}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
