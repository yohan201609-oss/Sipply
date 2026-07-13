"use client";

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
import { useWorkspace } from "@/lib/workspace-context";

export type ShiftSummaryPreview = {
  orderCount: number;
  totalSales: number;
  byMethod: Record<string, number>;
  expectedCash: number;
  openAmount: number;
  cashSales: number;
};

export function CloseShiftModal({
  open,
  onOpenChange,
  summary,
  onConfirm,
  loading,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  summary: ShiftSummaryPreview | null;
  onConfirm: (payload: { closeAmount: number; notes?: string }) => Promise<void>;
  loading?: boolean;
}) {
  const { formatMoney: fmt } = useWorkspace();
  const [counted, setCounted] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (open && summary) {
      setCounted(summary.expectedCash.toFixed(2));
      setNotes("");
    }
  }, [open, summary]);

  const difference = useMemo(() => {
    if (!summary) return 0;
    return (parseFloat(counted) || 0) - summary.expectedCash;
  }, [counted, summary]);

  const diffOk = Math.abs(difference) <= 50;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Cerrar turno</DialogTitle>
          <DialogDescription>Revisa el resumen antes de cerrar la caja.</DialogDescription>
        </DialogHeader>

        {summary && (
          <div className="space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-border p-3">
              <span className="text-muted">Órdenes cerradas</span>
              <span className="text-right font-medium">{summary.orderCount}</span>
              <span className="text-muted">Ventas totales</span>
              <span className="text-right font-medium">{fmt(summary.totalSales)}</span>
              <span className="text-muted">Efectivo en ventas</span>
              <span className="text-right font-medium">{fmt(summary.cashSales)}</span>
              <span className="text-muted">Efectivo esperado</span>
              <span className="text-right font-semibold">{fmt(summary.expectedCash)}</span>
            </div>
            {Object.entries(summary.byMethod).map(([method, amount]) => (
              <div key={method} className="flex justify-between text-muted">
                <span>{method}</span>
                <span>{fmt(amount)}</span>
              </div>
            ))}
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="counted">Efectivo contado</Label>
          <Input
            id="counted"
            type="number"
            step="0.01"
            value={counted}
            onChange={(e) => setCounted(e.target.value)}
          />
          <p className={`text-center text-xl font-semibold ${diffOk ? "text-emerald-600" : "text-red-500"}`}>
            Diferencia: {fmt(difference)}
            {!diffOk && " — revisar caja"}
          </p>
        </div>

        <div className="space-y-1">
          <Label htmlFor="notes">Notas</Label>
          <Input id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Opcional" />
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={loading || !summary}
            onClick={() =>
              void onConfirm({ closeAmount: parseFloat(counted) || 0, notes: notes || undefined })
            }
          >
            {loading ? "Cerrando…" : "Cerrar turno y generar reporte"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
