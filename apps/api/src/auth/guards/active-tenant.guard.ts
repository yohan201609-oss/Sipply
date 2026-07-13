import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import type { Request } from "express";
import { PrismaService } from "../../prisma/prisma.service";
import type { AuthTokenPayload } from "../auth.service";

@Injectable()
export class ActiveTenantGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request>();
    const user = req.user;
    if (!user) {
      throw new UnauthorizedException();
    }

    const headerTenant = this.normalizeTenantHeader(req.headers["x-tenant-id"]);
    const targetTenantId = headerTenant ?? user.tenantId;

    const membership = await this.prisma.workspaceMember.findUnique({
      where: { tenantId_userId: { tenantId: targetTenantId, userId: user.sub } },
      include: { tenant: { select: { id: true, slug: true, name: true } } },
    });

    if (!membership) {
      throw new ForbiddenException("Sin acceso a este workspace.");
    }

    req.activeTenantId = targetTenantId;
    req.activeMembership = { role: membership.role, tenant: membership.tenant };
    return true;
  }

  private normalizeTenantHeader(value: string | string[] | undefined): string | undefined {
    if (value === undefined) return undefined;
    const v = Array.isArray(value) ? value[0] : value;
    const t = v?.trim();
    return t && t.length > 0 ? t : undefined;
  }
}
