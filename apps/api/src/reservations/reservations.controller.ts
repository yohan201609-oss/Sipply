import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ActiveTenantId } from "../auth/decorators/active-context.decorator";
import { ActiveTenantGuard } from "../auth/guards/active-tenant.guard";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { CreateReservationDto } from "./dto/create-reservation.dto";
import { ListReservationsQueryDto } from "./dto/list-reservations.query.dto";
import { UpdateReservationStatusDto } from "./dto/update-reservation-status.dto";
import { ReservationsService } from "./reservations.service";

@ApiTags("reservations")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, ActiveTenantGuard)
@Controller("reservations")
export class ReservationsController {
  constructor(private readonly reservations: ReservationsService) {}

  @Get()
  @ApiOperation({ summary: "Listar reservas por rango (por defecto hoy + 7 días)" })
  list(@ActiveTenantId() tenantId: string, @Query() query: ListReservationsQueryDto) {
    return this.reservations.list(tenantId, query);
  }

  @Post()
  @ApiOperation({ summary: "Crear reserva" })
  create(@ActiveTenantId() tenantId: string, @Body() dto: CreateReservationDto) {
    return this.reservations.create(tenantId, dto);
  }

  @Patch(":id/status")
  @ApiOperation({ summary: "Actualizar estado de la reserva" })
  updateStatus(
    @Param("id") id: string,
    @ActiveTenantId() tenantId: string,
    @Body() dto: UpdateReservationStatusDto,
  ) {
    return this.reservations.updateStatus(id, tenantId, dto.status);
  }
}
