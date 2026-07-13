import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AuthModule } from "./auth/auth.module";
import { BranchesModule } from "./branches/branches.module";
import { resolveEnvFilePaths } from "./config/env-paths";
import { HealthModule } from "./health/health.module";
import { PrismaModule } from "./prisma/prisma.module";
import { RealtimeModule } from "./realtime/realtime.module";
import { PosModule } from "./pos/pos.module";
import { ReservationsModule } from "./reservations/reservations.module";
import { WorkspaceModule } from "./workspace/workspace.module";

const envFilePath = resolveEnvFilePaths();

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      ...(envFilePath.length > 0 ? { envFilePath } : {}),
    }),
    PrismaModule,
    AuthModule,
    BranchesModule,
    ReservationsModule,
    WorkspaceModule,
    PosModule,
    HealthModule,
    RealtimeModule,
  ],
})
export class AppModule {}
