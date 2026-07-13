"use client";

import { motion } from "framer-motion";
import { Plus, Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CategoryPills } from "@/components/inventario/CategoryPills";
import { CriticalBanner } from "@/components/inventario/CriticalBanner";
import { InventoryEmptyState } from "@/components/inventario/InventoryEmptyState";
import { InventoryRowActions } from "@/components/inventario/InventoryRowActions";
import { InventoryToast } from "@/components/inventario/InventoryToast";
import { ProductFormModal } from "@/components/inventario/ProductFormModal";
import { StockAdjustModal } from "@/components/inventario/StockAdjustModal";
import {
  computeStockStatus,
  formatStockAmount,
  INITIAL_MOCK_ITEMS,
  statusVariant,
  STATUS_TOOLTIPS,
  type InventoryItem,
  type ProductFormData,
  type StockAdjustData,
  type StockStatus,
} from "@/components/inventario/types";
import { useWorkspace } from "@/lib/workspace-context";
import { cn } from "@/lib/utils";

export default function InventoryPage() {
  const { formatMoney, currency } = useWorkspace();

  const [items, setItems] = useState<InventoryItem[]>(INITIAL_MOCK_ITEMS);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Todas");
  const [criticalOnly, setCriticalOnly] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [productModalMode, setProductModalMode] = useState<"add" | "edit">("add");
  const [editingItem, setEditingItem] = useState<InventoryItem | undefined>();

  const [adjustModalOpen, setAdjustModalOpen] = useState(false);
  const [adjustingItem, setAdjustingItem] = useState<InventoryItem | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const categories = useMemo(() => {
    const set = new Set(items.map((i) => i.category));
    return Array.from(set).sort();
  }, [items]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      const q = search.toLowerCase();
      const matchSearch =
        !q || item.product.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
      const matchCategory = category === "Todas" || item.category === category;
      const matchCritical = !criticalOnly || item.status === "Crítico";
      return matchSearch && matchCategory && matchCritical;
    });
  }, [items, search, category, criticalOnly]);

  const criticalCount = items.filter((i) => i.status === "Crítico").length;

  const estimatedValue = useMemo(
    () => items.reduce((sum, i) => sum + i.stock * (i.costPrice ?? 0), 0),
    [items],
  );

  const openAddModal = () => {
    setProductModalMode("add");
    setEditingItem(undefined);
    setProductModalOpen(true);
  };

  const openEditModal = (item: InventoryItem) => {
    setProductModalMode("edit");
    setEditingItem(item);
    setProductModalOpen(true);
  };

  const openAdjustModal = (item: InventoryItem) => {
    setAdjustingItem(item);
    setAdjustModalOpen(true);
  };

  const upsertItem = useCallback((data: ProductFormData, existingId?: string) => {
    const status = computeStockStatus(data.stock, data.minimum);
    if (existingId) {
      setItems((prev) =>
        prev.map((i) =>
          i.id === existingId
            ? {
                ...i,
                product: data.product,
                category: data.category,
                unit: data.unit,
                stock: data.stock,
                minimum: data.minimum,
                costPrice: data.costPrice,
                status,
              }
            : i,
        ),
      );
      setToast(`${data.product} actualizado correctamente`);
    } else {
      const newItem: InventoryItem = {
        id: crypto.randomUUID(),
        ...data,
        status,
      };
      setItems((prev) => [...prev, newItem]);
      setToast(`${data.product} añadido al inventario`);
    }
    setProductModalOpen(false);
  }, []);

  const handleProductSave = (data: ProductFormData) => {
    setSaving(true);
    // TODO: conectar API real
    upsertItem(data, productModalMode === "edit" ? editingItem?.id : undefined);
    setSaving(false);
  };

  const handleStockAdjust = (data: StockAdjustData) => {
    if (!adjustingItem) return;
    setSaving(true);

    const prevStock = adjustingItem.stock;
    const delta = data.type === "in" ? data.quantity : -data.quantity;
    const nextStock = Math.max(0, Math.round((prevStock + delta) * 10) / 10);
    const status = computeStockStatus(nextStock, adjustingItem.minimum);

    setItems((prev) =>
      prev.map((i) =>
        i.id === adjustingItem.id ? { ...i, stock: nextStock, status } : i,
      ),
    );

    setToast(
      `Stock de ${adjustingItem.product} actualizado: ${formatStockAmount(prevStock, adjustingItem.unit)} → ${formatStockAmount(nextStock, adjustingItem.unit)}`,
    );
    setAdjustModalOpen(false);
    setAdjustingItem(null);
    setSaving(false);
  };

  const handleViewCritical = () => {
    setCriticalOnly(true);
    setCategory("Todas");
    setSearch("");
  };

  const handleCategoryChange = (cat: string) => {
    setCategory(cat);
    setCriticalOnly(false);
  };

  const showEmptyInventory = items.length === 0;
  const showSearchEmpty = !showEmptyInventory && filtered.length === 0 && (search.length > 0 || criticalOnly || category !== "Todas");

  return (
    <motion.div
      className="w-full space-y-8"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Inventario</h1>
          <p className="text-sm text-muted">
            Productos, ingredientes y movimientos conectados al modelo Prisma.
          </p>
        </div>
        <Button onClick={openAddModal}>
          <Plus className="h-4 w-4" />
          Añadir producto
        </Button>
      </div>

      <InventoryToast message={toast} onDismiss={() => setToast(null)} />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="border-border/80 bg-card/60">
          <CardHeader className="pb-2">
            <CardDescription>Total ítems</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{items.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-border/80 bg-card/60">
          <CardHeader className="pb-2">
            <CardDescription>Ítems críticos</CardDescription>
            <CardTitle className="text-2xl tabular-nums text-red-500">{criticalCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-border/80 bg-card/60">
          <CardHeader className="pb-2">
            <CardDescription>Valor estimado</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{formatMoney(estimatedValue)}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <CriticalBanner count={criticalCount} onViewCritical={handleViewCritical} />

      <Card className="border-border/80 bg-card/60">
        <CardHeader>
          <CardTitle>Stock actual</CardTitle>
          <CardDescription>Filtra por categoría o busca por nombre</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input
              placeholder="Buscar producto…"
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <CategoryPills categories={categories} active={criticalOnly ? "" : category} onChange={handleCategoryChange} />

          {criticalOnly ? (
            <p className="text-xs text-muted">
              Mostrando solo productos críticos.{" "}
              <button type="button" className="text-accent underline-offset-2 hover:underline" onClick={() => setCriticalOnly(false)}>
                Ver todos
              </button>
            </p>
          ) : null}

          {showEmptyInventory ? (
            <InventoryEmptyState variant="empty" onAddProduct={openAddModal} />
          ) : showSearchEmpty ? (
            <InventoryEmptyState
              variant="search"
              searchQuery={search || (criticalOnly ? "críticos" : category !== "Todas" ? category : "")}
              onClearSearch={() => {
                setSearch("");
                setCategory("Todas");
                setCriticalOnly(false);
              }}
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Producto</TableHead>
                    <TableHead>Categoría</TableHead>
                    <TableHead>Stock</TableHead>
                    <TableHead>Mínimo</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((item) => (
                    <TableRow
                      key={item.id}
                      className={cn(item.status === "Crítico" && "bg-red-50 dark:bg-red-950/20")}
                    >
                      <TableCell className="font-medium">{item.product}</TableCell>
                      <TableCell className="text-muted">{item.category}</TableCell>
                      <TableCell className="tabular-nums">{formatStockAmount(item.stock, item.unit)}</TableCell>
                      <TableCell className="tabular-nums text-muted">
                        {formatStockAmount(item.minimum, item.unit)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={item.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <InventoryRowActions item={item} onEdit={openEditModal} onAdjust={openAdjustModal} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <ProductFormModal
        open={productModalOpen}
        onOpenChange={setProductModalOpen}
        mode={productModalMode}
        item={editingItem}
        extraCategories={categories}
        saving={saving}
        formatMoney={formatMoney}
        currency={currency}
        onSave={handleProductSave}
      />

      <StockAdjustModal
        open={adjustModalOpen}
        onOpenChange={setAdjustModalOpen}
        item={adjustingItem}
        saving={saving}
        onConfirm={handleStockAdjust}
      />
    </motion.div>
  );
}

function StatusBadge({ status }: { status: StockStatus }) {
  return (
    <Badge variant={statusVariant(status)} title={STATUS_TOOLTIPS[status]}>
      {status}
    </Badge>
  );
}
