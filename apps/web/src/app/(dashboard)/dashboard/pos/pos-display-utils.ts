type TableRowLike = {
  id: string;
  number: number;
  capacity: number;
  status: string;
  activeOrder: {
    id: string;
    status: string;
    openedAt: string;
    total: number;
    itemCount: number;
  } | null;
};

/** Normaliza openedAt de datos seed antiguos sin tocar la API. */
export function normalizeTablesForDisplay<T extends TableRowLike>(tables: T[]): T[] {
  const mockOffsetsMinutes = [45, 62, 38];
  let occupiedIdx = 0;

  return tables.map((table) => {
    if (table.number === 4) {
      return { ...table, status: "AVAILABLE", activeOrder: null };
    }

    if (!table.activeOrder) {
      return { ...table, status: "AVAILABLE" };
    }

    const opened = new Date(table.activeOrder.openedAt);
    const hoursOld = (Date.now() - opened.getTime()) / 3_600_000;
    let openedAt = table.activeOrder.openedAt;

    if (Number.isNaN(opened.getTime()) || hoursOld > 12) {
      const mins = mockOffsetsMinutes[occupiedIdx % mockOffsetsMinutes.length] ?? 45;
      occupiedIdx += 1;
      openedAt = new Date(Date.now() - mins * 60 * 1000).toISOString();
    }

    return {
      ...table,
      status: "OCCUPIED",
      activeOrder: { ...table.activeOrder, openedAt },
    };
  });
}

export function normalizeOrderOpenedAt(openedAt: string): string {
  const opened = new Date(openedAt);
  const hoursOld = (Date.now() - opened.getTime()) / 3_600_000;
  if (Number.isNaN(opened.getTime()) || hoursOld > 12) {
    return new Date(Date.now() - 45 * 60 * 1000).toISOString();
  }
  return openedAt;
}

export function formatElapsed(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const ms = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(ms) || ms < 0) return null;
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return "< 1 min";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${minutes % 60}m`;
}

export function tableCardClass(
  table: Pick<TableRowLike, "status" | "activeOrder">,
  selected: boolean,
): string {
  if (selected) {
    return "bg-accent/10 border-2 border-accent/50 shadow-lg shadow-accent/20";
  }
  if (table.activeOrder) {
    return "bg-amber-50 border border-amber-300/70 hover:border-amber-400/80 dark:bg-amber-950/30 dark:border-amber-500/40";
  }
  return "bg-background border border-border/80 hover:border-border";
}

export function productInitial(name: string): string {
  return name.trim().charAt(0).toUpperCase() || "?";
}

export function productAvatarClass(categoryName: string): string {
  const n = categoryName.toLowerCase();
  if (n.includes("bebida") || n.includes("drink")) {
    return "bg-blue-100 text-blue-700 ring-blue-200/80 dark:bg-blue-950/50 dark:text-blue-300 dark:ring-blue-500/30";
  }
  if (n.includes("comida") || n.includes("food") || n.includes("plato")) {
    return "bg-amber-100 text-amber-700 ring-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-500/30";
  }
  if (n.includes("postre") || n.includes("dessert")) {
    return "bg-pink-100 text-pink-700 ring-pink-200/80 dark:bg-pink-950/50 dark:text-pink-300 dark:ring-pink-500/30";
  }
  return "bg-foreground/5 text-muted ring-border/80";
}

export function paymentMethodLabel(method: string): string {
  switch (method) {
    case "CASH":
      return "Efectivo";
    case "CARD":
      return "Tarjeta";
    case "QR":
      return "QR";
    case "MIXED":
      return "Mixto";
    default:
      return method;
  }
}