"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CategorySelect, UnitSelect } from "@/components/inventario/CreatableSelect";
import { StockCounter } from "@/components/inventario/StockCounter";
import type { InventoryItem, ProductFormData } from "@/components/inventario/types";

type ProductFormModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "add" | "edit";
  item?: InventoryItem;
  extraCategories: string[];
  saving?: boolean;
  formatMoney: (amount: number) => string;
  currency: string;
  onSave: (data: ProductFormData) => void;
};

const emptyForm = (): ProductFormData => ({
  product: "",
  category: "Bebidas",
  unit: "kg",
  stock: 0,
  minimum: 0,
  costPrice: undefined,
});

export function ProductFormModal({
  open,
  onOpenChange,
  mode,
  item,
  extraCategories,
  saving,
  formatMoney,
  currency,
  onSave,
}: ProductFormModalProps) {
  const [form, setForm] = useState<ProductFormData>(emptyForm);

  useEffect(() => {
    if (!open) return;
    if (mode === "edit" && item) {
      setForm({
        product: item.product,
        category: item.category,
        unit: item.unit,
        stock: item.stock,
        minimum: item.minimum,
        costPrice: item.costPrice,
      });
    } else {
      setForm(emptyForm());
    }
  }, [open, mode, item]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.product.trim() || !form.category.trim() || !form.unit.trim()) return;
    // TODO: POST/PATCH /api/inventario cuando el backend esté listo
    onSave(form);
  };

  const currencyPrefix = useMemo(() => {
    const formatted = formatMoney(0);
    const numeric = formatted.replace(/[\d.,\s\u00a0]/g, "");
    return numeric || currency;
  }, [formatMoney, currency]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{mode === "add" ? "Añadir producto" : "Editar producto"}</DialogTitle>
          <DialogDescription>
            El producto quedará disponible en tu inventario de inmediato.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="productName">Nombre</Label>
            <Input
              id="productName"
              required
              value={form.product}
              onChange={(e) => setForm((f) => ({ ...f, product: e.target.value }))}
              placeholder="Ej. Café descafeinado"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <CategorySelect
              id="productCategory"
              label="Categoría"
              value={form.category}
              onChange={(category) => setForm((f) => ({ ...f, category }))}
              extraCategories={extraCategories}
            />
            <UnitSelect
              id="productUnit"
              label="Unidad"
              value={form.unit}
              onChange={(unit) => setForm((f) => ({ ...f, unit }))}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <StockCounter
              label={mode === "add" ? "Stock inicial" : "Stock actual"}
              value={form.stock}
              unit={form.unit}
              onChange={(stock) => setForm((f) => ({ ...f, stock }))}
            />
            <StockCounter
              label="Mínimo"
              value={form.minimum}
              unit={form.unit}
              onChange={(minimum) => setForm((f) => ({ ...f, minimum }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="costPrice">Precio de costo (opcional) · {currency}</Label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted">
                {currencyPrefix}
              </span>
              <Input
                id="costPrice"
                type="number"
                min={0}
                step="0.01"
                className="pl-10"
                value={form.costPrice ?? ""}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    costPrice: e.target.value ? Number(e.target.value) : undefined,
                  }))
                }
                placeholder="0.00"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Guardando…
                </>
              ) : (
                "Guardar"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
