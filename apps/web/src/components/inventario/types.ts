export type StockStatus = "OK" | "Bajo" | "Crítico";

export type InventoryItem = {
  id: string;
  product: string;
  category: string;
  stock: number;
  unit: string;
  minimum: number;
  status: StockStatus;
  costPrice?: number;
};

export const DEFAULT_CATEGORIES = [
  "Bebidas",
  "Lácteos",
  "Carnes",
  "Mariscos",
  "Verduras",
  "Panadería",
  "Despensa",
  "Limpieza",
  "Otro",
] as const;

export const DEFAULT_UNITS = ["kg", "g", "L", "ml", "ud", "caja", "bolsa", "docena"] as const;

export const NEW_CATEGORY_VALUE = "__new_category__";
export const NEW_UNIT_VALUE = "__new_unit__";

export const ADJUST_REASONS = [
  { value: "compra", label: "Compra" },
  { value: "merma", label: "Merma" },
  { value: "devolucion", label: "Devolución" },
  { value: "correccion", label: "Corrección" },
  { value: "otro", label: "Otro" },
] as const;

export const STATUS_TOOLTIPS: Record<StockStatus, string> = {
  OK: "Stock sobre el mínimo",
  Bajo: "Cerca del mínimo, considera reabastecer",
  Crítico: "Bajo el mínimo, requiere acción urgente",
};

export type ProductFormData = {
  product: string;
  category: string;
  unit: string;
  stock: number;
  minimum: number;
  costPrice?: number;
};

export type StockAdjustData = {
  type: "in" | "out";
  quantity: number;
  reason: string;
  note?: string;
};

export function computeStockStatus(stock: number, minimum: number): StockStatus {
  if (minimum <= 0) return stock > 0 ? "OK" : "Crítico";
  if (stock >= minimum) return "OK";
  if (stock >= minimum * 0.7) return "Bajo";
  return "Crítico";
}

export function stepForUnit(unit: string): number {
  const u = unit.toLowerCase();
  if (u === "kg" || u === "l") return 0.5;
  if (u === "g" || u === "ml") return 1;
  return 1;
}

export function formatStockAmount(value: number, unit: string): string {
  const step = stepForUnit(unit);
  const formatted = step < 1 ? value.toFixed(1).replace(/\.0$/, "") : String(Math.round(value));
  return `${formatted} ${unit}`;
}

export const INITIAL_MOCK_ITEMS: InventoryItem[] = [
  { id: "1", product: "Café en grano", category: "Bebidas", stock: 12, unit: "kg", minimum: 8, status: "OK", costPrice: 18 },
  { id: "2", product: "Leche entera", category: "Lácteos", stock: 6, unit: "L", minimum: 15, status: "Crítico", costPrice: 1.2 },
  { id: "3", product: "Azúcar moreno", category: "Despensa", stock: 4, unit: "kg", minimum: 5, status: "Bajo", costPrice: 2.5 },
  { id: "4", product: "Pan de masa madre", category: "Panadería", stock: 28, unit: "ud", minimum: 20, status: "OK", costPrice: 3 },
  { id: "5", product: "Mantequilla", category: "Lácteos", stock: 3, unit: "kg", minimum: 4, status: "Bajo", costPrice: 8 },
  { id: "6", product: "Jarabe de vainilla", category: "Bebidas", stock: 2, unit: "L", minimum: 3, status: "Crítico", costPrice: 12 },
  { id: "7", product: "Huevos camperos", category: "Lácteos", stock: 48, unit: "ud", minimum: 36, status: "OK", costPrice: 0.35 },
  { id: "8", product: "Harina 00", category: "Despensa", stock: 10, unit: "kg", minimum: 8, status: "OK", costPrice: 1.1 },
  { id: "9", product: "Tomate cherry", category: "Verduras", stock: 2, unit: "kg", minimum: 5, status: "Crítico", costPrice: 4.5 },
  { id: "10", product: "Aceite de oliva", category: "Despensa", stock: 7, unit: "L", minimum: 4, status: "OK", costPrice: 9 },
];

export function statusVariant(status: StockStatus) {
  if (status === "OK") return "success" as const;
  if (status === "Bajo") return "warning" as const;
  return "destructive" as const;
}
