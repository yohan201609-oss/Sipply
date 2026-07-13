import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { MemberRole, Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import type { DeleteWorkspaceDto } from "./dto/delete-workspace.dto";
import type { InviteMemberDto } from "./dto/invite-member.dto";
import type { UpdateWorkspaceDto } from "./dto/update-workspace.dto";
import { asTenantSettings, mergeTenantSettings } from "./workspace.types";

const tenantSelect = {
  id: true,
  name: true,
  slug: true,
  logoUrl: true,
  settings: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.TenantSelect;

@Injectable()
export class WorkspaceService {
  constructor(private readonly prisma: PrismaService) {}

  async get(tenantId: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: tenantSelect,
    });
    if (!tenant) {
      throw new NotFoundException("Workspace no encontrado.");
    }
    return this.serializeTenant(tenant);
  }

  async update(tenantId: string, dto: UpdateWorkspaceDto) {
    const current = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { id: true, settings: true },
    });
    if (!current) {
      throw new NotFoundException("Workspace no encontrado.");
    }

    if (dto.slug) {
      const slug = dto.slug.trim().toLowerCase();
      const taken = await this.prisma.tenant.findFirst({
        where: { slug, NOT: { id: tenantId } },
        select: { id: true },
      });
      if (taken) {
        throw new ConflictException("Ese slug de workspace ya está en uso.");
      }
    }

    const data: Prisma.TenantUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name.trim();
    if (dto.slug !== undefined) data.slug = dto.slug.trim().toLowerCase();
    if (dto.logoUrl !== undefined) {
      data.logoUrl = dto.logoUrl === "" || dto.logoUrl === null ? null : dto.logoUrl.trim();
    }
    if (dto.settings !== undefined) {
      data.settings = mergeTenantSettings(current.settings, dto.settings) as Prisma.InputJsonValue;
    }

    const tenant = await this.prisma.tenant.update({
      where: { id: tenantId },
      data,
      select: tenantSelect,
    });
    return this.serializeTenant(tenant);
  }

  async listMembers(tenantId: string) {
    const rows = await this.prisma.workspaceMember.findMany({
      where: { tenantId },
      orderBy: [{ role: "asc" }, { createdAt: "asc" }],
      include: {
        user: { select: { id: true, email: true, name: true, image: true } },
      },
    });
    return rows.map((m) => ({
      id: m.id,
      role: m.role,
      user: {
        id: m.user.id,
        email: m.user.email,
        name: m.user.name,
        image: m.user.image,
      },
    }));
  }

  async inviteMember(tenantId: string, actorUserId: string, dto: InviteMemberDto) {
    const email = dto.email.trim().toLowerCase();
    const role = dto.role ?? MemberRole.STAFF;

    if (role === MemberRole.OWNER) {
      throw new BadRequestException("No se puede invitar directamente como propietario.");
    }

    const actor = await this.prisma.workspaceMember.findUnique({
      where: { tenantId_userId: { tenantId, userId: actorUserId } },
      select: { role: true },
    });
    const canInvite =
      actor?.role === MemberRole.OWNER || actor?.role === MemberRole.ADMIN;
    if (!canInvite) {
      throw new ForbiddenException("Solo administradores pueden invitar miembros.");
    }

    let user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, name: true },
    });

    if (!user) {
      const localName = email.split("@")[0] ?? "Usuario";
      user = await this.prisma.user.create({
        data: { email, name: localName },
        select: { id: true, email: true, name: true },
      });
    }

    const existing = await this.prisma.workspaceMember.findUnique({
      where: { tenantId_userId: { tenantId, userId: user.id } },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException("Ese usuario ya pertenece al workspace.");
    }

    const member = await this.prisma.workspaceMember.create({
      data: { tenantId, userId: user.id, role },
      include: { user: { select: { id: true, email: true, name: true, image: true } } },
    });

    return {
      id: member.id,
      role: member.role,
      user: member.user,
      invited: true,
    };
  }

  async deleteWorkspace(tenantId: string, userId: string, dto: DeleteWorkspaceDto) {
    const membership = await this.prisma.workspaceMember.findUnique({
      where: { tenantId_userId: { tenantId, userId } },
      include: { tenant: { select: { id: true, name: true } } },
    });

    if (!membership) {
      throw new ForbiddenException("Sin acceso a este workspace.");
    }
    if (membership.role !== MemberRole.OWNER) {
      throw new ForbiddenException("Solo el propietario puede eliminar el workspace.");
    }

    const confirm = dto.confirmName.trim();
    if (confirm !== membership.tenant.name) {
      throw new BadRequestException("El nombre de confirmación no coincide.");
    }

    await this.prisma.tenant.delete({ where: { id: tenantId } });
    return { deleted: true };
  }

  private serializeTenant(tenant: {
    id: string;
    name: string;
    slug: string;
    logoUrl: string | null;
    settings: unknown;
    createdAt: Date;
    updatedAt: Date;
  }) {
    const settings = asTenantSettings(tenant.settings);
    return {
      id: tenant.id,
      name: tenant.name,
      slug: tenant.slug,
      logoUrl: tenant.logoUrl,
      settings: {
        currency: settings.currency ?? "EUR",
        timezone: settings.timezone ?? "Europe/Madrid",
        notifications: {
          stockAlerts: settings.notifications?.stockAlerts ?? true,
          reservationReminders: settings.notifications?.reservationReminders ?? true,
          dailySummary: settings.notifications?.dailySummary ?? false,
        },
      },
      createdAt: tenant.createdAt.toISOString(),
      updatedAt: tenant.updatedAt.toISOString(),
    };
  }
}
