"use client";

import { Loader2 } from "lucide-react";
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
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { TAG_OPTIONS, type Customer, type CustomerFormData, type CustomerTag } from "@/components/crm/types";

type CustomerFormModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "add" | "edit";
  customer?: Customer;
  saving?: boolean;
  onSave: (data: CustomerFormData) => void;
};

const emptyForm = (): CustomerFormData => ({
  name: "",
  phone: "",
  email: "",
  tag: "Nuevo",
  birthday: "",
  notes: "",
});

function isValidEmail(value: string): boolean {
  if (!value.trim()) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function CustomerFormModal({
  open,
  onOpenChange,
  mode,
  customer,
  saving,
  onSave,
}: CustomerFormModalProps) {
  const [form, setForm] = useState<CustomerFormData>(emptyForm);
  const [errors, setErrors] = useState<Partial<Record<keyof CustomerFormData, string>>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (mode === "edit" && customer) {
      setForm({
        name: customer.name,
        phone: customer.phone,
        email: customer.email,
        tag: customer.tag,
        birthday: customer.birthday ?? "",
        notes: customer.notes,
      });
    } else {
      setForm(emptyForm());
    }
  }, [open, mode, customer]);

  const tagOptions = useMemo(() => TAG_OPTIONS.map((o) => ({ value: o.value, label: o.label })), []);

  const validate = (): boolean => {
    const next: Partial<Record<keyof CustomerFormData, string>> = {};
    const name = form.name.trim();
    const phone = form.phone.trim();
    if (!name && !phone) {
      next.name = "Indica al menos nombre o teléfono.";
      next.phone = "Indica al menos nombre o teléfono.";
    }
    if (form.email.trim() && !isValidEmail(form.email)) {
      next.email = "Introduce un email válido.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    // TODO: POST/PATCH /api/crm cuando el backend esté listo
    onSave({
      ...form,
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      notes: form.notes.trim(),
      birthday: form.birthday?.trim() || undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{mode === "add" ? "Añadir cliente" : "Editar cliente"}</DialogTitle>
          <DialogDescription>
            Los datos del cliente quedan guardados para reservas futuras.
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <Label htmlFor="crm-name">Nombre completo</Label>
            <Input
              id="crm-name"
              placeholder="Nombre completo"
              value={form.name}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, name: e.target.value }));
                setErrors((prev) => {
                  const next = { ...prev };
                  delete next.name;
                  if (form.phone.trim() || e.target.value.trim()) delete next.phone;
                  return next;
                });
              }}
              aria-invalid={!!errors.name}
            />
            {errors.name ? <p className="text-xs text-red-600 dark:text-red-400">{errors.name}</p> : null}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="crm-phone">Teléfono</Label>
              <Input
                id="crm-phone"
                placeholder="+1 809…"
                value={form.phone}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, phone: e.target.value }));
                  setErrors((prev) => {
                    const next = { ...prev };
                    delete next.phone;
                    if (form.name.trim() || e.target.value.trim()) delete next.name;
                    return next;
                  });
                }}
                aria-invalid={!!errors.phone}
              />
              {errors.phone ? <p className="text-xs text-red-600 dark:text-red-400">{errors.phone}</p> : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="crm-email">Email</Label>
              <Input
                id="crm-email"
                type="email"
                placeholder="email@…"
                value={form.email}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, email: e.target.value }));
                  setErrors((prev) => {
                    const next = { ...prev };
                    delete next.email;
                    return next;
                  });
                }}
                aria-invalid={!!errors.email}
              />
              {errors.email ? <p className="text-xs text-red-600 dark:text-red-400">{errors.email}</p> : null}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="crm-tag">Etiqueta</Label>
            <Select
              id="crm-tag"
              value={form.tag}
              onValueChange={(value) => setForm((prev) => ({ ...prev, tag: value as CustomerTag }))}
              options={tagOptions}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="crm-birthday">Fecha de cumpleaños</Label>
            <p className="text-xs text-muted">Para enviar felicitaciones por WhatsApp</p>
            <Input
              id="crm-birthday"
              type="date"
              value={form.birthday ?? ""}
              onChange={(e) => setForm((prev) => ({ ...prev, birthday: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="crm-notes">Notas iniciales</Label>
            <Textarea
              id="crm-notes"
              placeholder="Ej. Alérgico al maní, prefiere mesa exterior…"
              value={form.notes}
              onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Guardar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
