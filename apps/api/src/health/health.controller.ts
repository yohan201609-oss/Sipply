import { Controller, Get } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { PrismaService } from "../prisma/prisma.service";

@ApiTags("health")
@Controller("health")
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: "Estado del servicio y conexión a base de datos" })
  async check() {
    await this.prisma.$queryRaw`SELECT 1`;
    return {
      ok: true,
      service: "sipply-api",
      timestamp: new Date().toISOString(),
    };
  }
}
