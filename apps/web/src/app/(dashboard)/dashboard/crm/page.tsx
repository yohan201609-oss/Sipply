"use client";

import { motion } from "framer-motion";
import { Plus, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CrmEmptyState } from "@/components/crm/CrmEmptyState";
import { CustomerFormModal } from "@/components/crm/CustomerFormModal";
import { CustomerRowActions } from "@/components/crm/CustomerRowActions";
import { CustomerSheet } from "@/components/crm/CustomerSheet";
import { CustomerTagPills, type TagFilter } from "@/components/crm/CustomerTagPills";
import {
  INITIAL_CUSTOMERS,
  isNewThisMonth,
  prefillReservationForCustomer,
  tagVariant,
  type Customer,
  type CustomerFormData,
} from "@/components/crm/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useWorkspace } from "@/lib/workspace-context";
import { cn } from "@/lib/utils";

export default function CrmPage() {
  const router = useRouter();
  const { formatMoney } = useWorkspace();

  const [customers, setCustomers] = useState<Customer[]>(INITIAL_CUSTOMERS);
  const [search, setSearch] = useState("");
  const [tagFilter, setTagFilter] = useState<TagFilter>("Todos");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<"add" | "edit">("add");
  const [editingCustomer, setEditingCustomer] = useState<Customer | undefined>();
  const [saving, setSaving] = useState(false);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedId) ?? null,
    [customers, selectedId],
  );

  const tagCounts = useMemo(() => {
    const counts: Record<TagFilter, number> = {
      Todos: customers.length,
      VIP: 0,
      Regular: 0,
      Nuevo: 0,
    };
    for (const c of customers) {
      counts[c.tag] += 1;
    }
    return counts;
  }, [customers]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return customers.filter((c) => {
      const matchSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.includes(search.trim());
      const matchTag = tagFilter === "Todos" || c.tag === tagFilter;
      return matchSearch && matchTag;
    });
  }, [customers, search, tagFilter]);

  const vipCount = useMemo(() => customers.filter((c) => c.tag === "VIP").length, [customers]);
  const newThisMonthCount = useMemo(() => customers.filter(isNewThisMonth).length, [customers]);

  const openSheet = useCallback((customer: Customer) => {
    setSelectedId(customer.id);
    setSheetOpen(true);
  }, []);

  const navigateToReservation = useCallback(
    (customer: Customer) => {
      prefillReservationForCustomer(customer);
      router.push("/dashboard/reservations");
    },
    [router],
  );

  const openAddModal = () => {
    setFormMode("add");
    setEditingCustomer(undefined);
    setFormOpen(true);
  };

  const openEditModal = (customer: Customer) => {
    setSheetOpen(false);
    setFormMode("edit");
    setEditingCustomer(customer);
    setFormOpen(true);
  };

  const updateCustomer = useCallback((id: string, patch: Partial<Customer>) => {
    setCustomers((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }, []);

  const deleteCustomer = useCallback((id: string) => {
    setCustomers((prev) => prev.filter((c) => c.id !== id));
    setSelectedId(null);
    setSheetOpen(false);
    // TODO: DELETE /api/crm/[id]
  }, []);

  const handleSaveCustomer = (data: CustomerFormData) => {
    setSaving(true);
    window.setTimeout(() => {
      if (formMode === "edit" && editingCustomer) {
        updateCustomer(editingCustomer.id, {
          name: data.name,
          phone: data.phone,
          email: data.email,
          tag: data.tag,
          birthday: data.birthday,
          notes: data.notes,
        });
      } else {
        const today = new Date().toISOString().slice(0, 10);
        const newCustomer: Customer = {
          id: String(Date.now()),
          name: data.name || "Sin nombre",
          phone: data.phone,
          email: data.email,
          visits: 0,
          lastVisit: "—",
          lastVisitIso: today,
          tag: data.tag,
          favoriteTable: "—",
          allergies: "—",
          notes: data.notes,
          pastReservations: [],
          birthday: data.birthday,
          preferenceTags: [],
          createdAt: today,
        };
        setCustomers((prev) => [newCustomer, ...prev]);
      }
      setSaving(false);
      setFormOpen(false);
    }, 300);
  };

  useEffect(() => {
    if (!sheetOpen) setSelectedId(null);
  }, [sheetOpen]);

  const handleRowKeyDown = (e: React.KeyboardEvent, customer: Customer) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openSheet(customer);
    }
  };

  const isEmpty = customers.length === 0;
  const isSearchEmpty = !isEmpty && filtered.length === 0;
  const emptyQuery = search.trim() || (tagFilter !== "Todos" ? tagFilter : "");

  return (
    <motion.div
      className="w-full space-y-8"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">CRM</h1>
          <p className="text-sm text-muted">Clientes, preferencias y segmentación para tu restaurante.</p>
        </div>
        <Button onClick={openAddModal}>
          <Plus className="h-4 w-4" />
          Añadir cliente
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="border-border/80 bg-card/60">
          <CardHeader className="pb-2">
            <CardDescription>Total clientes</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{customers.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-border/80 bg-card/60">
          <CardHeader className="pb-2">
            <CardDescription>VIPs</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{vipCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-border/80 bg-card/60">
          <CardHeader className="pb-2">
            <CardDescription>Nuevos este mes</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{newThisMonthCount}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card className="border-border/80 bg-card/60">
        <CardHeader>
          <CardTitle>Clientes</CardTitle>
          <CardDescription>
            {filtered.length} contacto{filtered.length === 1 ? "" : "s"} en tu base
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {isEmpty ? (
            <CrmEmptyState variant="empty" onAddCustomer={openAddModal} />
          ) : (
            <>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <Input
                  placeholder="Buscar por nombre, email o teléfono…"
                  className="pl-9"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <CustomerTagPills counts={tagCounts} active={tagFilter} onChange={setTagFilter} />
              {isSearchEmpty ? (
                <CrmEmptyState
                  variant="search"
                  searchQuery={emptyQuery}
                  onClearSearch={() => {
                    setSearch("");
                    setTagFilter("Todos");
                  }}
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nombre</TableHead>
                      <TableHead>Teléfono</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Visitas</TableHead>
                      <TableHead>Última visita</TableHead>
                      <TableHead>Etiqueta</TableHead>
                      <TableHead className="w-[88px] text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((c) => (
                      <TableRow
                        key={c.id}
                        tabIndex={0}
                        role="button"
                        aria-label={`Ver detalle de ${c.name}`}
                        className={cn("group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring")}
                        onClick={() => openSheet(c)}
                        onKeyDown={(e) => handleRowKeyDown(e, c)}
                      >
                        <TableCell className="font-medium">{c.name}</TableCell>
                        <TableCell className="text-muted">{c.phone || "—"}</TableCell>
                        <TableCell className="text-muted">{c.email || "—"}</TableCell>
                        <TableCell className="tabular-nums">{c.visits}</TableCell>
                        <TableCell className="text-muted">{c.lastVisit}</TableCell>
                        <TableCell>
                          <Badge variant={tagVariant(c.tag)}>{c.tag}</Badge>
                        </TableCell>
                        <TableCell onClick={(e) => e.stopPropagation()}>
                          <CustomerRowActions
                            customer={c}
                            onView={openSheet}
                            onNewReservation={navigateToReservation}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <CustomerSheet
        customer={selectedCustomer}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        formatMoney={formatMoney}
        onUpdate={updateCustomer}
        onDelete={deleteCustomer}
        onEdit={openEditModal}
        onNewReservation={navigateToReservation}
      />

      <CustomerFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        mode={formMode}
        customer={editingCustomer}
        saving={saving}
        onSave={handleSaveCustomer}
      />
    </motion.div>
  );
}
