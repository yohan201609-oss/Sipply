"use client";

import { ArrowRight, Check, Copy, Pencil, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PreferenceTagInput } from "@/components/crm/PreferenceTagInput";
import {
  avatarClassForTag,
  customerInitials,
  formatBirthday,
  formatRelativeLastVisit,
  tagVariant,
  type Customer,
} from "@/components/crm/types";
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
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type CustomerSheetProps = {
  customer: Customer | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  formatMoney: (amount: number) => string;
  onUpdate: (id: string, patch: Partial<Customer>) => void;
  onDelete: (id: string) => void;
  onEdit: (customer: Customer) => void;
  onNewReservation: (customer: Customer) => void;
};

function CopyField({
  label,
  value,
  href,
}: {
  label: string;
  value: string;
  href?: string;
}) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    if (!value) return;
    await navigator.clipboard.writeText(value);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  if (!value) return null;

  return (
    <div className="flex items-center justify-between gap-2 rounded-lg border border-border/80 px-3 py-2">
      <div className="min-w-0">
        <p className="text-[11px] uppercase tracking-wide text-muted">{label}</p>
        {href ? (
          <a href={href} className="truncate text-sm font-medium hover:underline">
            {value}
          </a>
        ) : (
          <p className="truncate text-sm font-medium">{value}</p>
        )}
      </div>
      <Button type="button" variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={copy} aria-label={`Copiar ${label}`}>
        {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
      </Button>
    </div>
  );
}

export function CustomerSheet({
  customer,
  open,
  onOpenChange,
  formatMoney,
  onUpdate,
  onDelete,
  onEdit,
  onNewReservation,
}: CustomerSheetProps) {
  const [notesDraft, setNotesDraft] = useState("");
  const [notesDirty, setNotesDirty] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const editButtonRef = useRef<HTMLButtonElement>(null);

  const customerId = customer?.id ?? null;
  const customerNotes = customer?.notes ?? "";

  useEffect(() => {
    if (!customerId) return;
    setNotesDraft(customerNotes);
    setNotesDirty(false);
    setConfirmDelete(false);
  }, [customerId, customerNotes]);

  if (!customer) return null;

  const recentReservations = customer.pastReservations.slice(0, 5);

  const saveNotes = () => {
    onUpdate(customer.id, { notes: notesDraft.trim() });
    setNotesDirty(false);
    // TODO: PATCH /api/crm/[id] notas
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full max-w-md flex-col p-0 sm:max-w-md"
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          editButtonRef.current?.focus();
        }}
      >
        <SheetHeader className="space-y-4">
          <SheetTitle className="sr-only">{customer.name}</SheetTitle>
          <SheetDescription className="sr-only">Detalle del cliente {customer.name}</SheetDescription>
          <div className="flex items-start gap-4">
            <div
              className={cn(
                "flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-lg font-semibold ring-2",
                avatarClassForTag(customer.tag),
              )}
              aria-hidden
            >
              {customerInitials(customer.name)}
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <p className="text-xl font-semibold leading-tight">{customer.name}</p>
              <Badge variant={tagVariant(customer.tag)}>{customer.tag}</Badge>
            </div>
          </div>
          <div className="flex gap-2">
            <Button ref={editButtonRef} type="button" variant="outline" size="sm" className="gap-1.5" onClick={() => onEdit(customer)}>
              <Pencil className="h-3.5 w-3.5" />
              Editar
            </Button>
            {!confirmDelete ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5 text-red-600 hover:text-red-600 dark:text-red-400"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Eliminar
              </Button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted">¿Confirmar?</span>
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  onClick={() => {
                    onDelete(customer.id);
                    onOpenChange(false);
                  }}
                >
                  Sí, eliminar
                </Button>
                <Button type="button" size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>
                  No
                </Button>
              </div>
            )}
          </div>
        </SheetHeader>

        <div className="flex-1 space-y-8 overflow-y-auto px-6 py-6">
          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Información de contacto</h3>
            <div className="space-y-2">
              <CopyField label="Teléfono" value={customer.phone} href={`tel:${customer.phone.replace(/\s/g, "")}`} />
              <CopyField label="Email" value={customer.email} href={`mailto:${customer.email}`} />
            </div>
            {customer.birthday ? (
              <p className="text-sm">🎂 {formatBirthday(customer.birthday)}</p>
            ) : null}
            <div className="space-y-2">
              <p className="text-[11px] uppercase tracking-wide text-muted">Notas internas</p>
              <Textarea
                value={notesDraft}
                onChange={(e) => {
                  setNotesDraft(e.target.value);
                  setNotesDirty(e.target.value !== customer.notes);
                }}
                placeholder="Añade notas sobre este cliente…"
                className="min-h-[88px]"
              />
              {notesDirty ? (
                <Button type="button" size="sm" onClick={saveNotes}>
                  Guardar notas
                </Button>
              ) : null}
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Historial</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-border/80 p-3">
                <p className="text-[11px] uppercase text-muted">Visitas totales</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums">{customer.visits}</p>
              </div>
              <div className="rounded-lg border border-border/80 p-3">
                <p className="text-[11px] uppercase text-muted">Última visita</p>
                <p className="mt-1 text-sm font-medium">{formatRelativeLastVisit(customer.lastVisitIso)}</p>
                <p className="text-xs text-muted">{customer.lastVisit}</p>
              </div>
            </div>
            {customer.estimatedSpend != null ? (
              <div className="rounded-lg border border-border/80 p-3">
                <p className="text-[11px] uppercase text-muted">Gasto total estimado</p>
                <p className="mt-1 text-lg font-semibold tabular-nums">{formatMoney(customer.estimatedSpend)}</p>
              </div>
            ) : null}
            <div>
              <p className="mb-2 text-[11px] uppercase text-muted">Últimas reservas</p>
              {/* TODO: GET /api/crm/[id]/reservas */}
              <ul className="space-y-2">
                {recentReservations.length === 0 ? (
                  <li className="text-sm text-muted">Sin reservas registradas.</li>
                ) : (
                  recentReservations.map((r) => (
                    <li key={r.date + r.detail} className="rounded-lg border border-border/80 px-3 py-2 text-sm">
                      <span className="font-medium">{r.date}</span>
                      {r.partySize != null ? (
                        <span className="text-muted"> · {r.partySize} personas</span>
                      ) : (
                        <span className="text-muted"> — {r.detail}</span>
                      )}
                    </li>
                  ))
                )}
              </ul>
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Preferencias</h3>
            <PreferenceTagInput
              tags={customer.preferenceTags}
              onChange={(tags) => {
                onUpdate(customer.id, { preferenceTags: tags });
                // TODO: PATCH /api/crm/[id]/preferencias
              }}
            />
          </section>
        </div>

        <SheetFooter>
          <Button type="button" className="w-full gap-2" onClick={() => onNewReservation(customer)}>
            Nueva reserva para este cliente
            <ArrowRight className="h-4 w-4" />
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
