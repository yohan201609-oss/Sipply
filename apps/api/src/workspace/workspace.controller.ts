import { Body, Controller, Delete, Get, Patch, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { MemberRole } from "@prisma/client";
import {
  ActiveMemberRole,
  ActiveTenantId,
  CurrentUser,
} from "../auth/decorators/active-context.decorator";
import { ActiveTenantGuard } from "../auth/guards/active-tenant.guard";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import type { AuthTokenPayload } from "../auth/auth.service";
import { Roles, RolesGuard } from "../pos/guards/roles.guard";
import { DeleteWorkspaceDto } from "./dto/delete-workspace.dto";
import { InviteMemberDto } from "./dto/invite-member.dto";
import { UpdateWorkspaceDto } from "./dto/update-workspace.dto";
import { WorkspaceService } from "./workspace.service";

@ApiTags("workspace")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, ActiveTenantGuard)
@Controller("workspace")
export class WorkspaceController {
  constructor(private readonly workspace: WorkspaceService) {}

  @Get()
  @ApiOperation({ summary: "Perfil del workspace activo" })
  get(@ActiveTenantId() tenantId: string) {
    return this.workspace.get(tenantId);
  }

  @Patch()
  @UseGuards(RolesGuard)
  @Roles(MemberRole.OWNER, MemberRole.ADMIN)
  @ApiOperation({ summary: "Actualizar workspace (nombre, slug, preferencias)" })
  update(@ActiveTenantId() tenantId: string, @Body() dto: UpdateWorkspaceDto) {
    return this.workspace.update(tenantId, dto);
  }

  @Get("members")
  @ApiOperation({ summary: "Miembros del workspace" })
  listMembers(@ActiveTenantId() tenantId: string) {
    return this.workspace.listMembers(tenantId);
  }

  @Post("members/invite")
  @UseGuards(RolesGuard)
  @Roles(MemberRole.OWNER, MemberRole.ADMIN)
  @ApiOperation({ summary: "Añadir miembro por email" })
  invite(
    @ActiveTenantId() tenantId: string,
    @CurrentUser() user: AuthTokenPayload,
    @Body() dto: InviteMemberDto,
  ) {
    return this.workspace.inviteMember(tenantId, user.sub, dto);
  }

  @Delete()
  @UseGuards(RolesGuard)
  @Roles(MemberRole.OWNER)
  @ApiOperation({ summary: "Eliminar workspace (irreversible)" })
  remove(
    @ActiveTenantId() tenantId: string,
    @CurrentUser() user: AuthTokenPayload,
    @Body() dto: DeleteWorkspaceDto,
  ) {
    return this.workspace.deleteWorkspace(tenantId, user.sub, dto);
  }
}
