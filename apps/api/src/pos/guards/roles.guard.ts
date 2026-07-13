import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { MemberRole } from "@prisma/client";
import type { Request } from "express";

export const ROLES_KEY = "roles";
export const Roles = (...roles: MemberRole[]) => SetMetadata(ROLES_KEY, roles);

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<MemberRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required?.length) return true;

    const req = context.switchToHttp().getRequest<Request>();
    const role = req.activeMembership?.role;
    if (!role || !required.includes(role)) {
      throw new ForbiddenException("No tienes permisos para esta acción.");
    }
    return true;
  }
}
