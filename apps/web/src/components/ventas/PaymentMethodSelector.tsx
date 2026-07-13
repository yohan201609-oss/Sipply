"use client";

import { cn } from "@/lib/utils";
import type { PaymentMethod } from "@/components/ventas/types";

const METHODS: { value: PaymentMethod; label: string; emoji: string }[] = [
  { value: "Efectivo", label: "Efectivo", emoji: "💵" },
  { value: "Tarjeta", label: "Tarjeta", emoji: "💳" },
  { value: "QR", label: "QR / Transfer", emoji: "📱" },
];

type PaymentMethodSelectorProps = {
  value: PaymentMethod;
  onChange: (method: PaymentMethod) => void;
};

export function PaymentMethodSelector({ value, onChange }: PaymentMethodSelectorProps) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">Método de pago</p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {METHODS.map((method) => {
          const selected = value === method.value;
          return (
            <button
              key={method.value}
              type="button"
              onClick={() => onChange(method.value)}
              className={cn(
                "flex flex-col items-center gap-1 rounded-xl border px-3 py-3 text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                selected
                  ? "border-accent bg-accent/10 text-foreground ring-1 ring-accent/40"
                  : "border-border bg-background text-muted hover:border-accent/30 hover:text-foreground",
              )}
            >
              <span className="text-xl" aria-hidden>
                {method.emoji}
              </span>
              <span className="font-medium">{method.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
