"use client";

import { CalendarPlus, ChevronDown, Loader2 } from "lucide-react";
import { useEffect, useMemo, useState, type RefObject } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { DatePickerField } from "@/components/reservas/DatePickerField";
import { GuestCounter } from "@/components/reservas/GuestCounter";
import { TimeSlotPicker } from "@/components/reservas/TimeSlotPicker";
import type { DiningTable } from "@/components/reservas/types";
import { DURATION_OPTIONS } from "@/components/reservas/types";
import {
  addMinutesToDate,
  buildTimeSlots,
  combineDateAndTime,
  formatDateLabel,
  sameLocalDay,
  startOfDay,
  toDatetimeLocalValue,
} from "@/lib/reservations-utils";
import { cn } from "@/lib/utils";

export type NewReservationPayload = {
  guestName: string;
  guestPhone: string;
  partySize: number;
  startsLocal: string;
  endsLocal: string;
  notes: string;
  diningTableId: string;
};

type NewReservationFormProps = {
  formRef?: RefObject<HTMLFormElement | null>;
  tables: DiningTable[];
  saving: boolean;
  prefillDate: Date | null;
  onPrefillConsumed: () => void;
  prefillGuest?: string | null;
  prefillPhone?: string | null;
  onGuestPrefillConsumed?: () => void;
  onSubmit: (payload: NewReservationPayload) => Promise<boolean>;
};

function defaultTimeForDate(date: Date): string {
  const slots = buildTimeSlots(12, 22, 30);
  if (!sameLocalDay(date, new Date())) return slots[0] ?? "12:00";
  const nowMinutes = new Date().getHours() * 60 + new Date().getMinutes();
  const next = slots.find((slot) => {
    const [h, m] = slot.split(":").map(Number);
    return h * 60 + m > nowMinutes;
  });
  return next ?? slots[slots.length - 1] ?? "12:00";
}

function initialFormState() {
  const date = startOfDay(new Date());
  const time = defaultTimeForDate(date);
  return {
    date,
    time,
    durationMinutes: 120,
    guestName: "",
    guestPhone: "",
    partySize: 2,
    diningTableId: "",
    notes: "",
    detailsOpen: false,
  };
}

export function NewReservationForm({
  formRef,
  tables,
  saving,
  prefillDate,
  onPrefillConsumed,
  prefillGuest,
  prefillPhone,
  onGuestPrefillConsumed,
  onSubmit,
}: NewReservationFormProps) {
  const [form, setForm] = useState(initialFormState);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!prefillDate) return;
    setForm((prev) => ({
      ...prev,
      date: startOfDay(prefillDate),
      time: defaultTimeForDate(prefillDate),
    }));
    onPrefillConsumed();
  }, [prefillDate, onPrefillConsumed]);

  useEffect(() => {
    if (!prefillGuest) return;
    setForm((prev) => ({
      ...prev,
      guestName: prefillGuest,
      guestPhone: prefillPhone?.trim() ? prefillPhone : prev.guestPhone,
    }));
    onGuestPrefillConsumed?.();
  }, [prefillGuest, prefillPhone, onGuestPrefillConsumed]);

  const tableOptions = useMemo(
    () => [
      { value: "", label: "Sin preferencia (asignar después)" },
      ...tables.map((t) => ({
        value: t.id,
        label: `${t.name}${t.zone ? ` · ${t.zone}` : ""} (${t.capacity} pers.)`,
      })),
    ],
    [tables],
  );

  const durationOptions = DURATION_OPTIONS.map((d) => ({ value: d.value, label: d.label }));

  const validate = (): boolean => {
    const errors: Record<string, string> = {};
    if (!form.guestName.trim()) {
      errors.guestName = "Escribe el nombre del comensal o grupo.";
    }
    if (!form.time) {
      errors.time = "Elige una hora de llegada.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const start = combineDateAndTime(form.date, form.time);
    const end = addMinutesToDate(start, form.durationMinutes);

    const ok = await onSubmit({
      guestName: form.guestName.trim(),
      guestPhone: form.guestPhone.trim(),
      partySize: form.partySize,
      startsLocal: toDatetimeLocalValue(start),
      endsLocal: toDatetimeLocalValue(end),
      notes: form.notes.trim(),
      diningTableId: form.diningTableId,
    });

    if (ok) {
      setForm(initialFormState());
      setFieldErrors({});
    }
  };

  return (
    <Card className="border-border/80 bg-card/60">
      <CardHeader>
        <CardTitle className="text-lg">Nueva reserva</CardTitle>
        <CardDescription>Primero el horario, luego quién viene. Simple y rápido.</CardDescription>
      </CardHeader>
      <CardContent>
        <form ref={formRef} onSubmit={handleSubmit} className="space-y-6">
          <section className="space-y-4 rounded-xl border border-border/60 bg-background/40 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-accent">¿Cuándo?</p>
            <DatePickerField
              value={form.date}
              onChange={(date) =>
                setForm((prev) => ({
                  ...prev,
                  date,
                  time: defaultTimeForDate(date),
                }))
              }
            />
            <TimeSlotPicker
              value={form.time}
              onChange={(time) => {
                setForm((prev) => ({ ...prev, time }));
                setFieldErrors((e) => {
                  const next = { ...e };
                  delete next.time;
                  return next;
                });
              }}
            />
            {fieldErrors.time ? (
              <p className="text-xs text-red-600 dark:text-red-400">{fieldErrors.time}</p>
            ) : null}
            <div className="space-y-2">
              <p className="text-sm font-medium">¿Cuánto tiempo?</p>
              <Select
                value={String(form.durationMinutes)}
                onValueChange={(v) => setForm((prev) => ({ ...prev, durationMinutes: Number(v) }))}
                options={durationOptions}
              />
              <p className="text-[11px] text-muted">
                Termina a las{" "}
                {new Intl.DateTimeFormat("es", { hour: "2-digit", minute: "2-digit" }).format(
                  addMinutesToDate(combineDateAndTime(form.date, form.time), form.durationMinutes),
                )}
              </p>
            </div>
          </section>

          <section className="space-y-4 rounded-xl border border-border/60 bg-background/40 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-accent">¿Para quién?</p>
            <div className="space-y-2">
              <Label htmlFor="guestName">Nombre</Label>
              <Input
                id="guestName"
                value={form.guestName}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, guestName: e.target.value }));
                  setFieldErrors((err) => {
                    const next = { ...err };
                    delete next.guestName;
                    return next;
                  });
                }}
                placeholder="Nombre del comensal o grupo"
                aria-invalid={!!fieldErrors.guestName}
              />
              {fieldErrors.guestName ? (
                <p className="text-xs text-red-600 dark:text-red-400">{fieldErrors.guestName}</p>
              ) : null}
            </div>
            <GuestCounter
              value={form.partySize}
              onChange={(partySize) => setForm((prev) => ({ ...prev, partySize }))}
            />
            <div className="space-y-2">
              <Label htmlFor="guestPhone">Teléfono (opcional)</Label>
              <Input
                id="guestPhone"
                type="tel"
                inputMode="tel"
                value={form.guestPhone}
                onChange={(e) => setForm((prev) => ({ ...prev, guestPhone: e.target.value }))}
                placeholder="+1 809 555 0100"
              />
            </div>
          </section>

          <section className="rounded-xl border border-border/60 bg-background/40">
            <button
              type="button"
              className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-medium"
              onClick={() => setForm((prev) => ({ ...prev, detailsOpen: !prev.detailsOpen }))}
              aria-expanded={form.detailsOpen}
            >
              Detalles (opcional)
              <ChevronDown
                className={cn("h-4 w-4 text-muted transition", form.detailsOpen && "rotate-180")}
              />
            </button>
            {form.detailsOpen ? (
              <div className="space-y-4 border-t border-border/60 px-4 pb-4 pt-3">
                <div className="space-y-2">
                  <Label htmlFor="table">Mesa preferida</Label>
                  <Select
                    id="table"
                    value={form.diningTableId}
                    onValueChange={(diningTableId) => setForm((prev) => ({ ...prev, diningTableId }))}
                    options={tableOptions}
                  />
                  {tables.length === 0 ? (
                    <p className="text-[11px] text-muted">
                      No hay mesas en esta sucursal. Puedes asignarlas después en Ajustes.
                    </p>
                  ) : null}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="notes">Notas</Label>
                  <Textarea
                    id="notes"
                    value={form.notes}
                    onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
                    placeholder="Ej: cumpleaños, alergia a mariscos, silla para bebé..."
                    rows={3}
                  />
                </div>
              </div>
            ) : null}
          </section>

          <Button type="submit" className="w-full" disabled={saving || !form.time}>
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creando…
              </>
            ) : (
              <>
                <CalendarPlus className="h-4 w-4" />
                Crear reserva
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

/** Mensaje de éxito para toast tras crear reserva. */
export function buildReservationSuccessMessage(guestName: string, date: Date, time: string): string {
  return `Reserva creada para ${guestName} el ${formatDateLabel(date)} a las ${time}`;
}
