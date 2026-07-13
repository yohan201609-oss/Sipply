import { ConflictException, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { MemberRole, type Tenant, type User } from "@prisma/client";
import * as bcrypt from "bcryptjs";
import { PrismaService } from "../prisma/prisma.service";
import { ensurePosDemoCatalog } from "../pos/pos-catalog.seed";
import type { LoginDto } from "./dto/login.dto";
import type { RegisterDto } from "./dto/register.dto";

export type AuthTokenPayload = {
  sub: string;
  email: string;
  tenantId: string;
};

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();
    const slug = dto.workspace.trim().toLowerCase();
    const name = dto.name.trim();

    const [slugTaken, emailTaken] = await Promise.all([
      this.prisma.tenant.findUnique({ where: { slug }, select: { id: true } }),
      this.prisma.user.findUnique({ where: { email }, select: { id: true } }),
    ]);

    if (slugTaken) {
      throw new ConflictException("Ese slug de workspace ya está en uso.");
    }
    if (emailTaken) {
      throw new ConflictException("Ya existe una cuenta con ese correo.");
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const tenantDisplayName = slug
      .split("-")
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");

    const { user, tenant } = await this.prisma.$transaction(async (tx) => {
      const u = await tx.user.create({
        data: { email, name, passwordHash },
      });
      const t = await tx.tenant.create({
        data: { slug, name: tenantDisplayName || slug },
      });
      await tx.workspaceMember.create({
        data: { tenantId: t.id, userId: u.id, role: MemberRole.OWNER },
      });
      const br = await tx.branch.create({
        data: { tenantId: t.id, name: "Principal" },
      });
      await tx.diningTable.createMany({
        data: [
          { branchId: br.id, name: "Mesa 1", number: 1, capacity: 2, sortOrder: 0 },
          { branchId: br.id, name: "Mesa 2", number: 2, capacity: 4, sortOrder: 1 },
          { branchId: br.id, name: "Mesa 3", number: 3, capacity: 4, sortOrder: 2 },
          { branchId: br.id, name: "Terraza", number: 4, capacity: 6, sortOrder: 3, zone: "Terraza" },
        ],
      });
      await ensurePosDemoCatalog(tx, t.id);
      return { user: u, tenant: t };
    });

    const accessToken = await this.signAccessToken(user, tenant.id);
    return {
      accessToken,
      user: this.toUserResponse(user),
      tenant: this.toTenantResponse(tenant),
    };
  }

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user?.passwordHash) {
      throw new UnauthorizedException("Credenciales incorrectas.");
    }

    const match = await bcrypt.compare(dto.password, user.passwordHash);
    if (!match) {
      throw new UnauthorizedException("Credenciales incorrectas.");
    }

    const membership = await this.prisma.workspaceMember.findFirst({
      where: { userId: user.id },
      orderBy: [{ updatedAt: "desc" }, { createdAt: "desc" }],
      include: { tenant: { select: { id: true, slug: true, name: true } } },
    });

    if (!membership?.tenant) {
      throw new UnauthorizedException("Usuario sin workspace asignado.");
    }

    const accessToken = await this.signAccessToken(user, membership.tenantId);
    return {
      accessToken,
      user: this.toUserResponse(user),
      tenant: this.toTenantResponse(membership.tenant),
    };
  }

  private async signAccessToken(user: User, tenantId: string) {
    const payload: AuthTokenPayload = {
      sub: user.id,
      email: user.email,
      tenantId,
    };
    return this.jwt.signAsync(payload);
  }

  private toUserResponse(user: User) {
    return { id: user.id, email: user.email, name: user.name };
  }

  private toTenantResponse(tenant: Pick<Tenant, "id" | "slug" | "name">) {
    return { id: tenant.id, slug: tenant.slug, name: tenant.name };
  }

  async me(userId: string, tenantId: string) {
    const [user, membership] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, email: true, name: true, image: true },
      }),
      this.prisma.workspaceMember.findUnique({
        where: { tenantId_userId: { tenantId, userId } },
        include: { tenant: { select: { id: true, slug: true, name: true } } },
      }),
    ]);

    if (!user) {
      throw new UnauthorizedException("Usuario no encontrado.");
    }
    if (!membership) {
      throw new UnauthorizedException("Sin acceso a este workspace.");
    }

    return {
      user: { id: user.id, email: user.email, name: user.name, image: user.image },
      tenant: membership.tenant,
      role: membership.role,
    };
  }
}
