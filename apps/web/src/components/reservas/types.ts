export type Branch = { id: string; name: string; address: string | null; timezone: string };

export type DiningTable = { id: string; name: string; capacity: number; zone: string | null };

export type ReservationRow = {
  id: string;
  guestName: string;
  guestPhone: string | null;
  partySize: number;
  startsAt: string;
  endsAt: string;
  status: string;
  notes: string | null;
  branch: { id: string; name: string };
  diningTable: { id: string; name: string } | null;
};

export const STATUS_LABEL: Record<string, string> = {
  PENDING: "Pendiente",
  CONFIRMED: "Confirmada",
  SEATED: "En mesa",
  COMPLETED: "Completada",
  CANCELLED: "Cancelada",
  NO_SHOW: "No asistió",
};

export const DURATION_OPTIONS = [
  { value: "60", label: "1 hora" },
  { value: "90", label: "1 hora 30 min" },
  { value: "120", label: "2 horas" },
  { value: "150", label: "2 horas 30 min" },
  { value: "180", label: "3 horas" },
] as const;

/** Horario operativo para slots de reserva (ajustable por sucursal en el futuro). */
export const DEFAULT_OPEN_HOUR = 12;
export const DEFAULT_CLOSE_HOUR = 22;
export const SLOT_INTERVAL_MINUTES = 30;
