import { Body, Controller, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { MemberRole } from "@prisma/client";
import { ActiveTenantId } from "../auth/decorators/active-context.decorator";
import { ActiveTenantGuard } from "../auth/guards/active-tenant.guard";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { Roles, RolesGuard } from "../pos/guards/roles.guard";
import { BranchesService } from "./branches.service";
import { CreateBranchDto } from "./dto/create-branch.dto";
import { UpdateBranchDto } from "./dto/update-branch.dto";

@ApiTags("branches")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, ActiveTenantGuard, RolesGuard)
@Controller("branches")
export class BranchesController {
  constructor(private readonly branches: BranchesService) {}

  @Get()
  @ApiOperation({ summary: "Sucursales del workspace activo" })
  list(@ActiveTenantId() tenantId: string) {
    return this.branches.list(tenantId);
  }

  @Get(":branchId/tables")
  @ApiOperation({ summary: "Mesas activas de una sucursal" })
  listTables(@Param("branchId") branchId: string, @ActiveTenantId() tenantId: string) {
    return this.branches.listDiningTables(branchId, tenantId);
  }

  @Post()
  @Roles(MemberRole.OWNER, MemberRole.ADMIN, MemberRole.MANAGER)
  @ApiOperation({ summary: "Crear sucursal" })
  create(@ActiveTenantId() tenantId: string, @Body() dto: CreateBranchDto) {
    return this.branches.create(tenantId, dto);
  }

  @Patch(":branchId")
  @Roles(MemberRole.OWNER, MemberRole.ADMIN, MemberRole.MANAGER)
  @ApiOperation({ summary: "Actualizar sucursal" })
  update(
    @Param("branchId") branchId: string,
    @ActiveTenantId() tenantId: string,
    @Body() dto: UpdateBranchDto,
  ) {
    return this.branches.update(branchId, tenantId, dto);
  }
}
