export type CustomerTag = "VIP" | "Regular" | "Nuevo";

export type PastReservation = {
  date: string;
  detail: string;
  partySize?: number;
};

export type Customer = {
  id: string;
  name: string;
  phone: string;
  email: string;
  visits: number;
  lastVisit: string;
  lastVisitIso: string;
  tag: CustomerTag;
  favoriteTable: string;
  allergies: string;
  notes: string;
  pastReservations: PastReservation[];
  birthday?: string;
  preferenceTags: string[];
  estimatedSpend?: number;
  createdAt: string;
};

export type CustomerFormData = {
  name: string;
  phone: string;
  email: string;
  tag: CustomerTag;
  birthday?: string;
  notes: string;
};

export const TAG_OPTIONS = [
  { value: "Nuevo", label: "Nuevo" },
  { value: "Regular", label: "Regular" },
  { value: "VIP", label: "VIP" },
] as const;

export const PREFILL_GUEST_KEY = "sipply_reservation_prefill_guest";
export const PREFILL_PHONE_KEY = "sipply_reservation_prefill_phone";

export function prefillReservationForCustomer(customer: Pick<Customer, "name" | "phone">) {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(PREFILL_GUEST_KEY, customer.name);
  if (customer.phone) {
    sessionStorage.setItem(PREFILL_PHONE_KEY, customer.phone);
  }
}

export function tagVariant(tag: CustomerTag) {
  if (tag === "VIP") return "default" as const;
  if (tag === "Nuevo") return "secondary" as const;
  return "outline" as const;
}

export function avatarClassForTag(tag: CustomerTag): string {
  if (tag === "VIP") return "bg-amber-500/20 text-amber-700 ring-amber-500/30 dark:text-amber-300";
  if (tag === "Nuevo") return "bg-emerald-500/20 text-emerald-700 ring-emerald-500/30 dark:text-emerald-300";
  return "bg-sky-500/20 text-sky-700 ring-sky-500/30 dark:text-sky-300";
}

export function customerInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function formatRelativeLastVisit(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (days <= 0) return "hoy";
  if (days === 1) return "hace 1 día";
  return `hace ${days} días`;
}

export function formatBirthday(iso: string): string {
  const d = new Date(iso + "T12:00:00");
  return new Intl.DateTimeFormat("es", { day: "numeric", month: "long" }).format(d);
}

export function isNewThisMonth(customer: Customer): boolean {
  if (customer.tag === "Nuevo") return true;
  const created = new Date(customer.createdAt);
  const now = new Date();
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  return created >= thirtyDaysAgo;
}

export const INITIAL_CUSTOMERS: Customer[] = [
  {
    id: "1",
    name: "María López",
    phone: "+1 809 612 3456",
    email: "maria@email.com",
    visits: 24,
    lastVisit: "12 May 2026",
    lastVisitIso: "2026-05-12",
    tag: "VIP",
    favoriteTable: "Mesa 4 — ventana",
    allergies: "Sin gluten",
    notes: "Prefiere café con leche de avena.",
    pastReservations: [
      { date: "12 May", detail: "Cena · 2 pax · Mesa 4", partySize: 2 },
      { date: "28 Abr", detail: "Brunch · 3 pax · Terraza", partySize: 3 },
    ],
    birthday: "1990-03-15",
    preferenceTags: ["Sin gluten", "Ventana"],
    estimatedSpend: 1240,
    createdAt: "2024-01-10",
  },
  {
    id: "2",
    name: "Carlos Ruiz",
    phone: "+1 809 698 1112",
    email: "carlos.r@email.com",
    visits: 11,
    lastVisit: "10 May 2026",
    lastVisitIso: "2026-05-10",
    tag: "Regular",
    favoriteTable: "Mesa 12",
    allergies: "Ninguna",
    notes: "Suele pedir menú del día.",
    pastReservations: [{ date: "10 May", detail: "Comida · 4 pax", partySize: 4 }],
    preferenceTags: ["Mesa tranquila"],
    estimatedSpend: 580,
    createdAt: "2025-06-01",
  },
  {
    id: "3",
    name: "Ana Martínez",
    phone: "+1 809 677 8889",
    email: "ana.m@email.com",
    visits: 3,
    lastVisit: "05 May 2026",
    lastVisitIso: "2026-05-05",
    tag: "Nuevo",
    favoriteTable: "Barra",
    allergies: "Frutos secos",
    notes: "Primera visita muy positiva.",
    pastReservations: [{ date: "05 May", detail: "Cena · 2 pax", partySize: 2 }],
    preferenceTags: ["Ventana"],
    estimatedSpend: 95,
    createdAt: "2026-04-20",
  },
  {
    id: "4",
    name: "Grupo TechMeet",
    phone: "+1 809 600 0001",
    email: "events@techmeet.io",
    visits: 6,
    lastVisit: "18 May 2026",
    lastVisitIso: "2026-05-18",
    tag: "VIP",
    favoriteTable: "Terraza B",
    allergies: "—",
    notes: "Reservas recurrentes los jueves.",
    pastReservations: [{ date: "18 May", detail: "Evento · 8 pax", partySize: 8 }],
    preferenceTags: ["Cumpleañero frecuente"],
    estimatedSpend: 2100,
    createdAt: "2025-03-15",
  },
  {
    id: "5",
    name: "Jorge Prieto",
    phone: "+1 809 611 2223",
    email: "jorge@email.com",
    visits: 18,
    lastVisit: "15 May 2026",
    lastVisitIso: "2026-05-15",
    tag: "Regular",
    favoriteTable: "Mesa 7",
    allergies: "Lactosa",
    notes: "",
    pastReservations: [{ date: "15 May", detail: "Cena · 2 pax", partySize: 2 }],
    preferenceTags: [],
    estimatedSpend: 720,
    createdAt: "2024-08-01",
  },
  {
    id: "6",
    name: "Laura Sánchez",
    phone: "+1 809 655 4445",
    email: "laura.s@email.com",
    visits: 2,
    lastVisit: "01 May 2026",
    lastVisitIso: "2026-05-01",
    tag: "Nuevo",
    favoriteTable: "Mesa 2",
    allergies: "—",
    notes: "Recomendó el local en redes.",
    pastReservations: [],
    preferenceTags: ["Mesa tranquila"],
    estimatedSpend: 110,
    createdAt: "2026-04-28",
  },
  {
    id: "7",
    name: "Miguel Torres",
    phone: "+1 809 699 7778",
    email: "miguel@email.com",
    visits: 31,
    lastVisit: "17 May 2026",
    lastVisitIso: "2026-05-17",
    tag: "VIP",
    favoriteTable: "Mesa 1",
    allergies: "—",
    notes: "Cliente desde 2023.",
    pastReservations: [
      { date: "17 May", detail: "Desayuno · 2 pax", partySize: 2 },
      { date: "03 May", detail: "Cena · 2 pax", partySize: 2 },
    ],
    birthday: "1985-11-22",
    preferenceTags: ["Ventana", "Cumpleañero frecuente"],
    estimatedSpend: 1890,
    createdAt: "2023-05-01",
  },
  {
    id: "8",
    name: "Elena Vidal",
    phone: "+1 809 644 3332",
    email: "elena@email.com",
    visits: 9,
    lastVisit: "14 May 2026",
    lastVisitIso: "2026-05-14",
    tag: "Regular",
    favoriteTable: "Mesa 9",
    allergies: "Marisco",
    notes: "Celebró cumpleaños en abril.",
    pastReservations: [{ date: "14 May", detail: "Comida · 3 pax", partySize: 3 }],
    preferenceTags: ["Sin marisco"],
    estimatedSpend: 430,
    createdAt: "2025-01-20",
  },
];
