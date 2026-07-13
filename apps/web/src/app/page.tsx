"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, BarChart3, Bot, CalendarDays, Sparkles, Warehouse, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";

const features = [
  {
    title: "Reservas inteligentes",
    desc: "Calendario, mesas y confirmaciones por WhatsApp sin fricción.",
    icon: CalendarDays,
  },
  {
    title: "Inventario vivo",
    desc: "Ingredientes, mínimos, movimientos y alertas que evitan roturas.",
    icon: Warehouse,
  },
  {
    title: "Ventas claras",
    desc: "Órdenes, caja e historial con KPIs que entiendes de un vistazo.",
    icon: BarChart3,
  },
  {
    title: "IA operativa",
    desc: "Reportes, pronósticos y promociones con contexto de tu negocio.",
    icon: Bot,
  },
  {
    title: "Automatización",
    desc: "Recordatorios, campañas y resúmenes diarios en piloto automático.",
    icon: Zap,
  },
  {
    title: "CRM humano",
    desc: "Clientes frecuentes, preferencias y segmentación sin hojas eternas.",
    icon: Sparkles,
  },
];

export default function HomePage() {
  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-32 top-0 h-96 w-96 rounded-full bg-[color-mix(in_oklch,var(--color-accent)_22%,transparent)] blur-3xl animate-pulse-soft" />
        <div className="absolute right-0 top-40 h-[28rem] w-[28rem] rounded-full bg-[color-mix(in_oklch,var(--color-accent)_12%,transparent)] blur-3xl" />
      </div>

      <header className="w-full">
        <div className="flex w-full items-center justify-between px-6 py-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[color-mix(in_oklch,var(--color-accent)_18%,transparent)] ring-1 ring-[color-mix(in_oklch,var(--color-accent)_35%,transparent)]">
            S
          </span>
          Sipply
        </Link>
        <nav className="hidden items-center gap-8 text-sm text-muted md:flex">
          <Link href="#producto" className="hover:text-foreground transition-colors">
            Producto
          </Link>
          <Link href="#modulos" className="hover:text-foreground transition-colors">
            Módulos
          </Link>
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button variant="ghost" size="sm" asChild>
            <Link href="/login">Iniciar sesión</Link>
          </Button>
          <Button size="sm" asChild>
            <Link href="/register">
              Crear cuenta
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
        </div>
      </header>

      <main className="w-full">
        <div className="w-full px-6 pb-24 pt-10 lg:px-8 lg:pt-16">
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <p className="text-sm font-medium text-accent">SaaS gastronómico · multi-sucursal</p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
            El sistema operativo de tu sala, barra y cocina.
          </h1>
          <p className="mt-6 text-lg text-muted leading-relaxed">
            Sipply une reservas, inventario, ventas, CRM e IA en una interfaz minimalista. Menos pantallas
            administrativas, más tiempo con tus clientes.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Button size="lg" asChild>
              <Link href="/register">
                Empezar gratis
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/dashboard">Ver demo del panel</Link>
            </Button>
          </div>
        </motion.section>

        <section id="producto" className="mt-24 grid gap-6 lg:grid-cols-3">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.05 }}
            className="rounded-2xl border border-border bg-card/80 p-6 shadow-sm backdrop-blur lg:col-span-2"
          >
            <p className="text-xs font-medium uppercase tracking-wide text-muted">Dashboard operativo</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight">KPIs que se sienten vivos</h2>
            <p className="mt-3 text-sm text-muted leading-relaxed">
              Ventas del día, mesas ocupadas, inventario crítico y alertas inteligentes en un solo lienzo. Diseñado
              para equipos que necesitan velocidad, no manuales.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {[
                { label: "Ventas hoy", value: "€ 4.280", delta: "+12%" },
                { label: "Reservas activas", value: "18", delta: "3 en 30 min" },
                { label: "Stock crítico", value: "5", delta: "2 ingredientes" },
              ].map((k) => (
                <div key={k.label} className="rounded-xl border border-border bg-background/60 p-4">
                  <p className="text-xs text-muted">{k.label}</p>
                  <p className="mt-2 text-xl font-semibold tracking-tight">{k.value}</p>
                  <p className="mt-1 text-xs text-accent">{k.delta}</p>
                </div>
              ))}
            </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="rounded-2xl border border-border bg-gradient-to-b from-card to-background p-6 shadow-sm"
          >
            <p className="text-xs font-medium uppercase tracking-wide text-muted">WhatsApp + IA</p>
            <h2 className="mt-2 text-xl font-semibold tracking-tight">Asistente en el bolsillo del cliente</h2>
            <p className="mt-3 text-sm text-muted leading-relaxed">
              Reservas, horarios y promociones por conversación natural. Tu equipo recibe contexto sin cambiar de
              herramienta.
            </p>
            <div className="mt-6 space-y-3 text-sm">
              <div className="rounded-lg border border-border bg-background/70 px-3 py-2">
                “¿Tienen mesa para 4 esta noche?”
              </div>
              <div className="rounded-lg border border-accent/30 bg-accent/10 px-3 py-2 text-accent-foreground">
                Confirmado · 20:30 · terraza
              </div>
            </div>
          </motion.div>
        </section>

        <section id="modulos" className="mt-24">
          <h2 className="text-3xl font-semibold tracking-tight">Módulos que crecen contigo</h2>
          <p className="mt-3 text-muted">
            Arquitectura modular multi-tenant: cada workspace con sucursales, empleados y configuración propia.
          </p>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                className="group rounded-2xl border border-border bg-card/70 p-5 shadow-sm transition hover:border-accent/40 hover:shadow-md"
              >
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent/10 text-accent ring-1 ring-accent/20">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-lg font-medium">{f.title}</h3>
                <p className="mt-2 text-sm text-muted leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </section>
        </div>
      </main>

      <footer className="w-full border-t border-border py-10 text-center text-sm text-muted">
        © {new Date().getFullYear()} Sipply · Base técnica lista para producción.
      </footer>
    </div>
  );
}
