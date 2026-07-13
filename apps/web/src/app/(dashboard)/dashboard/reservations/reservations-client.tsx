"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  buildReservationSuccessMessage,
  NewReservationForm,
  type NewReservationPayload,
} from "@/components/reservas/NewReservationForm";
import { ReservationToast } from "@/components/reservas/ReservationChip";
import { WeekCalendar } from "@/components/reservas/WeekCalendar";
import type { Branch, DiningTable, ReservationRow } from "@/components/reservas/types";
import { STATUS_LABEL } from "@/components/reservas/types";
import { PREFILL_GUEST_KEY, PREFILL_PHONE_KEY } from "@/components/crm/types";
import { apiFetch, apiJson } from "@/lib/api-client";
import { fromDatetimeLocalToIso, weekRangeFromOffset } from "@/lib/reservations-utils";

const BRANCH_STORAGE_KEY = "sipply_selected_branch_id";

export function ReservationsClient() {
  const formRef = useRef<HTMLFormElement>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchId, setBranchId] = useState<string>("");
  const [tables, setTables] = useState<DiningTable[]>([]);
  const [rows, setRows] = useState<ReservationRow[]>([]);
  const [weekOffset, setWeekOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [prefillDate, setPrefillDate] = useState<Date | null>(null);
  const [prefillGuest, setPrefillGuest] = useState<string | null>(null);
  const [prefillPhone, setPrefillPhone] = useState<string | null>(null);

  const [newBranchName, setNewBranchName] = useState("");

  const { fromIso, toIso, monday } = useMemo(() => weekRangeFromOffset(weekOffset), [weekOffset]);

  const branchOptions = useMemo(
    () => branches.map((b) => ({ value: b.id, label: b.name })),
    [branches],
  );

  const loadBranches = useCallback(async () => {
    const list = await apiJson<Branch[]>("/branches");
    setBranches(list);
    if (list.length === 0) {
      setBranchId("");
      return;
    }
    const stored =
      typeof window !== "undefined" ? window.localStorage.getItem(BRANCH_STORAGE_KEY) : null;
    const pick =
      (stored && list.some((b) => b.id === stored) ? stored : null) ?? list[0]?.id ?? "";
    setBranchId(pick);
    if (pick) {
      window.localStorage.setItem(BRANCH_STORAGE_KEY, pick);
    }
  }, []);

  const loadTables = useCallback(async () => {
    if (!branchId) {
      setTables([]);
      return;
    }
    const list = await apiJson<DiningTable[]>(`/branches/${branchId}/tables`);
    setTables(list);
  }, [branchId]);

  const loadReservations = useCallback(async () => {
    if (!branchId) {
      setRows([]);
      return;
    }
    const params = new URLSearchParams({
      branchId,
      from: fromIso,
      to: toIso,
    });
    const list = await apiJson<ReservationRow[]>(`/reservations?${params.toString()}`);
    setRows(list);
  }, [branchId, fromIso, toIso]);

  const refresh = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      await loadBranches();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudieron cargar las sucursales.");
    } finally {
      setLoading(false);
    }
  }, [loadBranches]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!branchId) return;
    let cancelled = false;
    (async () => {
      try {
        await loadTables();
      } catch {
        if (!cancelled) setTables([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [branchId, loadTables]);

  useEffect(() => {
    if (!branchId) return;
    let cancelled = false;
    (async () => {
      try {
        await loadReservations();
        if (!cancelled) setError(null);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "No se pudieron cargar las reservas.");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [branchId, loadReservations]);

  useEffect(() => {
    if (!successMessage) return;
    const t = window.setTimeout(() => setSuccessMessage(null), 5000);
    return () => window.clearTimeout(t);
  }, [successMessage]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const guest = sessionStorage.getItem(PREFILL_GUEST_KEY);
    const phone = sessionStorage.getItem(PREFILL_PHONE_KEY);
    if (guest) {
      setPrefillGuest(guest);
      sessionStorage.removeItem(PREFILL_GUEST_KEY);
    }
    if (phone) {
      setPrefillPhone(phone);
      sessionStorage.removeItem(PREFILL_PHONE_KEY);
    }
  }, []);

  const onCreateBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await apiJson<Branch>("/branches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newBranchName.trim() || "Principal" }),
      });
      setNewBranchName("");
      await loadBranches();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo crear la sucursal.");
    } finally {
      setSaving(false);
    }
  };

  const onCreateReservation = async (payload: NewReservationPayload): Promise<boolean> => {
    if (!branchId) return false;
    setSaving(true);
    setError(null);
    try {
      await apiJson<ReservationRow>("/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          branchId,
          guestName: payload.guestName,
          guestPhone: payload.guestPhone || undefined,
          partySize: payload.partySize,
          startsAt: fromDatetimeLocalToIso(payload.startsLocal),
          endsAt: fromDatetimeLocalToIso(payload.endsLocal),
          notes: payload.notes || undefined,
          diningTableId: payload.diningTableId || undefined,
        }),
      });

      setSuccessMessage(
        buildReservationSuccessMessage(
          payload.guestName,
          new Date(payload.startsLocal),
          payload.startsLocal.split("T")[1]?.slice(0, 5) ?? "",
        ),
      );
      await loadReservations();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo crear la reserva.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const onChangeStatus = async (id: string, status: string) => {
    setSaving(true);
    setError(null);
    try {
      const res = await apiFetch(`/reservations/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data: unknown = await res.json().catch(() => ({}));
      if (!res.ok) {
        const d = data as { message?: string | string[] };
        const msg = Array.isArray(d.message) ? d.message.join(" · ") : d.message;
        throw new Error(msg ?? `Error ${res.status}`);
      }
      await loadReservations();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo actualizar el estado.");
    } finally {
      setSaving(false);
    }
  };

  const onCancelReservation = (id: string) => {
    void onChangeStatus(id, "CANCELLED");
  };

  const onBranchChange = (id: string) => {
    setBranchId(id);
    window.localStorage.setItem(BRANCH_STORAGE_KEY, id);
  };

  const onAddForDay = (day: Date) => {
    setPrefillDate(day);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const fmt = useMemo(
    () =>
      new Intl.DateTimeFormat("es", {
        weekday: "short",
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      }),
    [],
  );

  const statusOptions = useMemo(
    () => Object.entries(STATUS_LABEL).map(([value, label]) => ({ value, label })),
    [],
  );

  return (
    <div className="w-full space-y-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Reservas</h1>
        <p className="text-sm text-muted">
          Vista semanal, mesas por sucursal y alta rápida. WhatsApp y recordatorios pueden ir en automatizaciones.
        </p>
      </div>

      {error ? (
        <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-200">
          {error}
        </p>
      ) : null}

      <ReservationToast message={successMessage} onDismiss={() => setSuccessMessage(null)} />

      {loading ? (
        <p className="text-sm text-muted">Cargando…</p>
      ) : branches.length === 0 ? (
        <Card className="border-border/80 bg-card/60">
          <CardHeader>
            <CardTitle>Primera sucursal</CardTitle>
            <CardDescription>
              Tu workspace aún no tiene sucursales. Crea una para empezar a registrar reservas.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={onCreateBranch} className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1 space-y-2">
                <Label htmlFor="branchName">Nombre</Label>
                <Input
                  id="branchName"
                  placeholder="Ej. Centro, Playa…"
                  value={newBranchName}
                  onChange={(e) => setNewBranchName(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={saving}>
                {saving ? "Guardando…" : "Crear sucursal"}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="max-w-md space-y-1">
            <Label htmlFor="branch">Sucursal</Label>
            <Select id="branch" value={branchId} onValueChange={onBranchChange} options={branchOptions} />
          </div>

          <WeekCalendar
            monday={monday}
            weekOffset={weekOffset}
            onWeekChange={setWeekOffset}
            reservations={rows}
            onAddForDay={onAddForDay}
            onCancelReservation={onCancelReservation}
            cancelling={saving}
          />

          <div className="grid gap-6 lg:grid-cols-5">
            <div className="order-1 lg:order-none lg:col-span-2">
              <NewReservationForm
                formRef={formRef}
                tables={tables}
                saving={saving}
                prefillDate={prefillDate}
                onPrefillConsumed={() => setPrefillDate(null)}
                prefillGuest={prefillGuest}
                prefillPhone={prefillPhone}
                onGuestPrefillConsumed={() => {
                  setPrefillGuest(null);
                  setPrefillPhone(null);
                }}
                onSubmit={onCreateReservation}
              />
            </div>

            <Card className="order-2 border-border/80 bg-card/60 lg:col-span-3">
              <CardHeader>
                <CardTitle className="text-lg">Detalle de la semana</CardTitle>
                <CardDescription>
                  {rows.length === 0
                    ? "No hay reservas en esta semana y sucursal. Usa el calendario o el formulario para agregar la primera."
                    : `${rows.length} reserva(s). Toca un chip en el calendario o cambia el estado aquí.`}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {rows.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-border/80 bg-background/30 px-4 py-8 text-center">
                    <p className="text-sm text-muted">Sin reservas esta semana</p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="mt-3"
                      onClick={() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
                    >
                      Crear la primera reserva
                    </Button>
                  </div>
                ) : (
                  rows.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-lg border border-border/80 bg-background/40 px-3 py-3 text-sm"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="font-medium text-foreground">{r.guestName}</p>
                          <p className="text-xs text-muted">
                            {fmt.format(new Date(r.startsAt))} — {fmt.format(new Date(r.endsAt))} · {r.partySize}{" "}
                            pers.
                            {r.guestPhone ? ` · ${r.guestPhone}` : ""}
                            {r.diningTable ? ` · ${r.diningTable.name}` : ""}
                          </p>
                          {r.notes ? <p className="mt-1 text-xs text-muted">{r.notes}</p> : null}
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          <Badge variant="outline" className="text-xs">
                            {STATUS_LABEL[r.status] ?? r.status}
                          </Badge>
                          <Select
                            value={r.status}
                            onValueChange={(status) => void onChangeStatus(r.id, status)}
                            options={statusOptions}
                            disabled={saving}
                            className="h-8 min-w-[8rem] text-xs"
                          />
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
