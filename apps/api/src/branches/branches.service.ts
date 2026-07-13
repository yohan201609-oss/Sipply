import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { mergeBranchSettings } from "../workspace/workspace.types";
import { PrismaService } from "../prisma/prisma.service";
import type { CreateBranchDto } from "./dto/create-branch.dto";
import type { UpdateBranchDto } from "./dto/update-branch.dto";

@Injectable()
export class BranchesService {
  constructor(private readonly prisma: PrismaService) {}

  private branchSelect = {
    id: true,
    name: true,
    address: true,
    timezone: true,
    phone: true,
    settings: true,
  } satisfies Prisma.BranchSelect;

  list(tenantId: string) {
    return this.prisma.branch.findMany({
      where: { tenantId, isActive: true },
      orderBy: { name: "asc" },
      select: this.branchSelect,
    });
  }

  create(tenantId: string, dto: CreateBranchDto) {
    return this.prisma.$transaction(async (tx) => {
      const b = await tx.branch.create({
        data: {
          tenantId,
          name: dto.name.trim(),
          address: dto.address?.trim() || null,
          phone: dto.phone?.trim() || null,
          timezone: dto.timezone?.trim() || "UTC",
        },
        select: this.branchSelect,
      });
      await tx.diningTable.createMany({
        data: [
          { branchId: b.id, name: "Mesa 1", number: 1, capacity: 2, sortOrder: 0 },
          { branchId: b.id, name: "Mesa 2", number: 2, capacity: 4, sortOrder: 1 },
          { branchId: b.id, name: "Mesa 3", number: 3, capacity: 4, sortOrder: 2 },
          { branchId: b.id, name: "Terraza", number: 4, capacity: 6, sortOrder: 3, zone: "Terraza" },
        ],
      });
      return b;
    });
  }

  async update(branchId: string, tenantId: string, dto: UpdateBranchDto) {
    const current = await this.prisma.branch.findFirst({
      where: { id: branchId, tenantId, isActive: true },
      select: { id: true, settings: true },
    });
    if (!current) {
      throw new NotFoundException("Sucursal no encontrada.");
    }

    const data: Prisma.BranchUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name.trim();
    if (dto.address !== undefined) {
      data.address = dto.address === "" || dto.address === null ? null : dto.address.trim();
    }
    if (dto.phone !== undefined) {
      data.phone = dto.phone === "" || dto.phone === null ? null : dto.phone.trim();
    }
    if (dto.timezone !== undefined) data.timezone = dto.timezone.trim();
    if (dto.settings !== undefined) {
      data.settings = mergeBranchSettings(current.settings, dto.settings) as Prisma.InputJsonValue;
    }

    return this.prisma.branch.update({
      where: { id: branchId },
      data,
      select: this.branchSelect,
    });
  }

  async assertBranchInTenant(branchId: string, tenantId: string) {
    const b = await this.prisma.branch.findFirst({
      where: { id: branchId, tenantId, isActive: true },
      select: { id: true },
    });
    return b !== null;
  }

  async listDiningTables(branchId: string, tenantId: string) {
    const ok = await this.assertBranchInTenant(branchId, tenantId);
    if (!ok) {
      throw new ForbiddenException("La sucursal no pertenece a este workspace.");
    }
    return this.prisma.diningTable.findMany({
      where: { branchId, isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, capacity: true, zone: true },
    });
  }
}
