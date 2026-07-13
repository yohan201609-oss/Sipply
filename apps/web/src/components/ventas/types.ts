export type OrderStatus = "Completada" | "En cocina" | "Cancelada";
export type PaymentMethod = "Efectivo" | "Tarjeta" | "QR";
export type Period = "today" | "week" | "month";
export type StatusFilter = "Todas" | OrderStatus;

export type OrderLineItem = {
  name: string;
  quantity: number;
  unitPrice: number;
};

export type Order = {
  id: string;
  time: string;
  dateLabel: string;
  items: OrderLineItem[];
  products: string;
  total: number;
  payment: PaymentMethod;
  status: OrderStatus;
  reference?: string;
};

export type CartLineItem = {
  id: string;
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
};

export type MenuProduct = {
  id: string;
  name: string;
  price: number;
};

export type KpiTrend = {
  type: "up" | "down" | "equal";
  label: string;
};

export type PeriodMetrics = {
  total: number;
  ticket: number;
  ordersCount: number;
  ordersDisplay: string;
  trends: {
    total: KpiTrend;
    ticket: KpiTrend;
    orders: KpiTrend;
  };
};

export const MENU_PRODUCTS: MenuProduct[] = [
  { id: "flat-white", name: "Flat white", price: 4.2 },
  { id: "cappuccino", name: "Cappuccino", price: 3.8 },
  { id: "menu-dia", name: "Menú del día", price: 14.5 },
  { id: "croissant", name: "Croissant", price: 2.9 },
  { id: "tostada", name: "Tostada aguacate", price: 6.5 },
  { id: "zumo", name: "Zumo natural", price: 3.5 },
  { id: "tarta-limon", name: "Tarta limón", price: 4.2 },
  { id: "brunch", name: "Brunch", price: 16 },
];

export const MOCK_HOURLY_DATA = [
  { hora: "8h", ventas: 120 },
  { hora: "9h", ventas: 340 },
  { hora: "10h", ventas: 280 },
  { hora: "11h", ventas: 190 },
  { hora: "12h", ventas: 520 },
  { hora: "13h", ventas: 680 },
  { hora: "14h", ventas: 590 },
  { hora: "15h", ventas: 310 },
  { hora: "16h", ventas: 240 },
  { hora: "17h", ventas: 180 },
  { hora: "18h", ventas: 290 },
  { hora: "19h", ventas: 410 },
  { hora: "20h", ventas: 350 },
  { hora: "21h", ventas: 140 },
];

// TODO: GET /api/ventas/kpis?periodo=hoy (y semana/mes)
export const PERIOD_METRICS: Record<Period, PeriodMetrics> = {
  today: {
    total: 4280,
    ticket: 18.4,
    ordersCount: 232,
    ordersDisplay: "232",
    trends: {
      total: { type: "up", label: "+12% vs ayer" },
      ticket: { type: "equal", label: "igual que ayer" },
      orders: { type: "up", label: "+8 vs ayer" },
    },
  },
  week: {
    total: 28450,
    ticket: 19.1,
    ordersCount: 1489,
    ordersDisplay: "1.489",
    trends: {
      total: { type: "up", label: "+5% vs sem. anterior" },
      ticket: { type: "up", label: "+$0.80 vs sem. anterior" },
      orders: { type: "up", label: "+42 vs sem. anterior" },
    },
  },
  month: {
    total: 112300,
    ticket: 18.9,
    ordersCount: 5942,
    ordersDisplay: "5.942",
    trends: {
      total: { type: "up", label: "+3% vs mes anterior" },
      ticket: { type: "equal", label: "igual que mes anterior" },
      orders: { type: "down", label: "-12 vs mes anterior" },
    },
  },
};

function line(name: string, qty: number, unitPrice: number): OrderLineItem {
  return { name, quantity: qty, unitPrice };
}

export const INITIAL_ORDERS: Record<Period, Order[]> = {
  today: [
    {
      id: "#1042",
      time: "14:32",
      dateLabel: "21 Jun 2026",
      items: [line("Flat white", 2, 4.2)],
      products: "Flat white x2",
      total: 8.4,
      payment: "Tarjeta",
      status: "Completada",
    },
    {
      id: "#1041",
      time: "14:18",
      dateLabel: "21 Jun 2026",
      items: [line("Menú del día", 1, 14.5)],
      products: "Menú del día",
      total: 14.5,
      payment: "Efectivo",
      status: "Completada",
    },
    {
      id: "#1040",
      time: "13:55",
      dateLabel: "21 Jun 2026",
      items: [line("Croissant", 1, 2.9), line("Flat white", 1, 4.2)],
      products: "Croissant + café",
      total: 5.9,
      payment: "QR",
      status: "Completada",
    },
    {
      id: "#1039",
      time: "13:41",
      dateLabel: "21 Jun 2026",
      items: [line("Tarta limón", 1, 4.2)],
      products: "Tarta limón",
      total: 4.2,
      payment: "Tarjeta",
      status: "En cocina",
    },
    {
      id: "#1038",
      time: "13:22",
      dateLabel: "21 Jun 2026",
      items: [line("Brunch", 2, 16)],
      products: "Brunch x2",
      total: 32,
      payment: "Tarjeta",
      status: "Completada",
    },
  ],
  week: [
    {
      id: "#0981",
      time: "Lun 12:10",
      dateLabel: "16 Jun 2026",
      items: [line("Ensalada César", 1, 11.5)],
      products: "Ensalada César",
      total: 11.5,
      payment: "Tarjeta",
      status: "Completada",
    },
    {
      id: "#0974",
      time: "Dom 20:45",
      dateLabel: "15 Jun 2026",
      items: [line("Menú del día", 2, 14.5), line("Flat white", 2, 4.2)],
      products: "Cena pareja",
      total: 68,
      payment: "Tarjeta",
      status: "Completada",
    },
    {
      id: "#0968",
      time: "Sáb 19:30",
      dateLabel: "14 Jun 2026",
      items: [line("Cappuccino", 4, 3.8)],
      products: "Copas x4",
      total: 24,
      payment: "Efectivo",
      status: "Completada",
    },
  ],
  month: [
    {
      id: "#0812",
      time: "05 May",
      dateLabel: "05 May 2026",
      items: [line("Brunch", 10, 16), line("Menú del día", 20, 14.5)],
      products: "Evento catering",
      total: 420,
      payment: "Tarjeta",
      status: "Completada",
    },
    {
      id: "#0755",
      time: "12 May",
      dateLabel: "12 May 2026",
      items: [line("Flat white", 20, 4.2), line("Croissant", 15, 2.9)],
      products: "Desayunos corporativos",
      total: 156,
      payment: "Tarjeta",
      status: "Completada",
    },
  ],
};

export function cartLineTotal(item: CartLineItem): number {
  return item.quantity * item.unitPrice;
}

export function formatProductsSummary(items: OrderLineItem[]): string {
  if (items.length === 1) {
    const i = items[0];
    return i.quantity > 1 ? `${i.name} x${i.quantity}` : i.name;
  }
  return items.map((i) => (i.quantity > 1 ? `${i.name} x${i.quantity}` : i.name)).join(" + ");
}

export function nextOrderId(orders: Order[]): string {
  const nums = orders
    .map((o) => parseInt(o.id.replace("#", ""), 10))
    .filter((n) => !Number.isNaN(n));
  const next = (nums.length ? Math.max(...nums) : 1042) + 1;
  return `#${next}`;
}

export function statusBadgeVariant(status: OrderStatus) {
  if (status === "Completada") return "success" as const;
  if (status === "En cocina") return "warning" as const;
  return "destructive" as const;
}

export function trendClass(type: KpiTrend["type"]): string {
  if (type === "up") return "text-emerald-600 dark:text-emerald-400";
  if (type === "down") return "text-red-600 dark:text-red-400";
  return "text-muted";
}

export function trendArrow(type: KpiTrend["type"]): string {
  if (type === "up") return "↑";
  if (type === "down") return "↓";
  return "→";
}
