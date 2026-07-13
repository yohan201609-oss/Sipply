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

type PaymentMethod = "CASH" | "CARD" | "QR" | "MIXED";

export function PaymentModal({
  open,
  onOpenChange,
  total,
  onConfirm,
  loading,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  total: number;
  onConfirm: (payload: { method: PaymentMethod; amount: number; reference?: string }) => Promise<void>;
  loading?: boolean;
}) {
  const { formatMoney: fmt } = useWorkspace();
  const [method, setMethod] = useState<PaymentMethod>("CASH");
  const [received, setReceived] = useState("");
  const [cardAmount, setCardAmount] = useState("");
  const [cashAmount, setCashAmount] = useState("");
  const [mixedReceived, setMixedReceived] = useState("");

  useEffect(() => {
    if (open) {
      setMethod("CASH");
      setReceived(total.toFixed(2));
      setCardAmount("");
      setCashAmount(total.toFixed(2));
      setMixedReceived("");
    }
  }, [open, total]);

  const change = useMemo(() => {
    const r = parseFloat(received) || 0;
    return Math.max(0, r - total);
  }, [received, total]);

  const mixedCash = parseFloat(cashAmount) || 0;
  const mixedCard = parseFloat(cardAmount) || 0;

  const mixedValid = useMemo(() => {
    return Math.abs(mixedCash + mixedCard - total) < 0.01;
  }, [mixedCash, mixedCard, total]);

  const mixedChange = useMemo(() => {
    if (mixedCash <= 0) return 0;
    const r = parseFloat(mixedReceived) || mixedCash;
    return Math.max(0, r - mixedCash);
  }, [mixedReceived, mixedCash]);

  const handleConfirm = async () => {
    if (method === "MIXED") {
      if (!mixedValid) return;
      await onConfirm({ method: "MIXED", amount: total, reference: `cash:${cashAmount},card:${cardAmount}` });
      return;
    }
    const amount = method === "CASH" ? total : total;
    await onConfirm({ method, amount });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Cobrar</DialogTitle>
          <DialogDescription>Total a pagar</DialogDescription>
        </DialogHeader>

        <p className="text-center text-4xl font-bold tracking-tight text-accent">{fmt(total)}</p>

        <div className="grid grid-cols-3 gap-2">
          {(["CASH", "CARD", "QR"] as const).map((m) => (
            <Button
              key={m}
              type="button"
              variant={method === m ? "default" : "outline"}
              onClick={() => setMethod(m)}
            >
              {m === "CASH" ? "Efectivo" : m === "CARD" ? "Tarjeta" : "QR"}
            </Button>
          ))}
        </div>

        <Button
          type="button"
          variant={method === "MIXED" ? "default" : "outline"}
          className="w-full"
          onClick={() => setMethod("MIXED")}
        >
          Mixto
        </Button>

        {method === "CASH" && (
          <div className="space-y-2">
            <Label htmlFor="received">Monto recibido</Label>
            <Input
              id="received"
              type="number"
              step="0.01"
              min={total}
              value={received}
              onChange={(e) => setReceived(e.target.value)}
            />
            <p className="text-center text-2xl font-semibold">
              Vuelto: <span className="text-accent">{fmt(change)}</span>
            </p>
          </div>
        )}

        {method === "MIXED" && (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Efectivo</Label>
                <Input type="number" step="0.01" value={cashAmount} onChange={(e) => setCashAmount(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Tarjeta / QR</Label>
                <Input type="number" step="0.01" value={cardAmount} onChange={(e) => setCardAmount(e.target.value)} />
              </div>
            </div>
            {!mixedValid && (
              <p className="text-center text-sm text-red-500">La suma debe ser {fmt(total)}</p>
            )}
            {mixedCash > 0 && (
              <div className="space-y-2">
                <Label htmlFor="mixed-received">Recibido en efectivo</Label>
                <Input
                  id="mixed-received"
                  type="number"
                  step="0.01"
                  min={mixedCash}
                  value={mixedReceived || cashAmount}
                  onChange={(e) => setMixedReceived(e.target.value)}
                />
                <p className="text-center text-lg font-semibold">
                  Vuelto: <span className="text-accent">{fmt(mixedChange)}</span>
                </p>
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={loading || (method === "MIXED" && !mixedValid)}
            onClick={() => void handleConfirm()}
          >
            {loading ? "Procesando…" : "Confirmar pago"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
