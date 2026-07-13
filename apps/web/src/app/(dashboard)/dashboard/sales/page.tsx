"use client";

import { motion } from "framer-motion";
import { Plus } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { HourlySalesChart } from "@/components/ventas/HourlySalesChart";
import { OrdersTable } from "@/components/ventas/OrdersTable";
import { SaleCartModal } from "@/components/ventas/SaleCartModal";
import { SalesToast } from "@/components/ventas/SalesToast";
import {
  INITIAL_ORDERS,
  PERIOD_METRICS,
  formatProductsSummary,
  nextOrderId,
  trendArrow,
  trendClass,
  type CartLineItem,
  type Order,
  type PaymentMethod,
  type Period,
} from "@/components/ventas/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useWorkspace } from "@/lib/workspace-context";

function formatTimeNow(): string {
  return new Intl.DateTimeFormat("es", { hour: "2-digit", minute: "2-digit" }).format(new Date());
}

function formatDateLabel(): string {
  return new Intl.DateTimeFormat("es", { day: "numeric", month: "short", year: "numeric" }).format(new Date());
}

function KpiTrendLine({ type, label }: { type: "up" | "down" | "equal"; label: string }) {
  return (
    <p className={`text-xs ${trendClass(type)}`}>
      {trendArrow(type)} {label}
    </p>
  );
}

function SalesTab({
  period,
  label,
  orders,
  onCompleteOrder,
  formatMoney,
}: {
  period: Period;
  label: string;
  orders: Order[];
  onCompleteOrder: (order: Order) => void;
  formatMoney: (amount: number) => string;
}) {
  const metrics = PERIOD_METRICS[period];

  return (
    <TabsContent value={period} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="border-border/80 bg-card/60">
          <CardHeader className="pb-2">
            <CardDescription>Total ventas ({label})</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{formatMoney(metrics.total)}</CardTitle>
            <KpiTrendLine type={metrics.trends.total.type} label={metrics.trends.total.label} />
          </CardHeader>
        </Card>
        <Card className="border-border/80 bg-card/60">
          <CardHeader className="pb-2">
            <CardDescription>Ticket medio</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{formatMoney(metrics.ticket)}</CardTitle>
            <KpiTrendLine type={metrics.trends.ticket.type} label={metrics.trends.ticket.label} />
          </CardHeader>
        </Card>
        <Card className="border-border/80 bg-card/60">
          <CardHeader className="pb-2">
            <CardDescription>Órdenes completadas</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{metrics.ordersDisplay}</CardTitle>
            <KpiTrendLine type={metrics.trends.orders.type} label={metrics.trends.orders.label} />
          </CardHeader>
        </Card>
      </div>

      {period === "today" ? (
        <Card className="border-border/80 bg-card/60">
          <CardHeader>
            <CardTitle>Ventas por hora</CardTitle>
            <CardDescription>Distribución del día de hoy</CardDescription>
          </CardHeader>
          <CardContent>
            <HourlySalesChart formatMoney={formatMoney} />
          </CardContent>
        </Card>
      ) : null}

      <Card className="border-border/80 bg-card/60">
        <CardHeader>
          <CardTitle>Órdenes</CardTitle>
          <CardDescription>Listado de transacciones del periodo</CardDescription>
        </CardHeader>
        <CardContent>
          <OrdersTable orders={orders} formatMoney={formatMoney} onCompleteOrder={onCompleteOrder} />
        </CardContent>
      </Card>
    </TabsContent>
  );
}

export default function SalesPage() {
  const { formatMoney } = useWorkspace();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [ordersByPeriod, setOrdersByPeriod] = useState<Record<Period, Order[]>>(INITIAL_ORDERS);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const todayOrders = ordersByPeriod.today;

  const handleCompleteOrder = useCallback((order: Order) => {
    setOrdersByPeriod((prev) => ({
      ...prev,
      today: prev.today.map((o) => (o.id === order.id ? { ...o, status: "Completada" } : o)),
    }));
    setToast(`Orden ${order.id} marcada como completada`);
    // TODO: PATCH /api/ventas/[id]/estado
  }, []);

  const handleConfirmSale = useCallback(
    async ({
      items,
      payment,
      reference,
      total,
    }: {
      items: CartLineItem[];
      payment: PaymentMethod;
      reference: string;
      total: number;
    }) => {
      const orderItems = items.map((item) => ({
        name: item.name,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
      }));
      const newOrder: Order = {
        id: nextOrderId(todayOrders),
        time: formatTimeNow(),
        dateLabel: formatDateLabel(),
        items: orderItems,
        products: formatProductsSummary(orderItems),
        total,
        payment,
        status: "Completada",
        reference: reference || undefined,
      };

      setOrdersByPeriod((prev) => ({
        ...prev,
        today: [newOrder, ...prev.today],
      }));

      setToast(`✓ Venta ${newOrder.id} registrada — ${formatMoney(total)} en ${payment}`);
      return newOrder;
    },
    [formatMoney, todayOrders],
  );

  const periodOrders = useMemo(
    () => ({
      today: ordersByPeriod.today,
      week: ordersByPeriod.week,
      month: ordersByPeriod.month,
    }),
    [ordersByPeriod],
  );

  return (
    <motion.div
      className="w-full space-y-8"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Ventas</h1>
          <p className="text-sm text-muted">Registro de ventas, órdenes y caja diaria.</p>
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="h-4 w-4" />
          Nueva venta
        </Button>
      </div>

      <SalesToast message={toast} onDismiss={() => setToast(null)} />

      <Tabs defaultValue="today">
        <TabsList>
          <TabsTrigger value="today">Hoy</TabsTrigger>
          <TabsTrigger value="week">Esta semana</TabsTrigger>
          <TabsTrigger value="month">Este mes</TabsTrigger>
        </TabsList>
        <SalesTab
          period="today"
          label="hoy"
          orders={periodOrders.today}
          onCompleteOrder={handleCompleteOrder}
          formatMoney={formatMoney}
        />
        <SalesTab
          period="week"
          label="semana"
          orders={periodOrders.week}
          onCompleteOrder={handleCompleteOrder}
          formatMoney={formatMoney}
        />
        <SalesTab
          period="month"
          label="mes"
          orders={periodOrders.month}
          onCompleteOrder={handleCompleteOrder}
          formatMoney={formatMoney}
        />
      </Tabs>

      <SaleCartModal
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        formatMoney={formatMoney}
        onConfirm={handleConfirmSale}
      />
    </motion.div>
  );
}
