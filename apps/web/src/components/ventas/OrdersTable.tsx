"use client";

import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { OrderCompleteButton, OrderDetailSheet, OrderViewButton } from "@/components/ventas/OrderDetailSheet";
import {
  statusBadgeVariant,
  type Order,
  type StatusFilter,
} from "@/components/ventas/types";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

const STATUS_FILTERS: StatusFilter[] = ["Todas", "Completada", "En cocina", "Cancelada"];

type OrdersTableProps = {
  orders: Order[];
  formatMoney: (amount: number) => string;
  onCompleteOrder: (order: Order) => void;
};

export function OrdersTable({ orders, formatMoney, onCompleteOrder }: OrdersTableProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("Todas");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      const matchSearch =
        !q ||
        order.id.toLowerCase().includes(q) ||
        order.products.toLowerCase().includes(q) ||
        order.items.some((i) => i.name.toLowerCase().includes(q));
      const matchStatus = statusFilter === "Todas" || order.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [orders, search, statusFilter]);

  const statusCounts = useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      Todas: orders.length,
      Completada: 0,
      "En cocina": 0,
      Cancelada: 0,
    };
    for (const o of orders) {
      counts[o.status] += 1;
    }
    return counts;
  }, [orders]);

  const openDetail = (order: Order) => {
    setSelectedOrder(order);
    setSheetOpen(true);
  };

  return (
    <>
      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input
            placeholder="Buscar por #ID o producto…"
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="-mx-1 overflow-x-auto px-1 pb-1">
          <div className="flex w-max min-w-full gap-2">
            {STATUS_FILTERS.map((status) => {
              const active = statusFilter === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={cn(
                    "shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "border-accent bg-accent text-accent-foreground"
                      : "border-border bg-background text-muted hover:border-accent/30 hover:text-foreground",
                  )}
                >
                  {status} · {statusCounts[status]}
                </button>
              );
            })}
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ID</TableHead>
              <TableHead>Hora</TableHead>
              <TableHead>Productos</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Pago</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center text-sm text-muted">
                  No hay órdenes que coincidan con tu búsqueda.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((order) => (
                <TableRow
                  key={order.id}
                  className={cn(
                    "group cursor-pointer",
                    order.status === "En cocina" && "bg-amber-50 dark:bg-amber-950/20",
                  )}
                  onClick={() => openDetail(order)}
                >
                  <TableCell className="font-mono text-xs">{order.id}</TableCell>
                  <TableCell className="text-muted">{order.time}</TableCell>
                  <TableCell>{order.products}</TableCell>
                  <TableCell className="font-medium tabular-nums">{formatMoney(order.total)}</TableCell>
                  <TableCell className="text-muted">{order.payment}</TableCell>
                  <TableCell>
                    <Badge variant={statusBadgeVariant(order.status)}>{order.status}</Badge>
                  </TableCell>
                  <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1">
                      <OrderCompleteButton order={order} onComplete={onCompleteOrder} />
                      <OrderViewButton order={order} onView={openDetail} />
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <OrderDetailSheet
        order={selectedOrder}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        formatMoney={formatMoney}
      />
    </>
  );
}
