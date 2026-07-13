import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { OrderStatus, TableStatus } from "@prisma/client";
import { BranchesService } from "../branches/branches.service";
import { PrismaService } from "../prisma/prisma.service";
import { RealtimeGateway } from "../realtime/realtime.gateway";
import { decimalToNumber, serializeTable } from "./pos.utils";

const ACTIVE_STATUSES = [OrderStatus.OPEN, OrderStatus.IN_PROGRESS, OrderStatus.READY];

@Injectable()
export class PosTablesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly branches: BranchesService,
    private readonly realtime: RealtimeGateway,
  ) {}

  async listMap(tenantId: string, branchId: string) {
    const branchOk = await this.branches.assertBranchInTenant(branchId, tenantId);
    if (!branchOk) throw new ForbiddenException("Sucursal no válida.");

    const tables = await this.prisma.diningTable.findMany({
      where: { branchId, isActive: true },
      orderBy: [{ sortOrder: "asc" }, { number: "asc" }],
    });

    const activeOrders = await this.prisma.order.findMany({
      where: {
        tenantId,
        branchId,
        diningTableId: { in: tables.map((t) => t.id) },
        status: { in: ACTIVE_STATUSES },
      },
      include: {
        items: true,
        payments: true,
      },
    });

    const orderByTable = new Map(
      activeOrders.map((o) => [o.diningTableId!, o]),
    );

    return tables.map((table) => {
      const order = orderByTable.get(table.id);
      return {
        ...serializeTable(table),
        activeOrder: order
          ? {
              id: order.id,
              status: order.status,
              openedAt: order.openedAt,
              total: decimalToNumber(order.total),
              itemCount: order.items.reduce((s, i) => s + i.quantity, 0),
            }
          : null,
      };
    });
  }

  async updateStatus(tenantId: string, tableId: string, status: TableStatus) {
    const table = await this.prisma.diningTable.findFirst({
      where: { id: tableId, branch: { tenantId } },
    });
    if (!table) throw new NotFoundException("Mesa no encontrada.");

    const updated = await this.prisma.diningTable.update({
      where: { id: tableId },
      data: { status },
    });

    this.realtime.emitToTenant(tenantId, "table.updated", {
      tableId: updated.id,
      branchId: updated.branchId,
      status: updated.status,
    });

    return serializeTable(updated);
  }
}
