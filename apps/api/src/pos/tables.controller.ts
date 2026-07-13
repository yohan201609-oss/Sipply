import { Body, Controller, Get, Param, Patch, Query, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ActiveTenantId } from "../auth/decorators/active-context.decorator";
import { ActiveTenantGuard } from "../auth/guards/active-tenant.guard";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { UpdateTableStatusDto } from "./dto/update-table-status.dto";
import { PosTablesService } from "./tables.service";

@ApiTags("pos-tables")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, ActiveTenantGuard)
@Controller("pos/tables")
export class PosTablesController {
  constructor(private readonly tables: PosTablesService) {}

  @Get()
  @ApiOperation({ summary: "Mapa de mesas con orden activa" })
  list(@ActiveTenantId() tenantId: string, @Query("branchId") branchId: string) {
    return this.tables.listMap(tenantId, branchId);
  }

  @Patch(":id/status")
  @ApiOperation({ summary: "Actualizar estado de mesa" })
  updateStatus(
    @ActiveTenantId() tenantId: string,
    @Param("id") id: string,
    @Body() dto: UpdateTableStatusDto,
  ) {
    return this.tables.updateStatus(tenantId, id, dto.status);
  }
}
