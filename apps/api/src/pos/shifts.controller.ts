import { Body, Controller, Get, Param, Post, Query, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ActiveTenantId, CurrentUser } from "../auth/decorators/active-context.decorator";
import { ActiveTenantGuard } from "../auth/guards/active-tenant.guard";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import type { AuthTokenPayload } from "../auth/auth.service";
import { CloseShiftDto } from "./dto/close-shift.dto";
import { OpenShiftDto } from "./dto/open-shift.dto";
import { PosShiftsService } from "./shifts.service";

@ApiTags("pos-shifts")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, ActiveTenantGuard)
@Controller("pos/shifts")
export class PosShiftsController {
  constructor(private readonly shifts: PosShiftsService) {}

  @Get("current")
  @ApiOperation({ summary: "Turno activo del staff" })
  current(
    @ActiveTenantId() tenantId: string,
    @CurrentUser() user: AuthTokenPayload,
    @Query("branchId") branchId: string,
  ) {
    return this.shifts.getCurrent(tenantId, user.sub, branchId);
  }

  @Post("open")
  @ApiOperation({ summary: "Abrir turno de caja" })
  open(
    @ActiveTenantId() tenantId: string,
    @CurrentUser() user: AuthTokenPayload,
    @Body() dto: OpenShiftDto,
  ) {
    return this.shifts.open(tenantId, user.sub, dto);
  }

  @Post("close")
  @ApiOperation({ summary: "Cerrar turno de caja" })
  close(
    @ActiveTenantId() tenantId: string,
    @CurrentUser() user: AuthTokenPayload,
    @Body() dto: CloseShiftDto,
  ) {
    return this.shifts.close(tenantId, user.sub, dto);
  }

  @Get(":id/summary")
  @ApiOperation({ summary: "Resumen del turno" })
  summary(@ActiveTenantId() tenantId: string, @Param("id") id: string) {
    return this.shifts.getSummary(tenantId, id);
  }
}
