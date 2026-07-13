"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { CheckCircle2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { ReservationRow } from "@/components/reservas/types";
import { STATUS_LABEL } from "@/components/reservas/types";
import { cn } from "@/lib/utils";

type ReservationChipProps = {
  reservation: ReservationRow;
  onCancel: (id: string) => void;
  cancelling?: boolean;
};

export function ReservationChip({ reservation, onCancel, cancelling }: ReservationChipProps) {
  const timeFmt = new Intl.DateTimeFormat("es", { hour: "2-digit", minute: "2-digit" });
  const start = timeFmt.format(new Date(reservation.startsAt));
  const end = timeFmt.format(new Date(reservation.endsAt));
  const shortName =
    reservation.guestName.length > 12
      ? `${reservation.guestName.slice(0, 10).trim()}…`
      : reservation.guestName;

  const chipLabel = reservation.diningTable
    ? `${reservation.diningTable.name} · ${start}`
    : `${shortName} · ${start}`;

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          className={cn(
            "w-full rounded-md border border-accent/25 bg-accent/10 px-1.5 py-1 text-left text-[10px] font-medium leading-tight text-foreground transition hover:bg-accent/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            reservation.status === "CANCELLED" && "opacity-50 line-through",
          )}
        >
          {chipLabel}
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          className="z-50 w-64 rounded-xl border border-border bg-card p-4 shadow-lg backdrop-blur-xl"
          sideOffset={4}
          align="start"
        >
          <div className="space-y-3">
            <div>
              <p className="font-semibold text-foreground">{reservation.guestName}</p>
              <Badge variant="outline" className="mt-1 text-[10px]">
                {STATUS_LABEL[reservation.status] ?? reservation.status}
              </Badge>
            </div>
            <dl className="space-y-1.5 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Horario</dt>
                <dd className="font-medium tabular-nums">
                  {start} – {end}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Personas</dt>
                <dd className="font-medium">{reservation.partySize}</dd>
              </div>
              {reservation.diningTable ? (
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">Mesa</dt>
                  <dd className="font-medium">{reservation.diningTable.name}</dd>
                </div>
              ) : null}
              {reservation.guestPhone ? (
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">Teléfono</dt>
                  <dd className="font-medium">{reservation.guestPhone}</dd>
                </div>
              ) : null}
            </dl>
            {reservation.notes ? (
              <p className="rounded-lg bg-foreground/5 px-2 py-1.5 text-xs text-muted">{reservation.notes}</p>
            ) : null}
            {reservation.status !== "CANCELLED" ? (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="w-full"
                disabled={cancelling}
                onClick={() => onCancel(reservation.id)}
              >
                <X className="h-3.5 w-3.5" />
                Cancelar reserva
              </Button>
            ) : null}
          </div>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

type ReservationToastProps = {
  message: string | null;
  onDismiss: () => void;
};

export function ReservationToast({ message, onDismiss }: ReservationToastProps) {
  if (!message) return null;

  return (
    <div
      role="status"
      className="fixed bottom-6 left-1/2 z-50 flex max-w-md -translate-x-1/2 items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-800 shadow-lg backdrop-blur dark:text-emerald-200"
    >
      <CheckCircle2 className="h-4 w-4 shrink-0" />
      <span className="flex-1">{message}</span>
      <button
        type="button"
        onClick={onDismiss}
        className="rounded-md p-1 text-emerald-700/70 hover:bg-emerald-500/10 dark:text-emerald-300"
        aria-label="Cerrar aviso"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
