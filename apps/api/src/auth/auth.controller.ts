import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ActiveTenantId, CurrentUser } from "./decorators/active-context.decorator";
import { ActiveTenantGuard } from "./guards/active-tenant.guard";
import { JwtAuthGuard } from "./guards/jwt-auth.guard";
import { AuthService, type AuthTokenPayload } from "./auth.service";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";

@ApiTags("auth")
@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post("register")
  @ApiOperation({ summary: "Alta: usuario + tenant + rol OWNER" })
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Post("login")
  @ApiOperation({ summary: "Login con email y contraseña (JWT)" })
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Get("me")
  @UseGuards(JwtAuthGuard, ActiveTenantGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Sesión actual",
    description:
      "Requiere `Authorization: Bearer`. Opcional: cabecera `x-tenant-id` si el usuario pertenece a varios workspaces.",
  })
  me(@CurrentUser() user: AuthTokenPayload, @ActiveTenantId() tenantId: string) {
    return this.auth.me(user.sub, tenantId);
  }
}
