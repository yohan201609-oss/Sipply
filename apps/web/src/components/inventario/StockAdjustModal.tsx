"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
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
import { Select } from "@/components/ui/select";
import { StockCounter } from "@/components/inventario/StockCounter";
import { ADJUST_REASONS, formatStockAmount, type InventoryItem, type StockAdjustData } from "@/components/inventario/types";
import { cn } from "@/lib/utils";

type StockAdjustModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: InventoryItem | null;
  saving?: boolean;
  onConfirm: (data: StockAdjustData) => void;
};

export function StockAdjustModal({ open, onOpenChange, item, saving, onConfirm }: StockAdjustModalProps) {
  const [type, setType] = useState<"in" | "out">("in");
  const [quantity, setQuantity] = useState(1);
  const [reason, setReason] = useState("compra");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!open) return;
    setType("in");
    setQuantity(1);
    setReason("compra");
    setNote("");
  }, [open, item?.id]);

  if (!item) return null;

  const reasonOptions = ADJUST_REASONS.map((r) => ({ value: r.value, label: r.label }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: POST /api/inventario/[id]/ajuste
    onConfirm({
      type,
      quantity,
      reason,
      note: note.trim() || undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Ajustar stock</DialogTitle>
          <DialogDescription>Registra una entrada o salida de inventario.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="rounded-xl border border-border/80 bg-background/50 p-4 text-center">
            <p className="text-lg font-semibold">{item.product}</p>
            <p className="mt-2 text-3xl font-bold tabular-nums text-accent">
              {formatStockAmount(item.stock, item.unit)}
            </p>
            <p className="mt-1 text-xs text-muted">Stock actual</p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant={type === "in" ? "default" : "outline"}
              className={cn(type === "in" && "ring-1 ring-accent/25")}
              onClick={() => setType("in")}
            >
              Entrada ↑
            </Button>
            <Button
              type="button"
              variant={type === "out" ? "default" : "outline"}
              className={cn(type === "out" && "ring-1 ring-accent/25")}
              onClick={() => setType("out")}
            >
              Salida ↓
            </Button>
          </div>

          <StockCounter
            label="Cantidad a ajustar"
            value={quantity}
            unit={item.unit}
            min={stepMin(item.unit)}
            onChange={setQuantity}
          />

          <div className="space-y-2">
            <Label htmlFor="adjustReason">Motivo</Label>
            <Select id="adjustReason" value={reason} onValueChange={setReason} options={reasonOptions} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="adjustNote">Nota (opcional)</Label>
            <Input
              id="adjustNote"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Detalle del movimiento…"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving || quantity <= 0}>
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Guardando…
                </>
              ) : (
                "Confirmar ajuste"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function stepMin(unit: string): number {
  const u = unit.toLowerCase();
  if (u === "kg" || u === "l") return 0.5;
  return 1;
}
