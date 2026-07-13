"use client";

import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ReservationChip } from "@/components/reservas/ReservationChip";
import type { ReservationRow } from "@/components/reservas/types";
import { addDays, sameLocalDay } from "@/lib/reservations-utils";
import { cn } from "@/lib/utils";
import { useMemo } from "react";

type WeekCalendarProps = {
  monday: Date;
  weekOffset: number;
  onWeekChange: (offset: number) => void;
  reservations: ReservationRow[];
  onAddForDay: (day: Date) => void;
  onCancelReservation: (id: string) => void;
  cancelling?: boolean;
};

export function WeekCalendar({
  monday,
  weekOffset,
  onWeekChange,
  reservations,
  onAddForDay,
  onCancelReservation,
  cancelling,
}: WeekCalendarProps) {
  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(monday, i)), [monday]);

  const dayTitleFmt = useMemo(
    () => new Intl.DateTimeFormat("es", { weekday: "short", day: "numeric", month: "short" }),
    [],
  );

  const weekTitleFmt = useMemo(
    () => new Intl.DateTimeFormat("es", { day: "numeric", month: "long", year: "numeric" }),
    [],
  );

  const reservationsForDay = (day: Date) =>
    reservations
      .filter((r) => sameLocalDay(new Date(r.startsAt), day))
      .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());

  const isToday = (day: Date) => sameLocalDay(day, new Date());

  return (
    <Card className="border-border/80 bg-card/60">
      <CardHeader className="flex flex-col gap-2 space-y-0 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-lg">Vista semanal</CardTitle>
          <CardDescription>
            Semana del {weekTitleFmt.format(monday)} al {weekTitleFmt.format(addDays(monday, 6))}.
          </CardDescription>
        </div>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-9 w-9 shrink-0"
            aria-label="Semana anterior"
            onClick={() => onWeekChange(weekOffset - 1)}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button type="button" variant="outline" size="sm" className="shrink-0" onClick={() => onWeekChange(0)}>
            Esta semana
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-9 w-9 shrink-0"
            aria-label="Semana siguiente"
            onClick={() => onWeekChange(weekOffset + 1)}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="overflow-x-auto pb-2 scroll-smooth">
        <div className="flex min-w-[640px] gap-2">
          {weekDays.map((day) => {
            const dayRows = reservationsForDay(day);
            return (
              <div
                key={day.toISOString()}
                className={cn(
                  "group flex min-h-[220px] min-w-[6.5rem] flex-1 flex-col rounded-lg border p-2 text-xs",
                  isToday(day)
                    ? "border-accent/40 bg-accent/5 ring-1 ring-accent/15"
                    : "border-border/80 bg-background/30",
                )}
              >
                <p className="mb-2 border-b border-border/60 pb-1 font-medium capitalize text-foreground">
                  {dayTitleFmt.format(day)}
                </p>
                <div className="flex flex-1 flex-col gap-1.5 overflow-y-auto">
                  {dayRows.length === 0 ? (
                    <div className="relative flex flex-1 flex-col items-center justify-center">
                      <span className="text-[11px] text-muted/70 transition-opacity group-hover:opacity-0">
                        Sin reservas
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute inset-x-0 mx-auto h-7 w-max gap-1 px-2 text-[10px] opacity-0 transition-opacity group-hover:opacity-100"
                        onClick={() => onAddForDay(day)}
                      >
                        <Plus className="h-3 w-3" />
                        Agregar
                      </Button>
                    </div>
                  ) : (
                    dayRows.map((r) => (
                      <ReservationChip
                        key={r.id}
                        reservation={r}
                        onCancel={onCancelReservation}
                        cancelling={cancelling}
                      />
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
