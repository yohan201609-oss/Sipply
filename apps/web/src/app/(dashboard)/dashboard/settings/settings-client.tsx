"use client";

import { motion } from "framer-motion";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { apiJson } from "@/lib/api-client";
import { clearSession } from "@/lib/auth-api";
import { notifyWorkspaceUpdated } from "@/lib/workspace-context";
import { CURRENCY_OPTIONS, TIMEZONE_GROUPS } from "@/lib/workspace-options";

type Workspace = {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  settings: {
    currency: string;
    timezone: string;
    notifications: {
      stockAlerts: boolean;
      reservationReminders: boolean;
      dailySummary: boolean;
    };
  };
};

type Branch = {
  id: string;
  name: string;
  address: string | null;
  timezone: string;
  phone: string | null;
  settings?: { taxRate?: number };
};

type Member = {
  id: string;
  role: string;
  user: { id: string; email: string; name: string | null };
};

const ROLE_LABEL: Record<string, string> = {
  OWNER: "Propietario",
  ADMIN: "Admin",
  MANAGER: "Manager",
  STAFF: "Staff",
  VIEWER: "Solo lectura",
};

const emptyBranchForm = () => ({
  name: "",
  address: "",
  phone: "",
  timezone: "Europe/Madrid",
  taxRate: "10",
});

export function SettingsClient() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [wsName, setWsName] = useState("");
  const [wsSlug, setWsSlug] = useState("");
  const [wsLogo, setWsLogo] = useState("");
  const [wsTimezone, setWsTimezone] = useState("Europe/Madrid");
  const [wsCurrency, setWsCurrency] = useState("EUR");

  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchDialogOpen, setBranchDialogOpen] = useState(false);
  const [editingBranchId, setEditingBranchId] = useState<string | null>(null);
  const [branchForm, setBranchForm] = useState(emptyBranchForm);

  const [members, setMembers] = useState<Member[]>([]);
  const [inviteEmail, setInviteEmail] = useState("");

  const [notifyStock, setNotifyStock] = useState(true);
  const [notifyReservations, setNotifyReservations] = useState(true);
  const [notifyDaily, setNotifyDaily] = useState(false);
  const [notificationsDirty, setNotificationsDirty] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState("");

  const flash = (msg: string) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(null), 3000);
  };

  const loadAll = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const [ws, branchList, memberList] = await Promise.all([
        apiJson<Workspace>("/workspace"),
        apiJson<Branch[]>("/branches"),
        apiJson<Member[]>("/workspace/members"),
      ]);
      setWorkspace(ws);
      setWsName(ws.name);
      setWsSlug(ws.slug);
      setWsLogo(ws.logoUrl ?? "");
      setWsTimezone(ws.settings.timezone);
      setWsCurrency(ws.settings.currency);
      setNotifyStock(ws.settings.notifications.stockAlerts);
      setNotifyReservations(ws.settings.notifications.reservationReminders);
      setNotifyDaily(ws.settings.notifications.dailySummary);
      setNotificationsDirty(false);
      setBranches(branchList);
      setMembers(memberList);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudieron cargar los ajustes.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const saveWorkspace = async () => {
    setSaving(true);
    setError(null);
    try {
      const updated = await apiJson<Workspace>("/workspace", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: wsName.trim(),
          slug: wsSlug.trim().toLowerCase(),
          logoUrl: wsLogo.trim() || null,
          settings: {
            currency: wsCurrency,
            timezone: wsTimezone,
          },
        }),
      });
      setWorkspace(updated);
      const raw = localStorage.getItem("sipply_session");
      if (raw) {
        try {
          const session = JSON.parse(raw) as { user?: unknown; tenant?: { id: string } };
          localStorage.setItem(
            "sipply_session",
            JSON.stringify({
              ...session,
              tenant: {
                id: updated.id,
                slug: updated.slug,
                name: updated.name,
              },
            }),
          );
        } catch {
          /* ignore */
        }
      }
      notifyWorkspaceUpdated();
      flash("Workspace guardado.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar el workspace.");
    } finally {
      setSaving(false);
    }
  };

  const saveNotifications = async () => {
    setSaving(true);
    setError(null);
    try {
      const updated = await apiJson<Workspace>("/workspace", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          settings: {
            notifications: {
              stockAlerts: notifyStock,
              reservationReminders: notifyReservations,
              dailySummary: notifyDaily,
            },
          },
        }),
      });
      setWorkspace(updated);
      setNotificationsDirty(false);
      flash("Notificaciones guardadas.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudieron guardar las notificaciones.");
    } finally {
      setSaving(false);
    }
  };

  const openNewBranch = () => {
    setEditingBranchId(null);
    setBranchForm(emptyBranchForm());
    setBranchDialogOpen(true);
  };

  const openEditBranch = (b: Branch) => {
    const tax = b.settings?.taxRate;
    setEditingBranchId(b.id);
    setBranchForm({
      name: b.name,
      address: b.address ?? "",
      phone: b.phone ?? "",
      timezone: b.timezone || "Europe/Madrid",
      taxRate: tax != null ? String(Math.round(tax * 1000) / 10) : "10",
    });
    setBranchDialogOpen(true);
  };

  const saveBranch = async () => {
    const name = branchForm.name.trim();
    if (name.length < 2) {
      setError("El nombre de la sucursal debe tener al menos 2 caracteres.");
      return;
    }
    const taxPct = Number.parseFloat(branchForm.taxRate.replace(",", "."));
    const taxRate = Number.isFinite(taxPct) ? taxPct / 100 : 0.1;

    setSaving(true);
    setError(null);
    try {
      const payload = {
        name,
        address: branchForm.address.trim() || null,
        phone: branchForm.phone.trim() || null,
        timezone: branchForm.timezone,
        settings: { taxRate },
      };

      if (editingBranchId) {
        await apiJson<Branch>(`/branches/${editingBranchId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        flash("Sucursal actualizada.");
      } else {
        await apiJson<Branch>("/branches", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            address: branchForm.address.trim() || undefined,
            phone: branchForm.phone.trim() || undefined,
            timezone: branchForm.timezone,
          }),
        });
        flash("Sucursal creada.");
      }
      setBranchDialogOpen(false);
      const list = await apiJson<Branch[]>("/branches");
      setBranches(list);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar la sucursal.");
    } finally {
      setSaving(false);
    }
  };

  const sendInvite = async () => {
    const email = inviteEmail.trim().toLowerCase();
    if (!email) return;
    setSaving(true);
    setError(null);
    try {
      await apiJson("/workspace/members/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      setInviteEmail("");
      const list = await apiJson<Member[]>("/workspace/members");
      setMembers(list);
      flash("Miembro añadido al workspace.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo enviar la invitación.");
    } finally {
      setSaving(false);
    }
  };

  const deleteWorkspace = async () => {
    setSaving(true);
    setError(null);
    try {
      await apiJson("/workspace", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmName: deleteConfirm.trim() }),
      });
      clearSession();
      setDeleteOpen(false);
      router.push("/login");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo eliminar el workspace.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center gap-2 text-muted">
        <Loader2 className="h-5 w-5 animate-spin" />
        Cargando ajustes…
      </div>
    );
  }

  return (
    <motion.div
      className="w-full space-y-8"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Ajustes</h1>
        <p className="text-sm text-muted">
          Workspace, sucursales y equipo — conectado a la API.
        </p>
      </div>

      {error && (
        <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2 text-sm text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
      {success && (
        <p className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-800 dark:text-emerald-200">
          {success}
        </p>
      )}

      <Tabs defaultValue="workspace">
        <TabsList className="flex-wrap">
          <TabsTrigger value="workspace">Workspace</TabsTrigger>
          <TabsTrigger value="branches">Sucursales</TabsTrigger>
          <TabsTrigger value="team">Equipo</TabsTrigger>
          <TabsTrigger value="notifications">Notificaciones</TabsTrigger>
          <TabsTrigger value="danger">Peligro</TabsTrigger>
        </TabsList>

        <TabsContent value="workspace" className="space-y-4">
          <Card className="border-border/80 bg-card/60">
            <CardHeader>
              <CardTitle>Workspace</CardTitle>
              <CardDescription>Identidad y preferencias regionales</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="ws-name">Nombre</Label>
                <Input id="ws-name" value={wsName} onChange={(e) => setWsName(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ws-slug">Slug</Label>
                <Input id="ws-slug" value={wsSlug} onChange={(e) => setWsSlug(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ws-logo">Logo (URL)</Label>
                <Input
                  id="ws-logo"
                  placeholder="https://…"
                  value={wsLogo}
                  onChange={(e) => setWsLogo(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ws-tz">Zona horaria</Label>
                <select
                  id="ws-tz"
                  className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
                  value={wsTimezone}
                  onChange={(e) => setWsTimezone(e.target.value)}
                >
                  {TIMEZONE_GROUPS.map((group) => (
                    <optgroup key={group.label} label={group.label}>
                      {group.options.map((tz) => (
                        <option key={tz.value} value={tz.value}>
                          {tz.label}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="ws-currency">Moneda</Label>
                <select
                  id="ws-currency"
                  className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
                  value={wsCurrency}
                  onChange={(e) => setWsCurrency(e.target.value)}
                >
                  {CURRENCY_OPTIONS.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <Button onClick={() => void saveWorkspace()} disabled={saving}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Guardar cambios
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="branches" className="space-y-4">
          <Card className="border-border/80 bg-card/60">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Sucursales</CardTitle>
                <CardDescription>Locales conectados al workspace</CardDescription>
              </div>
              <Button size="sm" onClick={openNewBranch}>
                <Plus className="h-4 w-4" />
                Añadir
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {branches.length === 0 ? (
                <p className="text-sm text-muted">No hay sucursales. Crea la primera.</p>
              ) : (
                branches.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-start justify-between gap-3 rounded-lg border border-border/80 px-4 py-3 text-sm"
                  >
                    <div>
                      <p className="font-medium">{b.name}</p>
                      {b.address && <p className="text-muted">{b.address}</p>}
                      {b.phone && <p className="text-muted">{b.phone}</p>}
                      <p className="text-xs text-muted">{b.timezone}</p>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => openEditBranch(b)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="team" className="space-y-4">
          <Card className="border-border/80 bg-card/60">
            <CardHeader>
              <CardTitle>Equipo</CardTitle>
              <CardDescription>Usuarios y roles del workspace</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nombre</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Rol</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {members.map((m) => (
                    <TableRow key={m.id}>
                      <TableCell className="font-medium">
                        {m.user.name ?? "—"}
                      </TableCell>
                      <TableCell className="text-muted">{m.user.email}</TableCell>
                      <TableCell>{ROLE_LABEL[m.role] ?? m.role}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <div className="flex-1 space-y-2">
                  <Label htmlFor="invite">Invitar por email</Label>
                  <Input
                    id="invite"
                    type="email"
                    placeholder="usuario@ejemplo.com"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                  />
                </div>
                <Button type="button" onClick={() => void sendInvite()} disabled={saving}>
                  Añadir miembro
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="space-y-4">
          <Card className="border-border/80 bg-card/60">
            <CardHeader>
              <CardTitle>Notificaciones</CardTitle>
              <CardDescription>Preferencias guardadas en el workspace</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border border-border/80 px-4 py-3">
                <div>
                  <p className="text-sm font-medium">Alertas de stock</p>
                  <p className="text-xs text-muted">Aviso cuando un ítem baja del mínimo</p>
                </div>
                <Switch
                  checked={notifyStock}
                  onCheckedChange={(v) => {
                    setNotifyStock(v);
                    setNotificationsDirty(true);
                  }}
                />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border/80 px-4 py-3">
                <div>
                  <p className="text-sm font-medium">Recordatorios de reserva</p>
                  <p className="text-xs text-muted">WhatsApp 2h antes de la cita</p>
                </div>
                <Switch
                  checked={notifyReservations}
                  onCheckedChange={(v) => {
                    setNotifyReservations(v);
                    setNotificationsDirty(true);
                  }}
                />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border/80 px-4 py-3">
                <div>
                  <p className="text-sm font-medium">Resumen diario</p>
                  <p className="text-xs text-muted">Email con KPIs a las 23:00</p>
                </div>
                <Switch
                  checked={notifyDaily}
                  onCheckedChange={(v) => {
                    setNotifyDaily(v);
                    setNotificationsDirty(true);
                  }}
                />
              </div>
              <Button
                onClick={() => void saveNotifications()}
                disabled={saving || !notificationsDirty}
              >
                Guardar notificaciones
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="danger" className="space-y-4">
          <Card className="border-red-500/30 bg-red-500/5">
            <CardHeader>
              <CardTitle className="text-red-600 dark:text-red-400">Zona de peligro</CardTitle>
              <CardDescription>Acciones irreversibles sobre el workspace</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="mb-4 text-sm text-muted">
                Eliminar el workspace borrará reservas, inventario, clientes y configuración. Solo el
                propietario puede hacerlo. Escribe{" "}
                <strong>{workspace?.name ?? "el nombre del workspace"}</strong> para confirmar.
              </p>
              <Button variant="destructive" onClick={() => setDeleteOpen(true)}>
                <Trash2 className="h-4 w-4" />
                Eliminar workspace
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={branchDialogOpen} onOpenChange={setBranchDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingBranchId ? "Editar sucursal" : "Nueva sucursal"}</DialogTitle>
            <DialogDescription>Datos del local y tasa de impuesto para el POS.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="space-y-2">
              <Label>Nombre</Label>
              <Input
                value={branchForm.name}
                onChange={(e) => setBranchForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Dirección</Label>
              <Input
                value={branchForm.address}
                onChange={(e) => setBranchForm((f) => ({ ...f, address: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Teléfono</Label>
              <Input
                value={branchForm.phone}
                onChange={(e) => setBranchForm((f) => ({ ...f, phone: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Zona horaria</Label>
              <select
                className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
                value={branchForm.timezone}
                onChange={(e) => setBranchForm((f) => ({ ...f, timezone: e.target.value }))}
              >
                {TIMEZONE_GROUPS.map((group) => (
                  <optgroup key={group.label} label={group.label}>
                    {group.options.map((tz) => (
                      <option key={tz.value} value={tz.value}>
                        {tz.label}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
            {editingBranchId && (
              <div className="space-y-2">
                <Label>IVA / impuesto (%)</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  step={0.1}
                  value={branchForm.taxRate}
                  onChange={(e) => setBranchForm((f) => ({ ...f, taxRate: e.target.value }))}
                />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBranchDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={() => void saveBranch()} disabled={saving}>
              Guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>¿Eliminar workspace?</DialogTitle>
            <DialogDescription>
              Esta acción es irreversible. Escribe el nombre exacto del workspace para confirmar.
            </DialogDescription>
          </DialogHeader>
          <Input
            placeholder={workspace?.name ?? ""}
            value={deleteConfirm}
            onChange={(e) => setDeleteConfirm(e.target.value)}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              disabled={saving || deleteConfirm.trim() !== (workspace?.name ?? "")}
              onClick={() => void deleteWorkspace()}
            >
              Eliminar definitivamente
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
