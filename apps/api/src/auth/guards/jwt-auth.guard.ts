import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import type { Request } from "express";
import type { AuthTokenPayload } from "../auth.service";

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const token = this.extractBearer(req);
    if (!token) {
      throw new UnauthorizedException("Token no proporcionado.");
    }
    try {
      const payload = this.jwt.verify<AuthTokenPayload>(token);
      req.user = payload;
      return true;
    } catch {
      throw new UnauthorizedException("Token inválido o expirado.");
    }
  }

  private extractBearer(req: Request): string | undefined {
    const raw = req.headers.authorization;
    if (!raw || typeof raw !== "string") return undefined;
    const [type, token] = raw.split(/\s+/);
    return type === "Bearer" && token ? token : undefined;
  }
}
