import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { ReservationStatus } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { BranchesService } from "../branches/branches.service";
import type { CreateReservationDto } from "./dto/create-reservation.dto";
import type { ListReservationsQueryDto } from "./dto/list-reservations.query.dto";

function addDays(base: Date, days: number): Date {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d;
}

/** Inicio del día en la zona horaria del proceso Node (típico en desarrollo = tu PC). */
function startOfLocalDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
}

@Injectable()
export class ReservationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly branches: BranchesService,
  ) {}

  async list(tenantId: string, query: ListReservationsQueryDto) {
    if (query.branchId) {
      const ok = await this.branches.assertBranchInTenant(query.branchId, tenantId);
      if (!ok) {
        throw new ForbiddenException("La sucursal no pertenece a este workspace.");
      }
    }

    const from = query.from ? new Date(query.from) : startOfLocalDay(new Date());
    const to = query.to ? new Date(query.to) : addDays(from, 14);

    if (to.getTime() < from.getTime()) {
      throw new BadRequestException("El rango de fechas no es válido.");
    }

    return this.prisma.reservation.findMany({
      where: {
        tenantId,
        ...(query.branchId ? { branchId: query.branchId } : {}),
        startsAt: { gte: from, lte: to },
      },
      orderBy: { startsAt: "asc" },
      include: {
        branch: { select: { id: true, name: true } },
        diningTable: { select: { id: true, name: true } },
      },
    });
  }

  async create(tenantId: string, dto: CreateReservationDto) {
    const branchOk = await this.branches.assertBranchInTenant(dto.branchId, tenantId);
    if (!branchOk) {
      throw new ForbiddenException("La sucursal no pertenece a este workspace.");
    }

    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);
    if (!(endsAt.getTime() > startsAt.getTime())) {
      throw new BadRequestException("La hora de fin debe ser posterior al inicio.");
    }

    if (dto.diningTableId) {
      const table = await this.prisma.diningTable.findFirst({
        where: { id: dto.diningTableId, branchId: dto.branchId, isActive: true },
        select: { id: true },
      });
      if (!table) {
        throw new BadRequestException("Mesa no válida para esta sucursal.");
      }
    }

    return this.prisma.reservation.create({
      data: {
        tenantId,
        branchId: dto.branchId,
        diningTableId: dto.diningTableId ?? null,
        guestName: dto.guestName.trim(),
        guestPhone: dto.guestPhone?.trim() || null,
        guestEmail: dto.guestEmail?.trim() || null,
        partySize: dto.partySize,
        startsAt,
        endsAt,
        notes: dto.notes?.trim() || null,
        status: ReservationStatus.PENDING,
        source: "dashboard",
      },
      include: {
        branch: { select: { id: true, name: true } },
        diningTable: { select: { id: true, name: true } },
      },
    });
  }

  async updateStatus(id: string, tenantId: string, status: ReservationStatus) {
    const existing = await this.prisma.reservation.findFirst({
      where: { id, tenantId },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException("Reserva no encontrada.");
    }

    return this.prisma.reservation.update({
      where: { id },
      data: { status },
      include: {
        branch: { select: { id: true, name: true } },
        diningTable: { select: { id: true, name: true } },
      },
    });
  }
}
