"use client";

import { motion } from "framer-motion";
import { Bot, Download, Send, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type ChatMessage = { role: "user" | "assistant"; text: string };

const INITIAL_MESSAGES: ChatMessage[] = [
  { role: "user", text: "¿Cuál fue el producto más vendido esta semana?" },
  {
    role: "assistant",
    text: "Esta semana el producto más vendido fue el Flat white con 312 unidades (+18% vs la semana anterior), seguido del Menú del día (245) y la Tostada de aguacate (198).",
  },
];

const REPORTS = [
  { title: "Reporte semanal", date: "19 May 2026", size: "1,2 MB" },
  { title: "Análisis de inventario", date: "17 May 2026", size: "840 KB" },
  { title: "Predicción fin de semana", date: "15 May 2026", size: "620 KB" },
];

const RECOMMENDATIONS = [
  {
    title: "Stock de leche",
    body: "Aumenta el stock de leche: se agota los viernes entre 17:00 y 20:00.",
  },
  {
    title: "Happy hour",
    body: "Los jueves tienen un 23% menos de reservas. Prueba una promo de copas 18–20h.",
  },
  {
    title: "Menú brunch",
    body: "El brunch representa el 31% del ticket medio del fin de semana. Refuerza personal los sábados.",
  },
];

const MOCK_REPLY =
  "Según los datos mock del local, hoy llevas €4.280 en ventas con un ticket medio de €18,40. ¿Quieres que desglose por categoría o por franja horaria?";

export default function AiPage() {
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typing]);

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || typing) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", text }]);
    setTyping(true);
    setTimeout(() => {
      setMessages((m) => [...m, { role: "assistant", text: MOCK_REPLY }]);
      setTyping(false);
    }, 1200);
  };

  return (
    <motion.div
      className="w-full space-y-8"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">IA</h1>
        <p className="text-sm text-muted">OpenAI + logs en AiLog para reportes y recomendaciones auditables.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border-border/80 bg-card/60 lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bot className="h-5 w-5 text-accent" />
              Chat con IA
            </CardTitle>
            <CardDescription>Pregunta sobre ventas, inventario o reservas</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex h-80 flex-col rounded-xl border border-border/80 bg-background/40">
              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                {messages.map((msg, i) => (
                  <div
                    key={i}
                    className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${
                        msg.role === "user"
                          ? "bg-accent text-accent-foreground"
                          : "border border-border bg-card"
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                ))}
                {typing ? (
                  <div className="flex justify-start">
                    <div className="rounded-2xl border border-border bg-card px-3 py-2 text-sm text-muted">
                      Escribiendo…
                    </div>
                  </div>
                ) : null}
                <div ref={bottomRef} />
              </div>
              <form onSubmit={sendMessage} className="flex gap-2 border-t border-border p-3">
                <Input
                  placeholder="Escribe tu pregunta…"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  disabled={typing}
                />
                <Button type="submit" size="icon" disabled={typing || !input.trim()}>
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="border-border/80 bg-card/60">
            <CardHeader>
              <CardTitle>Reportes automáticos</CardTitle>
              <CardDescription>Generados por la IA esta semana</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {REPORTS.map((r) => (
                <div
                  key={r.title}
                  className="flex items-center justify-between rounded-lg border border-border/80 px-3 py-2"
                >
                  <div>
                    <p className="text-sm font-medium">{r.title}</p>
                    <p className="text-xs text-muted">
                      {r.date} · {r.size}
                    </p>
                  </div>
                  <Button variant="outline" size="sm">
                    <Download className="h-3.5 w-3.5" />
                    Descargar
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="border-border/80 bg-card/60">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-accent" />
                Recomendaciones activas
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {RECOMMENDATIONS.map((rec) => (
                <div key={rec.title} className="rounded-lg border border-border/80 bg-background/30 p-3">
                  <p className="text-sm font-medium">{rec.title}</p>
                  <p className="mt-1 text-xs text-muted leading-relaxed">{rec.body}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </motion.div>
  );
}
