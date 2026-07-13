"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const RULES = [
  { id: "1", name: "Recordatorio WhatsApp 2h antes de reserva", enabled: true },
  { id: "2", name: "Alerta stock crítico al manager", enabled: true },
  { id: "3", name: "Resumen diario por email a las 23:00", enabled: true },
  { id: "4", name: "Bienvenida a clientes nuevos", enabled: false },
  { id: "5", name: "Encuesta post-visita (24h después)", enabled: false },
];

const CAMPAIGNS = [
  { name: "Happy hour viernes", segment: "VIP + Regular", sent: 420, opened: 186, date: "16 May 2026" },
  { name: "Menú temporada", segment: "Todos", sent: 890, opened: 312, date: "10 May 2026" },
  { name: "Cumpleaños mayo", segment: "Nuevo", sent: 45, opened: 28, date: "05 May 2026" },
];

export default function AutomationPage() {
  const [rules, setRules] = useState(RULES);
  const [trigger, setTrigger] = useState("reserva.confirmada");
  const [condition, setCondition] = useState("partySize >= 4");
  const [action, setAction] = useState("enviar.mensaje");
  const [channel, setChannel] = useState("whatsapp");

  const toggleRule = (id: string) => {
    setRules((prev) => prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)));
  };

  return (
    <motion.div
      className="w-full space-y-8"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Automatización</h1>
        <p className="text-sm text-muted">BullMQ + Redis para colas de mensajes y reglas programadas.</p>
      </div>

      <Card className="border-border/80 bg-card/60">
        <CardHeader>
          <CardTitle>Reglas activas</CardTitle>
          <CardDescription>Activa o desactiva automatizaciones del local</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {rules.map((rule) => (
            <div
              key={rule.id}
              className="flex items-center justify-between rounded-lg border border-border/80 px-4 py-3"
            >
              <span className="text-sm font-medium">{rule.name}</span>
              <Switch checked={rule.enabled} onCheckedChange={() => toggleRule(rule.id)} />
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="border-border/80 bg-card/60">
        <CardHeader>
          <CardTitle>Campañas</CardTitle>
          <CardDescription>Mensajes enviados a segmentos de clientes</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Segmento</TableHead>
                <TableHead>Enviados</TableHead>
                <TableHead>Abiertos</TableHead>
                <TableHead>Fecha</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {CAMPAIGNS.map((c) => (
                <TableRow key={c.name}>
                  <TableCell className="font-medium">{c.name}</TableCell>
                  <TableCell className="text-muted">{c.segment}</TableCell>
                  <TableCell className="tabular-nums">{c.sent}</TableCell>
                  <TableCell className="tabular-nums">{c.opened}</TableCell>
                  <TableCell className="text-muted">{c.date}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="border-border/80 bg-card/60">
        <CardHeader>
          <CardTitle>Nueva regla</CardTitle>
          <CardDescription>Define trigger, condición, acción y canal</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="trigger">Trigger (evento)</Label>
              <select
                id="trigger"
                className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
                value={trigger}
                onChange={(e) => setTrigger(e.target.value)}
              >
                <option value="reserva.confirmada">Reserva confirmada</option>
                <option value="stock.critico">Stock crítico</option>
                <option value="venta.completada">Venta completada</option>
                <option value="cliente.nuevo">Cliente nuevo</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="condition">Condición</Label>
              <Input
                id="condition"
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                placeholder="partySize >= 4"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="action">Acción</Label>
              <select
                id="action"
                className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
                value={action}
                onChange={(e) => setAction(e.target.value)}
              >
                <option value="enviar.mensaje">Enviar mensaje</option>
                <option value="enviar.email">Enviar email</option>
                <option value="notificar.manager">Notificar manager</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="channel">Canal</Label>
              <select
                id="channel"
                className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
                value={channel}
                onChange={(e) => setChannel(e.target.value)}
              >
                <option value="whatsapp">WhatsApp</option>
                <option value="email">Email</option>
                <option value="push">Push</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <Button type="submit">Crear regla</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </motion.div>
  );
}
