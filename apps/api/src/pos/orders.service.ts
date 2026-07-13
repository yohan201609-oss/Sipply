import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  InventoryMovementType,
  OrderStatus,
  OrderType,
  PosItemStatus,
  Prisma,
  TableStatus,
} from "@prisma/client";
import { BranchesService } from "../branches/branches.service";
import { PrismaService } from "../prisma/prisma.service";
import { RealtimeGateway } from "../realtime/realtime.gateway";
import type { CreateOrderDto } from "./dto/create-order.dto";
import type { ListOrdersQueryDto } from "./dto/list-orders.query.dto";
import type { PayOrderDto } from "./dto/pay-order.dto";
import type { UpdateOrderItemsDto } from "./dto/update-order-items.dto";
import {
  centsToDecimal,
  DEFAULT_TAX_RATE,
  recalcOrderTotals,
  serializeOrder,
  toDecimal,
} from "./pos.utils";

const ACTIVE_STATUSES: OrderStatus[] = [
  OrderStatus.OPEN,
  OrderStatus.IN_PROGRESS,
  OrderStatus.READY,
];

const orderInclude = {
  items: { orderBy: { id: "asc" as const } },
  payments: { orderBy: { paidAt: "asc" as const } },
  diningTable: { select: { id: true, number: true, name: true } },
  staff: { select: { id: true, name: true } },
} satisfies Prisma.OrderInclude;

@Injectable()
export class PosOrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly branches: BranchesService,
    private readonly realtime: RealtimeGateway,
  ) {}

  private async taxRateForBranch(branchId: string): Promise<number> {
    const branch = await this.prisma.branch.findUnique({
      where: { id: branchId },
      select: { settings: true },
    });
    const settings = branch?.settings as { taxRate?: number } | null;
    return typeof settings?.taxRate === "number" ? settings.taxRate : DEFAULT_TAX_RATE;
  }

  private async loadProducts(tenantId: string, productIds: string[]) {
    const uniqueIds = [...new Set(productIds.filter(Boolean))];
    if (uniqueIds.length === 0) return [];

    const products = await this.prisma.product.findMany({
      where: { tenantId, id: { in: uniqueIds }, isActive: true },
    });
    if (products.length !== uniqueIds.length) {
      throw new BadRequestException(
        "Uno o más productos no son válidos. Recarga el catálogo (puede haber cambiado de sucursal).",
      );
    }
    return products;
  }

  private buildItemRows(
    items: { productId: string; quantity: number; notes?: string }[],
    products: { id: string; name: string; priceCents: number }[],
  ) {
    const byId = new Map(products.map((p) => [p.id, p]));
    return items.map((item) => {
      const p = byId.get(item.productId)!;
      return {
        productId: p.id,
        name: p.name,
        price: centsToDecimal(p.priceCents),
        quantity: item.quantity,
        notes: item.notes?.trim() || null,
        status: PosItemStatus.PENDING,
      };
    });
  }

  async list(tenantId: string, staffId: string, query: ListOrdersQueryDto) {
    const branchOk = await this.branches.assertBranchInTenant(query.branchId, tenantId);
    if (!branchOk) throw new ForbiddenException("Sucursal no válida.");

    const shift = await this.prisma.cashShift.findFirst({
      where: { tenantId, branchId: query.branchId, staffId, status: "OPEN" },
      select: { openedAt: true },
    });

    const orders = await this.prisma.order.findMany({
      where: {
        tenantId,
        branchId: query.branchId,
        ...(query.tableId ? { diningTableId: query.tableId } : {}),
        ...(query.status
          ? { status: query.status }
          : { status: { in: ACTIVE_STATUSES } }),
        ...(shift ? { openedAt: { gte: shift.openedAt } } : {}),
      },
      include: orderInclude,
      orderBy: { openedAt: "desc" },
    });

    return orders.map((o) => serializeOrder(o));
  }

  async create(tenantId: string, staffId: string, dto: CreateOrderDto) {
    const branchOk = await this.branches.assertBranchInTenant(dto.branchId, tenantId);
    if (!branchOk) throw new ForbiddenException("Sucursal no válida.");

    if (dto.type === OrderType.DINE_IN && !dto.tableId) {
      throw new BadRequestException("DINE_IN requiere mesa.");
    }

    if (dto.tableId) {
      const table = await this.prisma.diningTable.findFirst({
        where: { id: dto.tableId, branchId: dto.branchId, isActive: true },
      });
      if (!table) throw new BadRequestException("Mesa no válida.");
      if (table.status === TableStatus.OCCUPIED) {
        const existing = await this.prisma.order.findFirst({
          where: {
            diningTableId: dto.tableId,
            status: { in: ACTIVE_STATUSES },
          },
        });
        if (existing) {
          throw new BadRequestException("La mesa ya tiene una orden activa.");
        }
      }
    }

    const lineItems = dto.items ?? [];
    const products =
      lineItems.length > 0
        ? await this.loadProducts(
            tenantId,
            lineItems.map((i) => i.productId),
          )
        : [];
    const itemRows = lineItems.length > 0 ? this.buildItemRows(lineItems, products) : [];
    const taxRate = await this.taxRateForBranch(dto.branchId);
    const totals = recalcOrderTotals(itemRows, new Prisma.Decimal(0), taxRate);

    const order = await this.prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          tenantId,
          branchId: dto.branchId,
          diningTableId: dto.tableId ?? null,
          staffId,
          type: dto.type,
          notes: dto.notes?.trim() || null,
          subtotal: totals.subtotal,
          tax: totals.tax,
          discount: new Prisma.Decimal(0),
          total: totals.total,
          status: OrderStatus.OPEN,
          items: { create: itemRows },
        },
        include: orderInclude,
      });

      if (dto.tableId) {
        await tx.diningTable.update({
          where: { id: dto.tableId },
          data: { status: TableStatus.OCCUPIED },
        });
      }

      return created;
    });

    this.emitOrderUpdated(tenantId, order);
    if (dto.tableId) {
      await this.emitTableUpdated(tenantId, dto.tableId);
    }

    return serializeOrder(order);
  }

  async getById(tenantId: string, id: string) {
    const order = await this.prisma.order.findFirst({
      where: { id, tenantId },
      include: orderInclude,
    });
    if (!order) throw new NotFoundException("Orden no encontrada.");
    return serializeOrder(order);
  }

  async updateItems(tenantId: string, id: string, dto: UpdateOrderItemsDto) {
    const order = await this.prisma.order.findFirst({
      where: { id, tenantId },
      include: { items: true },
    });
    if (!order) throw new NotFoundException("Orden no encontrada.");
    if (!ACTIVE_STATUSES.includes(order.status)) {
      throw new BadRequestException("Solo se pueden editar órdenes abiertas.");
    }

    const removeIds = dto.removeIds ?? [];
    const upsert = dto.items.filter((i) => i.quantity > 0);
    const productIds = upsert.map((i) => i.productId);
    const products = await this.loadProducts(tenantId, productIds);
    const taxRate = await this.taxRateForBranch(order.branchId);
    const discount =
      dto.discount !== undefined ? toDecimal(dto.discount) : order.discount;

    const updated = await this.prisma.$transaction(async (tx) => {
      if (removeIds.length) {
        await tx.orderItem.deleteMany({
          where: { orderId: id, id: { in: removeIds } },
        });
      }

      for (const row of upsert) {
        const product = products.find((p) => p.id === row.productId)!;
        const price = centsToDecimal(product.priceCents);
        if (row.id?.trim()) {
          await tx.orderItem.update({
            where: { id: row.id, orderId: id },
            data: {
              productId: product.id,
              name: product.name,
              price,
              quantity: row.quantity,
              notes: row.notes?.trim() || null,
            },
          });
        } else {
          await tx.orderItem.create({
            data: {
              orderId: id,
              productId: product.id,
              name: product.name,
              price,
              quantity: row.quantity,
              notes: row.notes?.trim() || null,
            },
          });
        }
      }

      const items = await tx.orderItem.findMany({ where: { orderId: id } });
      const totals = recalcOrderTotals(items, discount, taxRate);

      return tx.order.update({
        where: { id },
        data: {
          subtotal: totals.subtotal,
          tax: totals.tax,
          discount,
          total: totals.total,
        },
        include: orderInclude,
      });
    });

    this.emitOrderUpdated(tenantId, updated);
    return serializeOrder(updated);
  }

  async updateStatus(tenantId: string, id: string, status: OrderStatus) {
    const order = await this.prisma.order.findFirst({ where: { id, tenantId } });
    if (!order) throw new NotFoundException("Orden no encontrada.");

    const updated = await this.prisma.order.update({
      where: { id },
      data: { status },
      include: orderInclude,
    });

    if (status === OrderStatus.IN_PROGRESS) {
      await this.prisma.orderItem.updateMany({
        where: { orderId: id, status: PosItemStatus.PENDING },
        data: { status: PosItemStatus.PREPARING },
      });
    }

    const full = await this.getById(tenantId, id);
    this.emitOrderUpdated(tenantId, updated);
    return full;
  }

  async pay(tenantId: string, staffId: string, id: string, dto: PayOrderDto) {
    const order = await this.prisma.order.findFirst({
      where: { id, tenantId },
      include: { items: true, payments: true },
    });
    if (!order) throw new NotFoundException("Orden no encontrada.");
    if (order.status === OrderStatus.CLOSED || order.status === OrderStatus.CANCELLED) {
      throw new BadRequestException("La orden ya está cerrada o cancelada.");
    }

    const amount = toDecimal(dto.amount);
    const paidSoFar = order.payments.reduce((s, p) => s.add(p.amount), new Prisma.Decimal(0));
    const newPaid = paidSoFar.add(amount);

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.payment.create({
        data: {
          orderId: id,
          method: dto.method,
          amount,
          reference: dto.reference?.trim() || null,
        },
      });

      if (newPaid.gte(order.total)) {
        await this.deductInventory(tx, order.branchId, order.items, staffId);

        if (order.diningTableId) {
          await tx.diningTable.update({
            where: { id: order.diningTableId },
            data: { status: TableStatus.AVAILABLE },
          });
        }

        return tx.order.update({
          where: { id },
          data: {
            status: OrderStatus.CLOSED,
            closedAt: new Date(),
          },
          include: orderInclude,
        });
      }

      return tx.order.findUniqueOrThrow({
        where: { id },
        include: orderInclude,
      });
    });

    this.emitOrderUpdated(tenantId, updated);
    if (order.diningTableId) {
      await this.emitTableUpdated(tenantId, order.diningTableId);
    }

    return serializeOrder(updated);
  }

  async cancel(tenantId: string, id: string) {
    const order = await this.prisma.order.findFirst({ where: { id, tenantId } });
    if (!order) throw new NotFoundException("Orden no encontrada.");

    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.order.update({
        where: { id },
        data: { status: OrderStatus.CANCELLED, closedAt: new Date() },
        include: orderInclude,
      });

      if (order.diningTableId) {
        await tx.diningTable.update({
          where: { id: order.diningTableId },
          data: { status: TableStatus.AVAILABLE },
        });
      }

      return result;
    });

    this.emitOrderUpdated(tenantId, updated);
    if (order.diningTableId) {
      await this.emitTableUpdated(tenantId, order.diningTableId);
    }

    return serializeOrder(updated);
  }

  private async deductInventory(
    tx: Prisma.TransactionClient,
    branchId: string,
    items: { productId: string; quantity: number }[],
    staffId: string,
  ) {
    for (const line of items) {
      const links = await tx.productIngredient.findMany({
        where: { productId: line.productId },
      });
      for (const link of links) {
        const qty = link.quantity.mul(line.quantity);
        const stock = await tx.inventoryStock.findUnique({
          where: { branchId_ingredientId: { branchId, ingredientId: link.ingredientId } },
        });
        if (stock) {
          const next = stock.quantity.sub(qty);
          await tx.inventoryStock.update({
            where: { id: stock.id },
            data: { quantity: Prisma.Decimal.max(next, new Prisma.Decimal(0)) },
          });
        }
        await tx.inventoryMovement.create({
          data: {
            branchId,
            ingredientId: link.ingredientId,
            type: InventoryMovementType.SALE_CONSUMPTION,
            quantity: qty,
            reason: "POS venta",
            referenceId: line.productId,
            createdById: staffId,
          },
        });
      }
    }
  }

  private emitOrderUpdated(
    tenantId: string,
    order: { id: string; branchId: string; diningTableId: string | null; status: string },
  ) {
    this.realtime.emitToTenant(tenantId, "order.updated", {
      orderId: order.id,
      branchId: order.branchId,
      tableId: order.diningTableId,
      status: order.status,
    });
  }

  private async emitTableUpdated(tenantId: string, tableId: string) {
    const table = await this.prisma.diningTable.findUnique({
      where: { id: tableId },
      select: {
        id: true,
        branchId: true,
        name: true,
        number: true,
        capacity: true,
        status: true,
        zone: true,
      },
    });
    if (table) {
      this.realtime.emitToTenant(tenantId, "table.updated", { tableId: table.id, branchId: table.branchId, status: table.status });
    }
  }
}
