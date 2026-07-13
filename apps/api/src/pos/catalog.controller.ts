import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ActiveTenantId } from "../auth/decorators/active-context.decorator";
import { ActiveTenantGuard } from "../auth/guards/active-tenant.guard";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { PosCatalogService } from "./catalog.service";

@ApiTags("pos-catalog")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, ActiveTenantGuard)
@Controller("pos/catalog")
export class PosCatalogController {
  constructor(private readonly catalog: PosCatalogService) {}

  @Get()
  @ApiOperation({ summary: "Catálogo POS por categoría" })
  get(@ActiveTenantId() tenantId: string, @Query("branchId") branchId: string) {
    return this.catalog.getCatalog(tenantId, branchId);
  }
}
