"use client";

import { motion } from "framer-motion";
import { AlertTriangle, TrendingUp } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useWorkspace } from "@/lib/workspace-context";

const CRITICAL_STOCK = 5;

const KPIS = [
  { title: "Ventas hoy", amount: 4280, hint: "+12% vs ayer", trend: true },
  { title: "Reservas activas", value: "18", hint: "3 en los próximos 30 min" },
  { title: "Stock crítico", value: `${CRITICAL_STOCK} ítems`, hint: "Revisar inventario", alert: true },
  { title: "Clientes nuevos esta semana", value: "23", hint: "+4 vs semana anterior" },
];

const RECENT_SALES = [
  { time: "14:32", product: "Flat white x2", amount: 8.4, status: "Completada" },
  { time: "14:18", product: "Menú del día", amount: 14.5, status: "Completada" },
  { time: "13:55", product: "Croissant + café", amount: 5.9, status: "Completada" },
  { time: "13:41", product: "Tarta limón", amount: 4.2, status: "En cocina" },
  { time: "13:22", product: "Brunch para 2", amount: 32, status: "Completada" },
];

const UPCOMING_RESERVATIONS = [
  { name: "María López", time: "15:30", table: "Mesa 4", guests: 2 },
  { name: "Grupo TechMeet", time: "19:00", table: "Terraza B", guests: 8 },
  { name: "Carlos Ruiz", time: "20:15", table: "Mesa 12", guests: 4 },
];

function statusBadge(status: string) {
  if (status === "Completada") return <Badge variant="success">{status}</Badge>;
  if (status === "En cocina") return <Badge variant="warning">{status}</Badge>;
  return <Badge variant="secondary">{status}</Badge>;
}

export default function DashboardPage() {
  const { formatMoney: fmt } = useWorkspace();

  return (
    <motion.div
      className="w-full space-y-8"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Resumen</h1>
          <p className="text-sm text-muted">Vista unificada de tu negocio en tiempo casi real.</p>
        </div>
        <Button asChild>
          <Link href="/dashboard/sales">Ver ventas</Link>
        </Button>
      </div>

      {CRITICAL_STOCK > 0 ? (
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-950 dark:text-amber-100">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <p className="font-medium">Stock crítico detectado</p>
            <p className="mt-0.5 text-amber-900/80 dark:text-amber-100/80">
              {CRITICAL_STOCK} ingredientes por debajo del mínimo.{" "}
              <Link href="/dashboard/inventory" className="underline underline-offset-2">
                Revisar inventario
              </Link>
            </p>
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        {KPIS.map((k) => (
          <Card key={k.title} className="border-border/80 bg-card/60">
            <CardHeader className="pb-2">
              <CardDescription>{k.title}</CardDescription>
              <CardTitle className="flex items-center gap-2 text-2xl font-semibold tabular-nums">
                {"amount" in k ? fmt(k.amount) : k.value}
                {k.trend ? <TrendingUp className="h-4 w-4 text-emerald-500" /> : null}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className={`text-xs ${k.alert ? "text-amber-600 dark:text-amber-400" : "text-muted"}`}>{k.hint}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border-border/80 bg-card/60">
          <CardHeader>
            <CardTitle>Últimas ventas del día</CardTitle>
            <CardDescription>5 transacciones más recientes</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Hora</TableHead>
                  <TableHead>Producto</TableHead>
                  <TableHead>Importe</TableHead>
                  <TableHead>Estado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {RECENT_SALES.map((s) => (
                  <TableRow key={`${s.time}-${s.product}`}>
                    <TableCell className="tabular-nums text-muted">{s.time}</TableCell>
                    <TableCell>{s.product}</TableCell>
                    <TableCell className="font-medium tabular-nums">{fmt(s.amount)}</TableCell>
                    <TableCell>{statusBadge(s.status)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="border-border/80 bg-card/60">
          <CardHeader>
            <CardTitle>Próximas reservas</CardTitle>
            <CardDescription>Siguientes 3 en el turno de hoy</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {UPCOMING_RESERVATIONS.map((r) => (
              <div
                key={r.name}
                className="flex items-center justify-between rounded-lg border border-border/80 bg-background/40 px-4 py-3"
              >
                <div>
                  <p className="font-medium">{r.name}</p>
                  <p className="text-xs text-muted">
                    {r.table} · {r.guests} personas
                  </p>
                </div>
                <p className="text-sm font-semibold tabular-nums text-accent">{r.time}</p>
              </div>
            ))}
            <Button variant="outline" className="w-full" asChild>
              <Link href="/dashboard/reservations">Ver todas las reservas</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}
