"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatDateLabel, sameLocalDay, startOfDay } from "@/lib/reservations-utils";

type DatePickerFieldProps = {
  value: Date;
  onChange: (date: Date) => void;
  label?: string;
};

const WEEKDAY_LABELS = ["Lu", "Ma", "Mi", "Ju", "Vi", "Sa", "Do"];

export function DatePickerField({ value, onChange, label = "Fecha" }: DatePickerFieldProps) {
  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState(() => new Date(value.getFullYear(), value.getMonth(), 1));

  const today = startOfDay(new Date());

  const calendarDays = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const first = new Date(year, month, 1);
    const startPad = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ date: Date; inMonth: boolean } | null> = [];

    for (let i = 0; i < startPad; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ date: new Date(year, month, d), inMonth: true });
    }
    return cells;
  }, [viewMonth]);

  const monthLabel = new Intl.DateTimeFormat("es", { month: "long", year: "numeric" }).format(viewMonth);

  const pickDate = (date: Date) => {
    onChange(startOfDay(date));
    setOpen(false);
  };

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{label}</p>
      <DropdownMenu.Root open={open} onOpenChange={setOpen}>
        <DropdownMenu.Trigger asChild>
          <Button
            type="button"
            variant="outline"
            className="w-full justify-start gap-2 font-normal"
          >
            <CalendarIcon className="h-4 w-4 shrink-0 text-muted" />
            <span>{formatDateLabel(value)}</span>
          </Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            className="z-50 w-[280px] rounded-xl border border-border bg-card p-3 shadow-lg backdrop-blur-xl"
            sideOffset={6}
            align="start"
          >
            <div className="mb-3 flex items-center justify-between">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                aria-label="Mes anterior"
                onClick={() => setViewMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="text-sm font-medium capitalize">{monthLabel}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                aria-label="Mes siguiente"
                onClick={() => setViewMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-muted">
              {WEEKDAY_LABELS.map((d) => (
                <span key={d} className="py-1">
                  {d}
                </span>
              ))}
            </div>
            <div className="mt-1 grid grid-cols-7 gap-1">
              {calendarDays.map((cell, i) => {
                if (!cell) return <span key={`empty-${i}`} />;
                const selected = sameLocalDay(cell.date, value);
                const isToday = sameLocalDay(cell.date, today);
                return (
                  <button
                    key={cell.date.toISOString()}
                    type="button"
                    onClick={() => pickDate(cell.date)}
                    className={cn(
                      "flex h-8 w-full items-center justify-center rounded-lg text-sm transition",
                      selected && "bg-accent text-accent-foreground font-medium",
                      !selected && isToday && "ring-1 ring-accent/40",
                      !selected && "hover:bg-foreground/5",
                    )}
                  >
                    {cell.date.getDate()}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex gap-2 border-t border-border pt-3">
              <Button type="button" variant="secondary" size="sm" className="flex-1" onClick={() => pickDate(today)}>
                Hoy
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="flex-1"
                onClick={() => {
                  const tomorrow = new Date(today);
                  tomorrow.setDate(tomorrow.getDate() + 1);
                  pickDate(tomorrow);
                }}
              >
                Mañana
              </Button>
            </div>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </div>
  );
}
