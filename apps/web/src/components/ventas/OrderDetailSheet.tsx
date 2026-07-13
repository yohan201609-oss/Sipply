"use client";

import { Check, Eye, Printer } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { statusBadgeVariant, type Order } from "@/components/ventas/types";

type OrderDetailSheetProps = {
  order: Order | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  formatMoney: (amount: number) => string;
};

export function OrderDetailSheet({ order, open, onOpenChange, formatMoney }: OrderDetailSheetProps) {
  if (!order) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-full max-w-md flex-col p-0 sm:max-w-md">
        <SheetHeader className="space-y-2">
          <SheetTitle>Orden {order.id}</SheetTitle>
          <SheetDescription>
            {order.dateLabel} · {order.time}
          </SheetDescription>
          <Badge variant={statusBadgeVariant(order.status)}>{order.status}</Badge>
        </SheetHeader>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-2">
          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Productos</h3>
            <ul className="space-y-2">
              {order.items.map((item) => (
                <li
                  key={`${item.name}-${item.quantity}`}
                  className="flex items-center justify-between rounded-lg border border-border/80 px-3 py-2 text-sm"
                >
                  <span>
                    {item.name} × {item.quantity}
                  </span>
                  <span className="font-medium tabular-nums">{formatMoney(item.quantity * item.unitPrice)}</span>
                </li>
              ))}
            </ul>
          </section>

          {order.reference ? (
            <section>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Referencia</p>
              <p className="mt-1 text-sm">{order.reference}</p>
            </section>
          ) : null}

          <section className="rounded-lg border border-border/80 p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted">Método de pago</span>
              <span className="font-medium">{order.payment}</span>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
              <span className="font-semibold">Total</span>
              <span className="text-xl font-semibold tabular-nums">{formatMoney(order.total)}</span>
            </div>
          </section>
        </div>

        <SheetFooter>
          <Button
            type="button"
            variant="outline"
            className="w-full gap-2"
            onClick={() => {
              // TODO: integrar impresora térmica / compartir ticket
            }}
          >
            <Printer className="h-4 w-4" />
            Reimprimir / Compartir
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

export function OrderViewButton({ order, onView }: { order: Order; onView: (order: Order) => void }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="h-8 w-8"
      aria-label={`Ver orden ${order.id}`}
      onClick={(e) => {
        e.stopPropagation();
        onView(order);
      }}
    >
      <Eye className="h-4 w-4" />
    </Button>
  );
}

export function OrderCompleteButton({
  order,
  onComplete,
}: {
  order: Order;
  onComplete: (order: Order) => void;
}) {
  if (order.status !== "En cocina") return null;

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="h-8 gap-1 text-emerald-600 hover:text-emerald-600 dark:text-emerald-400"
      onClick={(e) => {
        e.stopPropagation();
        onComplete(order);
      }}
    >
      <Check className="h-3.5 w-3.5" />
      Marcar completada
    </Button>
  );
}
