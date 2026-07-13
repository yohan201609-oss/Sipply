export function toDatetimeLocalValue(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromDatetimeLocalToIso(value: string): string {
  return new Date(value).toISOString();
}

export function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function sameLocalDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function formatDateLabel(date: Date, locale = "es"): string {
  const today = startOfDay(new Date());
  const target = startOfDay(date);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const short = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" }).format(date);

  if (sameLocalDay(target, today)) return `Hoy, ${short}`;
  if (sameLocalDay(target, tomorrow)) return `Mañana, ${short}`;

  const weekday = new Intl.DateTimeFormat(locale, { weekday: "long" }).format(date);
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)}, ${short}`;
}

export function buildTimeSlots(
  openHour: number,
  closeHour: number,
  intervalMinutes: number,
): string[] {
  const slots: string[] = [];
  let minutes = openHour * 60;
  const end = closeHour * 60;
  while (minutes <= end) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    slots.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
    minutes += intervalMinutes;
  }
  return slots;
}

export function combineDateAndTime(date: Date, time: string): Date {
  const [h, m] = time.split(":").map(Number);
  const result = new Date(date);
  result.setHours(h, m, 0, 0);
  return result;
}

export function addMinutesToDate(date: Date, minutes: number): Date {
  const result = new Date(date);
  result.setMinutes(result.getMinutes() + minutes);
  return result;
}

export function startOfWeekMonday(ref: Date): Date {
  const d = new Date(ref);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export function weekRangeFromOffset(weekOffset: number): { fromIso: string; toIso: string; monday: Date } {
  const shifted = new Date();
  shifted.setDate(shifted.getDate() + weekOffset * 7);
  const monday = startOfWeekMonday(shifted);
  const sunday = addDays(monday, 6);
  sunday.setHours(23, 59, 59, 999);
  return { fromIso: monday.toISOString(), toIso: sunday.toISOString(), monday };
}
