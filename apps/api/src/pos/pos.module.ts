import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { BranchesModule } from "../branches/branches.module";
import { RealtimeModule } from "../realtime/realtime.module";
import { PosCatalogController } from "./catalog.controller";
import { PosCatalogService } from "./catalog.service";
import { PosOrdersController } from "./orders.controller";
import { PosOrdersService } from "./orders.service";
import { PosShiftsController } from "./shifts.controller";
import { PosShiftsService } from "./shifts.service";
import { PosTablesController } from "./tables.controller";
import { PosTablesService } from "./tables.service";
import { RolesGuard } from "./guards/roles.guard";

@Module({
  imports: [AuthModule, BranchesModule, RealtimeModule],
  controllers: [
    PosOrdersController,
    PosTablesController,
    PosShiftsController,
    PosCatalogController,
  ],
  providers: [
    PosOrdersService,
    PosTablesService,
    PosShiftsService,
    PosCatalogService,
    RolesGuard,
  ],
})
export class PosModule {}
