import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { MemberRole } from "@prisma/client";
import { ActiveTenantId, CurrentUser } from "../auth/decorators/active-context.decorator";
import { ActiveTenantGuard } from "../auth/guards/active-tenant.guard";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import type { AuthTokenPayload } from "../auth/auth.service";
import { CreateOrderDto } from "./dto/create-order.dto";
import { ListOrdersQueryDto } from "./dto/list-orders.query.dto";
import { PayOrderDto } from "./dto/pay-order.dto";
import { UpdateOrderItemsDto } from "./dto/update-order-items.dto";
import { UpdateOrderStatusDto } from "./dto/update-order-status.dto";
import { Roles, RolesGuard } from "./guards/roles.guard";
import { PosOrdersService } from "./orders.service";

@ApiTags("pos-orders")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, ActiveTenantGuard)
@Controller("pos/orders")
export class PosOrdersController {
  constructor(private readonly orders: PosOrdersService) {}

  @Get()
  @ApiOperation({ summary: "Listar órdenes activas del turno" })
  list(
    @ActiveTenantId() tenantId: string,
    @CurrentUser() user: AuthTokenPayload,
    @Query() query: ListOrdersQueryDto,
  ) {
    return this.orders.list(tenantId, user.sub, query);
  }

  @Post()
  @ApiOperation({ summary: "Crear orden" })
  create(
    @ActiveTenantId() tenantId: string,
    @CurrentUser() user: AuthTokenPayload,
    @Body() dto: CreateOrderDto,
  ) {
    return this.orders.create(tenantId, user.sub, dto);
  }

  @Get(":id")
  @ApiOperation({ summary: "Detalle de orden" })
  getOne(@ActiveTenantId() tenantId: string, @Param("id") id: string) {
    return this.orders.getById(tenantId, id);
  }

  @Patch(":id/items")
  @ApiOperation({ summary: "Agregar o quitar ítems" })
  updateItems(
    @ActiveTenantId() tenantId: string,
    @Param("id") id: string,
    @Body() dto: UpdateOrderItemsDto,
  ) {
    return this.orders.updateItems(tenantId, id, dto);
  }

  @Patch(":id/status")
  @ApiOperation({ summary: "Cambiar estado de la orden" })
  updateStatus(
    @ActiveTenantId() tenantId: string,
    @Param("id") id: string,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.orders.updateStatus(tenantId, id, dto.status);
  }

  @Post(":id/pay")
  @ApiOperation({ summary: "Registrar pago" })
  pay(
    @ActiveTenantId() tenantId: string,
    @CurrentUser() user: AuthTokenPayload,
    @Param("id") id: string,
    @Body() dto: PayOrderDto,
  ) {
    return this.orders.pay(tenantId, user.sub, id, dto);
  }

  @Delete(":id")
  @UseGuards(RolesGuard)
  @Roles(MemberRole.ADMIN, MemberRole.MANAGER, MemberRole.OWNER)
  @ApiOperation({ summary: "Cancelar orden (ADMIN/MANAGER)" })
  cancel(@ActiveTenantId() tenantId: string, @Param("id") id: string) {
    return this.orders.cancel(tenantId, id);
  }
}
