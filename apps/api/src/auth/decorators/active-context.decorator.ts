import { createParamDecorator, type ExecutionContext } from "@nestjs/common";
import type { MemberRole } from "@prisma/client";
import type { Request } from "express";
import type { AuthTokenPayload } from "../auth.service";

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthTokenPayload => {
    const req = ctx.switchToHttp().getRequest<Request>();
    const user = req.user;
    if (!user) {
      throw new Error("JwtAuthGuard debe ejecutarse antes que CurrentUser.");
    }
    return user;
  },
);

export const ActiveTenantId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string => {
    const req = ctx.switchToHttp().getRequest<Request>();
    const id = req.activeTenantId;
    if (!id) {
      throw new Error("ActiveTenantGuard debe ejecutarse antes que ActiveTenantId.");
    }
    return id;
  },
);

export const ActiveMemberRole = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): MemberRole => {
    const req = ctx.switchToHttp().getRequest<Request>();
    const role = req.activeMembership?.role;
    if (!role) {
      throw new Error("ActiveTenantGuard debe ejecutarse antes que ActiveMemberRole.");
    }
    return role;
  },
);
