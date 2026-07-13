import { Prisma } from "@prisma/client";

export const DEFAULT_TAX_RATE = 0.1;

export function toDecimal(value: number | string | Prisma.Decimal): Prisma.Decimal {
  return new Prisma.Decimal(value);
}

export function decimalToNumber(value: Prisma.Decimal): number {
  return value.toNumber();
}

export function centsToDecimal(cents: number): Prisma.Decimal {
  return new Prisma.Decimal(cents).div(100);
}

export function recalcOrderTotals(
  items: { price: Prisma.Decimal; quantity: number }[],
  discount: Prisma.Decimal,
  taxRate: number,
): { subtotal: Prisma.Decimal; tax: Prisma.Decimal; total: Prisma.Decimal } {
  const subtotal = items.reduce(
    (sum, line) => sum.add(line.price.mul(line.quantity)),
    new Prisma.Decimal(0),
  );
  const afterDiscount = Prisma.Decimal.max(subtotal.sub(discount), new Prisma.Decimal(0));
  const tax = afterDiscount.mul(taxRate).toDecimalPlaces(2);
  const total = afterDiscount.add(tax).toDecimalPlaces(2);
  return { subtotal: subtotal.toDecimalPlaces(2), tax, total };
}

export function serializeOrder(order: {
  id: string;
  tenantId: string;
  branchId: string;
  diningTableId: string | null;
  customerId: string | null;
  staffId: string;
  status: string;
  type: string;
  notes: string | null;
  subtotal: Prisma.Decimal;
  tax: Prisma.Decimal;
  discount: Prisma.Decimal;
  total: Prisma.Decimal;
  openedAt: Date;
  closedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  items?: Array<{
    id: string;
    productId: string;
    name: string;
    price: Prisma.Decimal;
    quantity: number;
    notes: string | null;
    status: string;
  }>;
  payments?: Array<{
    id: string;
    method: string;
    amount: Prisma.Decimal;
    reference: string | null;
    paidAt: Date;
  }>;
  diningTable?: { id: string; number: number; name: string } | null;
  staff?: { id: string; name: string | null };
}) {
  return {
    ...order,
    tableId: order.diningTableId,
    subtotal: decimalToNumber(order.subtotal),
    tax: decimalToNumber(order.tax),
    discount: decimalToNumber(order.discount),
    total: decimalToNumber(order.total),
    items: order.items?.map((i) => ({
      ...i,
      price: decimalToNumber(i.price),
      lineTotal: decimalToNumber(i.price.mul(i.quantity)),
    })),
    payments: order.payments?.map((p) => ({
      ...p,
      amount: decimalToNumber(p.amount),
    })),
  };
}

export function serializeTable(table: {
  id: string;
  branchId: string;
  name: string;
  number: number;
  capacity: number;
  status: string;
  zone: string | null;
}) {
  return {
    id: table.id,
    branchId: table.branchId,
    number: table.number,
    name: table.name,
    capacity: table.capacity,
    status: table.status,
    zone: table.zone,
  };
}
