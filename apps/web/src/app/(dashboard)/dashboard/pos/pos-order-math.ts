export const DEFAULT_POS_TAX_RATE = 0.1;

export function inferTaxRate(subtotal: number, tax: number, discount: number): number {
  const base = Math.max(subtotal - discount, 0);
  if (base <= 0) return DEFAULT_POS_TAX_RATE;
  return tax / base;
}

export function estimateOrderTotals(
  items: { price: number; quantity: number }[],
  discount: number,
  taxRate: number = DEFAULT_POS_TAX_RATE,
) {
  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const afterDiscount = Math.max(subtotal - discount, 0);
  const tax = Math.round(afterDiscount * taxRate * 100) / 100;
  const total = Math.round((afterDiscount + tax) * 100) / 100;
  return {
    subtotal: Math.round(subtotal * 100) / 100,
    tax,
    total,
  };
}

export function withLineTotals<T extends { price: number; quantity: number }>(items: T[]) {
  return items.map((i) => ({
    ...i,
    lineTotal: Math.round(i.price * i.quantity * 100) / 100,
  }));
}
