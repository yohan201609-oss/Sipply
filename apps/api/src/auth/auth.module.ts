import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { ActiveTenantGuard } from "./guards/active-tenant.guard";
import { JwtAuthGuard } from "./guards/jwt-auth.guard";

@Module({
  imports: [
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const seconds = Number(config.get<string>("JWT_EXPIRES_SECONDS") ?? 7 * 24 * 60 * 60);
        return {
          secret: config.get<string>("JWT_SECRET") ?? "sipply-dev-only-cambiar-en-produccion",
          signOptions: {
            expiresIn: Number.isFinite(seconds) && seconds > 0 ? seconds : 7 * 24 * 60 * 60,
          },
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtAuthGuard, ActiveTenantGuard],
  exports: [AuthService, JwtModule, JwtAuthGuard, ActiveTenantGuard],
})
export class AuthModule {}
