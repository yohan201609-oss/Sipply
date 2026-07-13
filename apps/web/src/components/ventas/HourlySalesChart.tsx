"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { MOCK_HOURLY_DATA } from "@/components/ventas/types";

type HourlySalesChartProps = {
  formatMoney: (amount: number) => string;
};

function useAccentColor() {
  const [color, setColor] = useState("oklch(0.52 0.22 280)");

  useEffect(() => {
    const read = () => {
      const accent = getComputedStyle(document.documentElement).getPropertyValue("--color-accent").trim();
      if (accent) setColor(accent);
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  return color;
}

export function HourlySalesChart({ formatMoney }: HourlySalesChartProps) {
  const accent = useAccentColor();
  const data = useMemo(() => MOCK_HOURLY_DATA, []);

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="salesAreaFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={accent} stopOpacity={0.35} />
              <stop offset="100%" stopColor={accent} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="hora"
            tick={{ fill: "var(--color-muted)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tickFormatter={(v) => formatMoney(v)}
            width={72}
            tick={{ fill: "var(--color-muted)", fontSize: 10 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ stroke: accent, strokeWidth: 1, strokeDasharray: "4 4" }}
            content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null;
              const value = payload[0]?.value as number;
              return (
                <div className="rounded-lg border border-border bg-card px-3 py-2 text-sm shadow-lg">
                  <p className="font-medium">
                    {label} — {formatMoney(value)} en ventas
                  </p>
                </div>
              );
            }}
          />
          <Area
            type="monotone"
            dataKey="ventas"
            stroke={accent}
            strokeWidth={2}
            fill="url(#salesAreaFill)"
            dot={false}
            activeDot={{ r: 4, fill: accent, stroke: "var(--color-background)", strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
