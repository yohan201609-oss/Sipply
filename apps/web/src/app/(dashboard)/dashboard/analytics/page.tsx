"use client";

import { motion } from "framer-motion";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const SALES_30_DAYS = [
  3200, 4100, 3800, 4500, 5200, 6100, 5800, 4900, 4300, 4700, 5100, 5400, 6200, 5900, 5500, 4800, 4600,
  5000, 5300, 5700, 6400, 6800, 7200, 6900, 6100, 5800, 5400, 5600, 6000, 6500,
];

const TICKET_BY_DAY = [
  { day: "Lun", value: "€16,20" },
  { day: "Mar", value: "€17,80" },
  { day: "Mié", value: "€18,10" },
  { day: "Jue", value: "€19,40" },
  { day: "Vie", value: "€22,60" },
  { day: "Sáb", value: "€24,90" },
  { day: "Dom", value: "€21,30" },
];

const TOP_PRODUCTS = [
  { name: "Flat white", pct: 22 },
  { name: "Menú del día", pct: 18 },
  { name: "Tostada aguacate", pct: 14 },
  { name: "Croissant", pct: 11 },
  { name: "Cerveza artesanal", pct: 9 },
];

const HEATMAP = [
  [1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1, 0],
  [2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1],
  [1, 2, 3, 5, 7, 8, 7, 6, 4, 3, 2, 1],
  [0, 1, 2, 4, 6, 7, 6, 5, 3, 2, 1, 0],
  [0, 1, 2, 3, 5, 6, 5, 4, 3, 2, 1, 0],
  [1, 2, 3, 4, 5, 5, 4, 3, 2, 2, 1, 0],
  [2, 3, 4, 5, 6, 6, 5, 4, 3, 2, 1, 0],
];

const HEATMAP_HOURS = ["8h", "10h", "12h", "14h", "16h", "18h", "20h"];
const HEATMAP_DAYS = ["L", "M", "X", "J", "V", "S", "D"];

function heatColor(level: number) {
  const opacity = 0.15 + level * 0.1;
  return `rgba(99, 130, 255, ${opacity})`;
}

export default function AnalyticsPage() {
  const maxSale = Math.max(...SALES_30_DAYS);
  const w = 600;
  const h = 160;
  const points = SALES_30_DAYS.map((v, i) => {
    const x = (i / (SALES_30_DAYS.length - 1)) * w;
    const y = h - (v / maxSale) * h;
    return `${x},${y}`;
  }).join(" ");

  return (
    <motion.div
      className="w-full space-y-8"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Analítica</h1>
        <p className="text-sm text-muted">PostHog para producto y embudos — variables en `.env.example`.</p>
      </div>

      <Card className="border-border/80 bg-card/60">
        <CardHeader>
          <CardTitle>Ventas últimos 30 días</CardTitle>
          <CardDescription>Serie diaria mock (€)</CardDescription>
        </CardHeader>
        <CardContent>
          <svg viewBox={`0 0 ${w} ${h + 20}`} className="h-48 w-full">
            <polyline
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="text-accent"
              points={points}
            />
            <polyline
              fill="url(#fill)"
              stroke="none"
              points={`0,${h} ${points} ${w},${h}`}
              className="text-accent/20"
              style={{ fill: "color-mix(in oklch, var(--color-accent) 25%, transparent)" }}
            />
          </svg>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border-border/80 bg-card/60">
          <CardHeader>
            <CardTitle>Ticket medio por día</CardTitle>
            <CardDescription>Promedio de la última semana</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-7 gap-2">
            {TICKET_BY_DAY.map((d) => (
              <div key={d.day} className="rounded-lg border border-border/80 p-2 text-center">
                <p className="text-xs text-muted">{d.day}</p>
                <p className="mt-1 text-sm font-semibold tabular-nums">{d.value}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="border-border/80 bg-card/60">
          <CardHeader>
            <CardTitle>Productos más vendidos</CardTitle>
            <CardDescription>Top 5 del mes</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {TOP_PRODUCTS.map((p) => (
              <div key={p.name}>
                <div className="mb-1 flex justify-between text-sm">
                  <span>{p.name}</span>
                  <span className="text-muted">{p.pct}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-foreground/10">
                  <div className="h-full rounded-full bg-accent/70" style={{ width: `${p.pct}%` }} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="border-border/80 bg-card/60 lg:col-span-2">
          <CardHeader>
            <CardTitle>Horas pico</CardTitle>
            <CardDescription>Intensidad de ocupación por franja (mock)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <div className="inline-grid gap-1" style={{ gridTemplateColumns: `32px repeat(${HEATMAP_HOURS.length}, 1fr)` }}>
                <div />
                {HEATMAP_HOURS.map((h) => (
                  <div key={h} className="text-center text-[10px] text-muted">
                    {h}
                  </div>
                ))}
                {HEATMAP.map((row, ri) => (
                  <div key={ri} className="contents">
                    <div className="flex items-center text-[10px] text-muted">{HEATMAP_DAYS[ri]}</div>
                    {row.slice(0, HEATMAP_HOURS.length).map((level, ci) => (
                      <div
                        key={`${ri}-${ci}`}
                        className="h-6 w-8 rounded-sm"
                        style={{ backgroundColor: heatColor(level) }}
                        title={`Nivel ${level}`}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/80 bg-card/60 lg:col-span-2">
          <CardHeader>
            <CardTitle>Tasa de retorno de clientes</CardTitle>
            <CardDescription>Clientes que repiten visita en 30 días</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-end gap-6">
              <p className="text-4xl font-semibold tabular-nums text-accent">68%</p>
              <p className="text-sm text-muted pb-1">
                +5 pts vs el mes anterior. Los clientes VIP representan el 34% de las visitas recurrentes.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}
