"use client";

import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { stepForUnit } from "@/components/inventario/types";

type StockCounterProps = {
  value: number;
  onChange: (value: number) => void;
  unit: string;
  min?: number;
  max?: number;
  label?: string;
};

function displayValue(value: number, step: number): string {
  if (step < 1) return value.toFixed(1).replace(/\.0$/, "");
  return String(Math.round(value));
}

export function StockCounter({
  value,
  onChange,
  unit,
  min = 0,
  max = 9999,
  label,
}: StockCounterProps) {
  const step = stepForUnit(unit);

  const decrement = () => {
    const next = Math.max(min, Math.round((value - step) * 10) / 10);
    onChange(next);
  };

  const increment = () => {
    const next = Math.min(max, Math.round((value + step) * 10) / 10);
    onChange(next);
  };

  return (
    <div className="space-y-2">
      {label ? <p className="text-sm font-medium">{label}</p> : null}
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="h-10 w-10 shrink-0"
          disabled={value <= min}
          aria-label={`Reducir ${label ?? "cantidad"}`}
          onClick={decrement}
        >
          <Minus className="h-4 w-4" />
        </Button>
        <span
          className={cn(
            "flex h-10 min-w-[4rem] flex-1 items-center justify-center gap-1 rounded-lg border border-border bg-background text-lg font-semibold tabular-nums",
          )}
          aria-live="polite"
        >
          {displayValue(value, step)}
          <span className="text-xs font-normal text-muted">{unit}</span>
        </span>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="h-10 w-10 shrink-0"
          disabled={value >= max}
          aria-label={`Aumentar ${label ?? "cantidad"}`}
          onClick={increment}
        >
          <Plus className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
