"use client";

import {
  ArrowRight,
  Banknote,
  Clock,
  Menu,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  UtensilsCrossed,
  Wine,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiJson } from "@/lib/api-client";
import { joinTenantRoom, getPosSocket } from "@/lib/pos-socket";
import { useWorkspace } from "@/lib/workspace-context";
import { cn } from "@/lib/utils";
import { CloseShiftModal, type ShiftSummaryPreview } from "./close-shift-modal";
import {
  DEFAULT_POS_TAX_RATE,
  estimateOrderTotals,
  inferTaxRate,
  withLineTotals,
} from "./pos-order-math";
import { PaymentModal } from "./payment-modal";
import {
  formatElapsed,
  normalizeOrderOpenedAt,
  normalizeTablesForDisplay,
  paymentMethodLabel,
  productAvatarClass,
  productInitial,
  tableCardClass,
} from "./pos-display-utils";
import { PosToast } from "./pos-toast";

const BRANCH_KEY = "sipply_pos_branch_id";

type Branch = { id: string; name: string };
type CashShift = { id: string; branchId: string; openedAt: string; openAmount: number; status: string };
type TableRow = {
  id: string;
  number: number;
  name: string;
  capacity: number;
  status: string;
  activeOrder: { id: string; status: string; openedAt: string; total: number; itemCount: number } | null;
};
type OrderItem = {
  id: string;
  productId: string;
  name: string;
  price: number;
  quantity: number;
  notes: string | null;
  status: string;
  lineTotal?: number;
};
type PosOrder = {
  id: string;
  branchId: string;
  tableId: string | null;
  type: string;
  status: string;
  notes: string | null;
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  openedAt: string;
  items: OrderItem[];
  payments: { id: string; method: string; amount: number }[];
  diningTable?: { id: string; number: number; name: string } | null;
};
type CatalogCategory = {
  id: string;
  name: string;
  slug: string;
  products: {
    id: string;
    name: string;
    price: number;
    stockAvailable: number | null;
    outOfStock: boolean;
  }[];
};

function tableStatusBadge(status: string) {
  if (status === "IN_PROGRESS") return { variant: "default" as const, label: "En cocina", className: "bg-teal-500/15 text-teal-700 border-teal-500/25 dark:text-teal-300" };
  return null;
}

const ORDER_STATUS_LABEL: Record<string, string> = {
  OPEN: "Abierta",
  IN_PROGRESS: "En cocina",
  READY: "Lista",
  CLOSED: "Cerrada",
  CANCELLED: "Cancelada",
};

function formatShiftTime(date: string | Date | null | undefined) {
  if (!date) return "—";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("es-DO", { hour: "2-digit", minute: "2-digit" });
}

function getOrderLabel(
  order: PosOrder | null,
  selectedTable?: TableRow | null,
): string {
  if (!order) return "Orden";
  if (order.diningTable != null) return `Mesa ${order.diningTable.number}`;
  if (selectedTable) return `Mesa ${selectedTable.number}`;
  if (order.type === "BAR") return "Barra";
  if (order.type === "TAKEAWAY") return "Para llevar";
  return "Orden";
}

function isAbortError(e: unknown): boolean {
  return e instanceof DOMException && e.name === "AbortError";
}

function OrderPanelSkeleton({ label }: { label: string }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col animate-pulse">
      <div className="border-b border-border px-4 py-3">
        <div className="h-6 w-32 rounded-md bg-foreground/10" />
        <div className="mt-2 h-3 w-24 rounded-md bg-foreground/5" />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <p className="text-center text-sm text-muted">Cargando {label}…</p>
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-16 rounded-xl border border-border bg-foreground/5" />
        ))}
      </div>
      <div className="space-y-2 border-t border-border p-4">
        <div className="h-4 rounded bg-foreground/5" />
        <div className="h-8 rounded bg-foreground/10" />
      </div>
    </div>
  );
}

const ITEMS_SYNC_DEBOUNCE_MS = 280;

type LayoutMode = "mobile" | "tablet" | "desktop";

function useLayoutMode(): LayoutMode {
  const [mode, setMode] = useState<LayoutMode>("desktop");
  useEffect(() => {
    const update = () => {
      const w = window.innerWidth;
      if (w < 768) setMode("mobile");
      else if (w < 1024) setMode("tablet");
      else setMode("desktop");
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return mode;
}

export function PosClient() {
  const { formatMoney: fmt, currency } = useWorkspace();
  const layoutMode = useLayoutMode();
  const orderCacheRef = useRef(new Map<string, PosOrder>());
  const loadOrderAbortRef = useRef<AbortController | null>(null);
  const confirmedOrderRef = useRef<PosOrder | null>(null);
  const activeOrderRef = useRef<PosOrder | null>(null);
  const taxRateRef = useRef(DEFAULT_POS_TAX_RATE);
  const discountRef = useRef(0);
  const branchIdRef = useRef("");
  const loadCatalogRef = useRef<(bid: string) => Promise<void>>(async () => {});
  const itemsSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const itemsSyncAbortRef = useRef<AbortController | null>(null);
  const itemsSyncVersionRef = useRef(0);
  const pendingItemsSyncRef = useRef<{ items: OrderItem[]; removeIds: string[] } | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchId, setBranchId] = useState("");
  const [shift, setShift] = useState<CashShift | null>(null);
  const [tables, setTables] = useState<TableRow[]>([]);
  const [catalog, setCatalog] = useState<CatalogCategory[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [activeOrder, setActiveOrder] = useState<PosOrder | null>(null);
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [orderPanelLoading, setOrderPanelLoading] = useState(false);
  const [switchingTableId, setSwitchingTableId] = useState<string | null>(null);
  const [leftTab, setLeftTab] = useState<"tables" | "bar" | "takeaway">("tables");
  const [search, setSearch] = useState("");
  const [catTab, setCatTab] = useState("");
  const [discount, setDiscount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [itemsSyncing, setItemsSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [payOpen, setPayOpen] = useState(false);
  const [closeShiftOpen, setCloseShiftOpen] = useState(false);
  const [openShiftOpen, setOpenShiftOpen] = useState(false);
  const [openAmount, setOpenAmount] = useState("0");
  const [shiftSummary, setShiftSummary] = useState<ShiftSummaryPreview | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [tenantId, setTenantId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [kitchenSending, setKitchenSending] = useState(false);
  const [mobileTab, setMobileTab] = useState<"tables" | "order" | "products">("tables");
  const [tablesSheetOpen, setTablesSheetOpen] = useState(false);
  const [catalogSheetOpen, setCatalogSheetOpen] = useState(false);

  const currencySymbol = useMemo(() => {
    const formatted = fmt(0);
    const symbol = formatted.replace(/[\d.,\s\u00a0]/g, "");
    return symbol || currency;
  }, [fmt, currency]);

  const branchOptions = useMemo(
    () => branches.map((b) => ({ value: b.id, label: b.name })),
    [branches],
  );

  const loadBranches = useCallback(async () => {
    const list = await apiJson<Branch[]>("/branches");
    setBranches(list);
    const saved = localStorage.getItem(BRANCH_KEY);
    const id = saved && list.some((b) => b.id === saved) ? saved : list[0]?.id ?? "";
    setBranchId(id);
  }, []);

  const loadShift = useCallback(async (bid: string) => {
    if (!bid) return;
    const current = await apiJson<CashShift | null>(`/pos/shifts/current?branchId=${bid}`);
    if (current && current.openedAt) {
      setShift(current);
    } else if (current) {
      setShift({ ...current, openedAt: new Date().toISOString() });
    } else {
      setShift(null);
    }
  }, []);

  const cacheOrder = useCallback((order: PosOrder) => {
    orderCacheRef.current.set(order.id, order);
  }, []);

  const prefetchActiveOrders = useCallback(async (bid: string) => {
    try {
      const orders = await apiJson<PosOrder[]>(`/pos/orders?branchId=${bid}`);
      for (const o of orders) {
        orderCacheRef.current.set(o.id, o);
      }
    } catch {
      /* prefetch opcional */
    }
  }, []);

  const patchTableLocal = useCallback(
    (tableId: string, patch: Partial<TableRow>) => {
      setTables((prev) => prev.map((t) => (t.id === tableId ? { ...t, ...patch } : t)));
    },
    [],
  );

  const applyOrder = useCallback(
    (order: PosOrder, options?: { confirmed?: boolean }) => {
      const normalized = {
        ...order,
        openedAt: normalizeOrderOpenedAt(order.openedAt),
      };
      cacheOrder(normalized);
      setActiveOrder(normalized);
      activeOrderRef.current = normalized;
      setDiscount(normalized.discount);
      setSelectedTableId(normalized.tableId);
      taxRateRef.current = inferTaxRate(normalized.subtotal, normalized.tax, normalized.discount);
      if (options?.confirmed !== false) {
        confirmedOrderRef.current = normalized;
      }
    },
    [cacheOrder],
  );

  const patchTableOrderSummary = useCallback(
    (order: PosOrder) => {
      if (!order.tableId) return;
      patchTableLocal(order.tableId, {
        status: "OCCUPIED",
        activeOrder: {
          id: order.id,
          status: order.status,
          openedAt: normalizeOrderOpenedAt(order.openedAt),
          total: order.total,
          itemCount: order.items.reduce((s, i) => s + i.quantity, 0),
        },
      });
    },
    [patchTableLocal],
  );

  const cancelPendingItemsSync = useCallback(() => {
    if (itemsSyncTimerRef.current) {
      clearTimeout(itemsSyncTimerRef.current);
      itemsSyncTimerRef.current = null;
    }
    itemsSyncAbortRef.current?.abort();
    itemsSyncAbortRef.current = null;
    pendingItemsSyncRef.current = null;
  }, []);

  const flushItemsSync = useCallback(async () => {
    const pending = pendingItemsSyncRef.current;
    const order = activeOrderRef.current;
    if (!pending || !order) return;

    itemsSyncAbortRef.current?.abort();
    const controller = new AbortController();
    itemsSyncAbortRef.current = controller;
    const version = ++itemsSyncVersionRef.current;
    setItemsSyncing(true);

    try {
      const serverOrder = await apiJson<PosOrder>(`/pos/orders/${order.id}/items`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          items: pending.items.map((i) => ({
            ...(i.id ? { id: i.id } : {}),
            productId: i.productId,
            quantity: i.quantity,
            notes: i.notes ?? undefined,
          })),
          removeIds: pending.removeIds,
          discount: discountRef.current,
        }),
      });
      if (controller.signal.aborted || version !== itemsSyncVersionRef.current) return;
      applyOrder(serverOrder, { confirmed: true });
      patchTableOrderSummary(serverOrder);
    } catch (e) {
      if (isAbortError(e)) return;
      const msg = e instanceof Error ? e.message : "Error al guardar";
      setError(msg);
      if (confirmedOrderRef.current) {
        applyOrder(confirmedOrderRef.current, { confirmed: true });
        patchTableOrderSummary(confirmedOrderRef.current);
      }
      if (msg.includes("no son válidos")) {
        void loadCatalogRef.current(branchIdRef.current);
      }
    } finally {
      if (!controller.signal.aborted && version === itemsSyncVersionRef.current) {
        setItemsSyncing(false);
      }
      pendingItemsSyncRef.current = null;
    }
  }, [applyOrder, patchTableOrderSummary]);

  const scheduleItemsSync = useCallback(
    (items: OrderItem[], removeIds: string[] = []) => {
      pendingItemsSyncRef.current = { items, removeIds };
      if (itemsSyncTimerRef.current) clearTimeout(itemsSyncTimerRef.current);
      itemsSyncTimerRef.current = setTimeout(() => {
        itemsSyncTimerRef.current = null;
        void flushItemsSync();
      }, ITEMS_SYNC_DEBOUNCE_MS);
    },
    [flushItemsSync],
  );

  const applyOptimisticItems = useCallback(
    (items: OrderItem[], removeIds: string[] = []) => {
      const base = activeOrderRef.current;
      if (!base) return;
      const totals = estimateOrderTotals(items, discountRef.current, taxRateRef.current);
      const optimistic: PosOrder = {
        ...base,
        items: withLineTotals(items),
        ...totals,
      };
      applyOrder(optimistic, { confirmed: false });
      patchTableOrderSummary(optimistic);
      scheduleItemsSync(items, removeIds);
    },
    [applyOrder, patchTableOrderSummary, scheduleItemsSync],
  );

  const flushItemsSyncNow = useCallback(async () => {
    if (itemsSyncTimerRef.current) {
      clearTimeout(itemsSyncTimerRef.current);
      itemsSyncTimerRef.current = null;
    }
    if (pendingItemsSyncRef.current) {
      await flushItemsSync();
    }
  }, [flushItemsSync]);

  useEffect(() => {
    activeOrderRef.current = activeOrder;
  }, [activeOrder]);

  useEffect(() => {
    discountRef.current = discount;
  }, [discount]);

  useEffect(() => () => cancelPendingItemsSync(), [cancelPendingItemsSync]);

  const loadTables = useCallback(
    async (bid: string) => {
      if (!bid) return;
      const [data] = await Promise.all([
        apiJson<TableRow[]>(`/pos/tables?branchId=${bid}`),
        prefetchActiveOrders(bid),
      ]);
      setTables(normalizeTablesForDisplay(data));
    },
    [prefetchActiveOrders],
  );

  const loadCatalog = useCallback(async (bid: string) => {
    if (!bid) return;
    setCatalogLoading(true);
    setCatalogError(null);
    try {
      const data = await apiJson<{ categories: CatalogCategory[] }>(`/pos/catalog?branchId=${bid}`);
      const cats = data.categories ?? [];
      setCatalog(cats);
      const firstWithProducts = cats.find((c) => c.products.length > 0);
      if (firstWithProducts) {
        setCatTab((prev) => (prev && cats.some((c) => c.id === prev) ? prev : firstWithProducts.id));
      }
    } catch (e) {
      setCatalog([]);
      setCatalogError(e instanceof Error ? e.message : "No se pudo cargar el catálogo");
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalogRef.current = loadCatalog;
  }, [loadCatalog]);

  useEffect(() => {
    branchIdRef.current = branchId;
  }, [branchId]);

  const loadOrder = useCallback(
    async (id: string, options?: { silent?: boolean }) => {
      loadOrderAbortRef.current?.abort();
      const controller = new AbortController();
      loadOrderAbortRef.current = controller;

      if (!options?.silent) {
        setOrderPanelLoading(true);
      }

      try {
        const order = await apiJson<PosOrder>(`/pos/orders/${id}`, { signal: controller.signal });
        if (controller.signal.aborted) return;
        applyOrder(order);
      } catch (e) {
        if (isAbortError(e)) return;
        throw e;
      } finally {
        if (!controller.signal.aborted && !options?.silent) {
          setOrderPanelLoading(false);
          setSwitchingTableId(null);
        }
      }
    },
    [applyOrder],
  );

  const refreshAll = useCallback(async () => {
    if (!branchId) return;
    await Promise.all([loadShift(branchId), loadTables(branchId), loadCatalog(branchId)]);
    if (activeOrder?.id) {
      try {
        await loadOrder(activeOrder.id, { silent: true });
      } catch {
        setActiveOrder(null);
        setSelectedTableId(null);
      }
    }
  }, [branchId, loadShift, loadTables, loadCatalog, loadOrder, activeOrder?.id]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    void loadBranches();
    try {
      const raw = localStorage.getItem("sipply_session");
      if (raw) {
        const s = JSON.parse(raw) as { tenant?: { id?: string } };
        if (s.tenant?.id) setTenantId(s.tenant.id);
      }
    } catch {
      /* ignore */
    }
    void apiJson<{ role: string }>("/auth/me")
      .then((me) => setRole(me.role))
      .catch(() => {});
  }, [loadBranches]);

  useEffect(() => {
    if (!branchId) return;
    localStorage.setItem(BRANCH_KEY, branchId);
    void loadShift(branchId);
    void loadTables(branchId);
    void loadCatalog(branchId);
  }, [branchId, loadShift, loadTables, loadCatalog]);

  useEffect(() => {
    if (!tenantId) return;
    joinTenantRoom(tenantId);
    const socket = getPosSocket();
    const onRefresh = () => void refreshAll();
    socket.on("order.updated", onRefresh);
    socket.on("table.updated", onRefresh);
    return () => {
      socket.off("order.updated", onRefresh);
      socket.off("table.updated", onRefresh);
    };
  }, [tenantId, refreshAll]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return catalog.map((cat) => ({
      ...cat,
      products: cat.products.filter((p) => !q || p.name.toLowerCase().includes(q)),
    }));
  }, [catalog, search]);

  const canManage = role === "ADMIN" || role === "MANAGER" || role === "OWNER";

  const openTableOrder = async (table: TableRow) => {
    if (!shift) {
      setError("Abre un turno de caja antes de tomar órdenes.");
      return;
    }
    if (activeOrder?.tableId === table.id && !orderPanelLoading) {
      return;
    }

    await flushItemsSyncNow();
    cancelPendingItemsSync();

    setError(null);
    setSelectedTableId(table.id);
    setSwitchingTableId(table.id);

    if (table.activeOrder) {
      const cached = orderCacheRef.current.get(table.activeOrder.id);
      if (cached) {
        applyOrder(cached);
        setSwitchingTableId(null);
        setOrderPanelLoading(false);
        if (layoutMode === "mobile") setMobileTab("order");
        void loadOrder(table.activeOrder.id, { silent: true });
        return;
      }
      try {
        await loadOrder(table.activeOrder.id);
        if (layoutMode === "mobile") setMobileTab("order");
      } catch (e) {
        if (!isAbortError(e)) {
          setError(e instanceof Error ? e.message : "Error al cargar la orden");
        }
        setSwitchingTableId(null);
        setOrderPanelLoading(false);
      }
      return;
    }

    const previousTableId = activeOrder?.tableId ?? null;
    setActiveOrder(null);
    setOrderPanelLoading(true);
    try {
      const order = await apiJson<PosOrder>("/pos/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          branchId,
          tableId: table.id,
          type: "DINE_IN",
          items: [],
        }),
      });
      applyOrder(order);
      patchTableLocal(table.id, {
        status: "OCCUPIED",
        activeOrder: {
          id: order.id,
          status: order.status,
          openedAt: normalizeOrderOpenedAt(order.openedAt),
          total: order.total,
          itemCount: 0,
        },
      });
      if (layoutMode === "mobile") setMobileTab("order");
      if (previousTableId && previousTableId !== table.id) {
        patchTableLocal(previousTableId, { status: "AVAILABLE", activeOrder: null });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al abrir mesa");
      setSelectedTableId(activeOrder?.tableId ?? null);
    } finally {
      setOrderPanelLoading(false);
      setSwitchingTableId(null);
    }
  };

  const startQuickOrder = async (type: "BAR" | "TAKEAWAY") => {
    if (!shift) {
      setError("Abre un turno de caja primero.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const order = await apiJson<PosOrder>("/pos/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ branchId, type, items: [] }),
      });
      applyOrder(order);
      setSelectedTableId(null);
      if (layoutMode === "mobile") setMobileTab("order");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setLoading(false);
    }
  };

  const addProduct = (productId: string, name: string, price: number) => {
    if (!activeOrder || !shift) return;
    if (productId.startsWith("mock-")) {
      setError("Recarga la página para sincronizar el catálogo con el servidor.");
      void loadCatalog(branchId);
      return;
    }
    const base = activeOrderRef.current ?? activeOrder;
    const existing = base.items.find((i) => i.productId === productId);
    const next = existing
      ? base.items.map((i) =>
          i.productId === productId ? { ...i, quantity: i.quantity + 1 } : i,
        )
      : [
          ...base.items,
          {
            id: "",
            productId,
            name,
            price,
            quantity: 1,
            notes: null,
            status: "PENDING",
          },
        ];
    applyOptimisticItems(next);
  };

  const changeQty = (item: OrderItem, delta: number) => {
    const base = activeOrderRef.current;
    if (!base) return;
    const nextQty = item.quantity + delta;
    if (nextQty <= 0) {
      const removeIds = item.id ? [item.id] : [];
      const next = base.items.filter((i) =>
        item.id ? i.id !== item.id : i.productId !== item.productId,
      );
      applyOptimisticItems(next, removeIds);
      return;
    }
    applyOptimisticItems(
      base.items.map((i) =>
        i.id === item.id || (!i.id && i.productId === item.productId)
          ? { ...i, quantity: nextQty }
          : i,
      ),
    );
  };

  const removeLine = (item: OrderItem) => {
    const base = activeOrderRef.current;
    if (!base) return;
    const removeIds = item.id ? [item.id] : [];
    applyOptimisticItems(
      base.items.filter((i) => (item.id ? i.id !== item.id : i.productId !== item.productId)),
      removeIds,
    );
  };

  const sendToKitchen = async () => {
    if (!activeOrder) return;
    await flushItemsSyncNow();
    setKitchenSending(true);
    const label =
      activeOrder.diningTable != null
        ? `Mesa ${activeOrder.diningTable.number}`
        : activeOrder.type === "BAR"
          ? "Barra"
          : activeOrder.type === "TAKEAWAY"
            ? "Para llevar"
            : "Orden";
    try {
      // TODO: POST /api/pos/ordenes/[id]/cocina
      const order = await apiJson<PosOrder>(`/pos/orders/${activeOrder.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "IN_PROGRESS" }),
      });
      applyOrder(order);
      if (order.tableId) {
        patchTableLocal(order.tableId, {
          activeOrder: {
            id: order.id,
            status: order.status,
            openedAt: normalizeOrderOpenedAt(order.openedAt),
            total: order.total,
            itemCount: order.items.reduce((s, i) => s + i.quantity, 0),
          },
        });
      }
      setToast(`✓ Orden de ${label} enviada a cocina`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setKitchenSending(false);
    }
  };

  const handlePay = async (payload: { method: string; amount: number; reference?: string }) => {
    if (!activeOrder) return;
    const payLabel = getOrderLabel(activeOrder, tables.find((t) => t.id === selectedTableId));
    await flushItemsSyncNow();
    setLoading(true);
    try {
      const order = await apiJson<PosOrder>(`/pos/orders/${activeOrder.id}/pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (order.status === "CLOSED") {
        setToast(`✓ ${payLabel} cobrada — ${fmt(order.total)} en ${paymentMethodLabel(payload.method)}`);
        setActiveOrder(null);
        setSelectedTableId(null);
        orderCacheRef.current.delete(order.id);
        if (order.tableId) {
          patchTableLocal(order.tableId, { status: "AVAILABLE", activeOrder: null });
        }
        if (layoutMode === "mobile") setMobileTab("tables");
      } else {
        applyOrder(order);
      }
      setPayOpen(false);
      void prefetchActiveOrders(branchId);
      void loadTables(branchId);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al cobrar");
    } finally {
      setLoading(false);
    }
  };

  const cancelOrder = async () => {
    if (!activeOrder || !canManage) return;
    if (!confirm("¿Cancelar esta orden?")) return;
    setLoading(true);
    try {
      await apiJson(`/pos/orders/${activeOrder.id}`, { method: "DELETE" });
      orderCacheRef.current.delete(activeOrder.id);
      if (activeOrder.tableId) {
        patchTableLocal(activeOrder.tableId, { status: "AVAILABLE", activeOrder: null });
      }
      setActiveOrder(null);
      setSelectedTableId(null);
      void prefetchActiveOrders(branchId);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo cancelar");
    } finally {
      setLoading(false);
    }
  };

  const openShift = async () => {
    setLoading(true);
    try {
      const s = await apiJson<CashShift>("/pos/shifts/open", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ branchId, openAmount: parseFloat(openAmount) || 0 }),
      });
      setShift(s);
      setOpenShiftOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al abrir turno");
    } finally {
      setLoading(false);
    }
  };

  const prepareCloseShift = async () => {
    if (!shift) return;
    const summary = await apiJson<ShiftSummaryPreview>(`/pos/shifts/${shift.id}/summary`);
    setShiftSummary(summary);
    setCloseShiftOpen(true);
  };

  const closeShift = async (payload: { closeAmount: number; notes?: string }) => {
    setLoading(true);
    try {
      await apiJson("/pos/shifts/close", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      setShift(null);
      setCloseShiftOpen(false);
      setActiveOrder(null);
      await refreshAll();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al cerrar");
    } finally {
      setLoading(false);
    }
  };

  const selectedTable = tables.find((t) => t.id === selectedTableId);
  const highlightedTableId = selectedTableId ?? activeOrder?.tableId ?? null;

  const orderTitle = getOrderLabel(activeOrder, selectedTable);

  const showOrderSkeleton = orderPanelLoading && !activeOrder;
  const orderPanelBusy = orderPanelLoading || loading;
  const payOrKitchenBusy = orderPanelBusy || itemsSyncing || kitchenSending;

  const renderTablesGrid = () => (
    <div className="grid grid-cols-2 gap-2">
      {tables.map((table) => {
        const elapsed = table.activeOrder ? formatElapsed(table.activeOrder.openedAt) : null;
        const kitchenBadge = table.activeOrder ? tableStatusBadge(table.activeOrder.status) : null;
        return (
          <button
            key={table.id}
            type="button"
            disabled={!shift || switchingTableId === table.id}
            onClick={() => {
              void openTableOrder(table);
              setTablesSheetOpen(false);
            }}
            className={cn(
              "relative flex aspect-square flex-col items-center justify-center rounded-xl p-2 text-center transition backdrop-blur-sm",
              tableCardClass(table, highlightedTableId === table.id),
              switchingTableId === table.id && "opacity-70",
            )}
          >
            {switchingTableId === table.id && (
              <span className="absolute inset-0 flex items-center justify-center rounded-xl bg-background/40">
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-accent border-t-transparent" />
              </span>
            )}
            <span className="text-2xl font-bold">{table.number}</span>
            <span className="text-[10px] text-muted">{table.capacity} pax</span>
            {!table.activeOrder ? (
              <span className="mt-1 text-[10px] text-muted">Disponible</span>
            ) : (
              <>
                {elapsed ? (
                  <span className="mt-1 flex items-center gap-0.5 text-[10px] text-muted">
                    <Clock className="h-3 w-3" />
                    {elapsed}
                  </span>
                ) : null}
                <span className="text-xs font-semibold">{fmt(table.activeOrder.total)}</span>
                {kitchenBadge ? (
                  <Badge variant={kitchenBadge.variant} className={cn("mt-1 text-[9px]", kitchenBadge.className)}>
                    {kitchenBadge.label}
                  </Badge>
                ) : null}
              </>
            )}
          </button>
        );
      })}
    </div>
  );

  const renderLeftPanel = () => (
    <>
      <div className="space-y-2 border-b border-border p-3">
        <Label className="text-xs text-muted">Sucursal</Label>
        <Select
          id="pos-branch"
          value={branchId}
          onValueChange={setBranchId}
          options={branchOptions}
          disabled={branches.length === 0}
        />
        {shift ? (
          <div className="flex items-center justify-between gap-2">
            <Badge variant="success" className="text-xs">
              Turno desde {formatShiftTime(shift.openedAt)}
            </Badge>
            <Button type="button" size="sm" variant="outline" onClick={() => void prepareCloseShift()}>
              Cerrar
            </Button>
          </div>
        ) : (
          <Button type="button" size="sm" className="w-full" onClick={() => setOpenShiftOpen(true)}>
            <Banknote className="mr-1 h-4 w-4" />
            Abrir turno
          </Button>
        )}
      </div>
      <Tabs value={leftTab} onValueChange={(v) => setLeftTab(v as typeof leftTab)} className="flex min-h-0 flex-1 flex-col">
        <TabsList className="mx-2 mt-2 grid w-auto grid-cols-3">
          <TabsTrigger value="tables">Mesas</TabsTrigger>
          <TabsTrigger value="bar">Barra</TabsTrigger>
          <TabsTrigger value="takeaway">Llevar</TabsTrigger>
        </TabsList>
        <TabsContent value="tables" className="min-h-0 flex-1 overflow-y-auto p-2">
          {renderTablesGrid()}
        </TabsContent>
        <TabsContent value="bar" className="p-3">
          <Button
            type="button"
            className="w-full"
            disabled={!shift || loading}
            onClick={() => void startQuickOrder("BAR")}
          >
            Nueva orden barra
          </Button>
        </TabsContent>
        <TabsContent value="takeaway" className="p-3">
          <Button
            type="button"
            className="w-full"
            disabled={!shift || loading}
            onClick={() => void startQuickOrder("TAKEAWAY")}
          >
            Nueva para llevar
          </Button>
        </TabsContent>
      </Tabs>
    </>
  );

  const renderCatalogPanel = () => (
    <>
      <div className="border-b border-border p-3">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted" />
          <Input
            className="pl-8"
            placeholder="Buscar producto…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>
      {catalogError && (
        <div className="mx-3 mt-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-1.5 text-xs text-amber-800 dark:text-amber-300">
          {catalogError}
        </div>
      )}
      {catalogLoading ? (
        <div className="flex min-h-0 flex-1 flex-col gap-2 p-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl border border-border bg-foreground/5" />
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="flex flex-col items-center gap-2 p-4 text-center text-sm text-muted">
          <p>Sin productos en esta sucursal</p>
          <Button type="button" size="sm" variant="outline" onClick={() => void loadCatalog(branchId)}>
            Recargar catálogo
          </Button>
        </div>
      ) : (
        <Tabs value={catTab || filteredProducts[0]?.id} onValueChange={setCatTab} className="flex min-h-0 flex-1 flex-col">
          <TabsList className="mx-2 mt-2 flex h-auto flex-wrap justify-start gap-1 bg-transparent p-0">
            {filteredProducts.map((cat) => (
              <TabsTrigger key={cat.id} value={cat.id} className="text-xs">
                {cat.name}
              </TabsTrigger>
            ))}
          </TabsList>
          {filteredProducts.map((cat) => (
            <TabsContent key={cat.id} value={cat.id} className="min-h-0 flex-1 overflow-y-auto p-2">
              <div className="grid gap-2">
                {cat.products.length === 0 ? (
                  <p className="py-6 text-center text-xs text-muted">Sin resultados</p>
                ) : (
                  cat.products.map((p) => (
                    <Card
                      key={p.id}
                      className={cn(
                        "cursor-pointer transition hover:ring-2 hover:ring-accent/30",
                        p.outOfStock && "pointer-events-none opacity-50",
                      )}
                    >
                      <button
                        type="button"
                        disabled={!activeOrder || p.outOfStock}
                        className="w-full text-left"
                        onClick={() => {
                          addProduct(p.id, p.name, p.price);
                          setCatalogSheetOpen(false);
                        }}
                      >
                        <CardContent className="flex gap-3 p-3">
                          <div
                            className={cn(
                              "flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-lg font-semibold ring-2",
                              productAvatarClass(cat.name),
                            )}
                          >
                            {productInitial(p.name)}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-medium leading-tight">{p.name}</p>
                            <p className="text-sm text-accent">{fmt(p.price)}</p>
                            {p.stockAvailable !== null && p.stockAvailable <= 5 && (
                              <Badge variant="warning" className="mt-1 text-[10px]">
                                Stock: {p.stockAvailable}
                              </Badge>
                            )}
                          </div>
                        </CardContent>
                      </button>
                    </Card>
                  ))
                )}
              </div>
            </TabsContent>
          ))}
        </Tabs>
      )}
    </>
  );

  const renderOrderPanel = () => (
    <section
      className={cn(
        "relative flex min-h-0 min-w-0 flex-1 flex-col transition-opacity duration-150",
        (orderPanelLoading || itemsSyncing) && activeOrder && "opacity-90",
      )}
    >
      {showOrderSkeleton ? (
        <OrderPanelSkeleton label={selectedTable ? `mesa ${selectedTable.number}` : "orden"} />
      ) : activeOrder ? (
        <>
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
            <div>
              <h2 className="text-lg font-semibold">{orderTitle}</h2>
              <div className="flex flex-wrap items-center gap-1 text-xs text-muted">
                {formatElapsed(activeOrder.openedAt) ? (
                  <>
                    <Clock className="h-3 w-3 shrink-0" />
                    <span>{formatElapsed(activeOrder.openedAt)}</span>
                    <span aria-hidden>·</span>
                  </>
                ) : null}
                <Badge
                  variant={activeOrder.status === "IN_PROGRESS" ? "default" : "secondary"}
                  className={activeOrder.status === "IN_PROGRESS" ? "bg-teal-500/15 text-teal-700 border-teal-500/25 dark:text-teal-300" : undefined}
                >
                  {ORDER_STATUS_LABEL[activeOrder.status] ?? activeOrder.status}
                </Badge>
                {itemsSyncing && (
                  <span className="inline-flex items-center gap-1 text-accent">
                    <span className="h-3 w-3 animate-spin rounded-full border border-accent border-t-transparent" />
                    Guardando…
                  </span>
                )}
              </div>
            </div>
            {canManage && activeOrder.status !== "CLOSED" && (
              <Button type="button" variant="outline" size="sm" onClick={() => void cancelOrder()}>
                Cancelar
              </Button>
            )}
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {activeOrder.items.length === 0 ? (
              <div className="flex h-full min-h-[200px] flex-col items-center justify-center gap-4 text-center">
                <ShoppingCart className="h-14 w-14 text-muted/40" strokeWidth={1.25} />
                <p className="max-w-xs text-sm text-muted">Aún no hay productos en esta orden</p>
                <div className="flex items-center gap-2 text-xs text-muted/80">
                  <span>Elige del catálogo</span>
                  <ArrowRight className="h-4 w-4 animate-pulse text-accent" aria-hidden />
                </div>
              </div>
            ) : (
              <ul className="space-y-2">
                {activeOrder.items.map((item) => (
                  <li
                    key={item.id || item.productId}
                    className="flex items-center gap-2 rounded-xl border border-border bg-card/50 p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{item.name}</p>
                      <p className="text-xs text-muted">
                        {fmt(item.price)} × {item.quantity} = {fmt(item.lineTotal ?? item.price * item.quantity)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button type="button" size="icon" variant="outline" onClick={() => changeQty(item, -1)}>
                        <Minus className="h-4 w-4" />
                      </Button>
                      <span className="w-6 text-center text-sm">{item.quantity}</span>
                      <Button type="button" size="icon" variant="outline" onClick={() => changeQty(item, 1)}>
                        <Plus className="h-4 w-4" />
                      </Button>
                      <Button type="button" size="icon" variant="ghost" onClick={() => removeLine(item)}>
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <footer className="space-y-3 border-t border-border p-4">
            <div className="flex items-center gap-2 text-sm">
              <Label className="text-muted">
                Descuento ({currencySymbol})
              </Label>
              <Input
                type="number"
                className="h-8 w-24"
                value={discount}
                onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                onBlur={(e) => {
                  const d = parseFloat(e.target.value) || 0;
                  discountRef.current = d;
                  setDiscount(d);
                  if (activeOrderRef.current) {
                    applyOptimisticItems(activeOrderRef.current.items);
                  }
                }}
              />
            </div>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-muted">Subtotal</span>
                <span>{fmt(activeOrder.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Impuesto</span>
                <span>{fmt(activeOrder.tax)}</span>
              </div>
              <div className="flex justify-between text-lg font-bold">
                <span>Total</span>
                <span>{fmt(activeOrder.total)}</span>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                className={cn(
                  "flex-1",
                  (payOrKitchenBusy || activeOrder.items.length === 0) && "cursor-not-allowed opacity-50",
                )}
                disabled={payOrKitchenBusy || activeOrder.items.length === 0}
                onClick={() => void sendToKitchen()}
              >
                <UtensilsCrossed className="mr-1 h-4 w-4" />
                {kitchenSending ? "Enviando…" : "Enviar a cocina"}
              </Button>
              <Button
                type="button"
                className={cn(
                  "flex-1",
                  (payOrKitchenBusy || activeOrder.total <= 0) && "cursor-not-allowed opacity-50",
                )}
                disabled={payOrKitchenBusy || activeOrder.total <= 0}
                onClick={() => setPayOpen(true)}
              >
                Cobrar
              </Button>
            </div>
          </footer>
        </>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center text-muted">
          <UtensilsCrossed className="mb-2 h-12 w-12 opacity-40" />
          <p>Selecciona una mesa o crea una orden de barra / para llevar</p>
        </div>
      )}
    </section>
  );

  return (
    <div className="-m-4 flex h-[calc(100dvh-3.5rem)] flex-col md:-m-8 md:h-[calc(100dvh-4rem)]">
      <PosToast message={toast} onDismiss={() => setToast(null)} />

      {error && (
        <div className="mx-2 mt-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-600">
          {error}
          <button type="button" className="ml-2 underline" onClick={() => setError(null)}>
            Cerrar
          </button>
        </div>
      )}

      {layoutMode === "desktop" && (
        <div className="flex min-h-0 flex-1">
          <aside className="flex w-72 shrink-0 flex-col border-r border-border glass-strong">{renderLeftPanel()}</aside>
          {renderOrderPanel()}
          <aside className="flex w-80 shrink-0 flex-col border-l border-border glass">{renderCatalogPanel()}</aside>
        </div>
      )}

      {layoutMode === "tablet" && (
        <div className="relative flex min-h-0 flex-1">
          <div className="flex w-14 shrink-0 flex-col items-center gap-2 border-r border-border glass-strong py-3">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-10 w-10"
              aria-label="Abrir mesas"
              onClick={() => setTablesSheetOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>
            <Button
              type="button"
              variant={leftTab === "tables" ? "default" : "ghost"}
              size="icon"
              className="h-10 w-10"
              aria-label="Mesas"
              onClick={() => {
                setLeftTab("tables");
                setTablesSheetOpen(true);
              }}
            >
              <UtensilsCrossed className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant={leftTab === "bar" ? "default" : "ghost"}
              size="icon"
              className="h-10 w-10"
              aria-label="Barra"
              onClick={() => {
                setLeftTab("bar");
                setTablesSheetOpen(true);
              }}
            >
              <Wine className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant={leftTab === "takeaway" ? "default" : "ghost"}
              size="icon"
              className="h-10 w-10"
              aria-label="Para llevar"
              onClick={() => {
                setLeftTab("takeaway");
                setTablesSheetOpen(true);
              }}
            >
              <ShoppingBag className="h-4 w-4" />
            </Button>
          </div>
          {renderOrderPanel()}
          {activeOrder ? (
            <Button
              type="button"
              className="fixed bottom-6 right-6 z-40 gap-2 shadow-lg"
              onClick={() => setCatalogSheetOpen(true)}
            >
              <Plus className="h-4 w-4" />
              Agregar producto
            </Button>
          ) : null}
          <Sheet open={tablesSheetOpen} onOpenChange={setTablesSheetOpen}>
            <SheetContent side="left" className="flex w-[min(100vw,20rem)] flex-col p-0">
              <SheetHeader className="border-b border-border p-4">
                <SheetTitle>Mesas y órdenes</SheetTitle>
              </SheetHeader>
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden">{renderLeftPanel()}</div>
            </SheetContent>
          </Sheet>
          <Sheet open={catalogSheetOpen} onOpenChange={setCatalogSheetOpen}>
            <SheetContent side="right" className="flex w-[min(100vw,22rem)] flex-col p-0">
              <SheetHeader className="border-b border-border p-4">
                <SheetTitle>Productos</SheetTitle>
              </SheetHeader>
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden">{renderCatalogPanel()}</div>
            </SheetContent>
          </Sheet>
        </div>
      )}

      {layoutMode === "mobile" && (
        <Tabs
          value={mobileTab}
          onValueChange={(v) => setMobileTab(v as typeof mobileTab)}
          className="flex min-h-0 flex-1 flex-col"
        >
          <TabsList className="mx-2 mt-2 grid w-auto grid-cols-3">
            <TabsTrigger value="tables">Mesas</TabsTrigger>
            <TabsTrigger value="order">Orden</TabsTrigger>
            <TabsTrigger value="products">Productos</TabsTrigger>
          </TabsList>
          <TabsContent value="tables" className="min-h-0 flex-1 overflow-hidden">
            <aside className="flex h-full flex-col glass-strong">{renderLeftPanel()}</aside>
          </TabsContent>
          <TabsContent value="order" className="min-h-0 flex-1 overflow-hidden">
            {renderOrderPanel()}
          </TabsContent>
          <TabsContent value="products" className="min-h-0 flex-1 overflow-hidden">
            <aside className="flex h-full flex-col glass">{renderCatalogPanel()}</aside>
          </TabsContent>
        </Tabs>
      )}

      <PaymentModal
        open={payOpen}
        onOpenChange={setPayOpen}
        total={activeOrder?.total ?? 0}
        onConfirm={handlePay}
        loading={loading}
      />

      <CloseShiftModal
        open={closeShiftOpen}
        onOpenChange={setCloseShiftOpen}
        summary={shiftSummary}
        onConfirm={closeShift}
        loading={loading}
      />

      <Dialog open={openShiftOpen} onOpenChange={setOpenShiftOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Abrir turno de caja</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Fondo inicial (efectivo)</Label>
            <Input type="number" step="0.01" value={openAmount} onChange={(e) => setOpenAmount(e.target.value)} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpenShiftOpen(false)}>
              Cancelar
            </Button>
            <Button type="button" disabled={loading} onClick={() => void openShift()}>
              Abrir turno
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
