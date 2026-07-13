import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { OrderStatus, PaymentMethod, Prisma, ShiftStatus } from "@prisma/client";
import { BranchesService } from "../branches/branches.service";
import { PrismaService } from "../prisma/prisma.service";
import type { CloseShiftDto } from "./dto/close-shift.dto";
import type { OpenShiftDto } from "./dto/open-shift.dto";
import { decimalToNumber, toDecimal } from "./pos.utils";

@Injectable()
export class PosShiftsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly branches: BranchesService,
  ) {}

  async getCurrent(tenantId: string, staffId: string, branchId: string) {
    const branchOk = await this.branches.assertBranchInTenant(branchId, tenantId);
    if (!branchOk) throw new ForbiddenException("Sucursal no válida.");

    const shift = await this.prisma.cashShift.findFirst({
      where: { tenantId, branchId, staffId, status: ShiftStatus.OPEN },
      orderBy: { openedAt: "desc" },
    });

    if (!shift) return null;

    return {
      id: shift.id,
      branchId: shift.branchId,
      openedAt: shift.openedAt,
      openAmount: decimalToNumber(shift.openAmount),
      status: shift.status,
    };
  }

  async open(tenantId: string, staffId: string, dto: OpenShiftDto) {
    const branchOk = await this.branches.assertBranchInTenant(dto.branchId, tenantId);
    if (!branchOk) throw new ForbiddenException("Sucursal no válida.");

    const existing = await this.prisma.cashShift.findFirst({
      where: { tenantId, branchId: dto.branchId, staffId, status: ShiftStatus.OPEN },
    });
    if (existing) {
      throw new BadRequestException("Ya tienes un turno abierto en esta sucursal.");
    }

    const shift = await this.prisma.cashShift.create({
      data: {
        tenantId,
        branchId: dto.branchId,
        staffId,
        openAmount: toDecimal(dto.openAmount),
      },
    });

    return {
      id: shift.id,
      branchId: shift.branchId,
      openedAt: shift.openedAt,
      openAmount: decimalToNumber(shift.openAmount),
      status: shift.status,
    };
  }

  async close(tenantId: string, staffId: string, dto: CloseShiftDto) {
    const shift = await this.prisma.cashShift.findFirst({
      where: { tenantId, staffId, status: ShiftStatus.OPEN },
      orderBy: { openedAt: "desc" },
    });
    if (!shift) throw new NotFoundException("No hay turno abierto.");

    const summary = await this.buildSummary(tenantId, shift.id, shift.branchId, shift.openedAt, shift.openAmount);
    const closeAmount = toDecimal(dto.closeAmount);
    const difference = closeAmount.sub(summary.expectedCash);

    const updated = await this.prisma.cashShift.update({
      where: { id: shift.id },
      data: {
        status: ShiftStatus.CLOSED,
        closedAt: new Date(),
        closeAmount,
        expectedAmount: summary.expectedCash,
        difference,
        notes: dto.notes?.trim() || null,
      },
    });

    return {
      shift: {
        id: updated.id,
        closedAt: updated.closedAt,
        closeAmount: decimalToNumber(updated.closeAmount!),
        expectedAmount: decimalToNumber(updated.expectedAmount!),
        difference: decimalToNumber(updated.difference!),
        notes: updated.notes,
      },
      summary,
    };
  }

  async getSummary(tenantId: string, shiftId: string) {
    const shift = await this.prisma.cashShift.findFirst({
      where: { id: shiftId, tenantId },
    });
    if (!shift) throw new NotFoundException("Turno no encontrado.");

    return this.buildSummary(
      tenantId,
      shift.id,
      shift.branchId,
      shift.openedAt,
      shift.openAmount,
      shift.closedAt ?? undefined,
    );
  }

  private async buildSummary(
    tenantId: string,
    shiftId: string,
    branchId: string,
    openedAt: Date,
    openAmount: Prisma.Decimal,
    closedAt?: Date,
  ) {
    const orders = await this.prisma.order.findMany({
      where: {
        tenantId,
        branchId,
        status: OrderStatus.CLOSED,
        closedAt: { gte: openedAt, ...(closedAt ? { lte: closedAt } : {}) },
      },
      include: { payments: true },
    });

    const byMethod: Record<string, number> = {};
    let cashSales = new Prisma.Decimal(0);
    let totalSales = new Prisma.Decimal(0);

    for (const order of orders) {
      totalSales = totalSales.add(order.total);
      for (const payment of order.payments) {
        const key = payment.method;
        byMethod[key] = (byMethod[key] ?? 0) + decimalToNumber(payment.amount);
        if (payment.method === PaymentMethod.CASH) {
          cashSales = cashSales.add(payment.amount);
        }
      }
    }

    const expectedCash = openAmount.add(cashSales);

    return {
      shiftId,
      orderCount: orders.length,
      totalSales: decimalToNumber(totalSales),
      byMethod,
      cashSales: decimalToNumber(cashSales),
      openAmount: decimalToNumber(openAmount),
      expectedCash: decimalToNumber(expectedCash),
    };
  }
}
