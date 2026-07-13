import type { MemberRole } from "@prisma/client";
import type { AuthTokenPayload } from "../auth/auth.service";

declare global {
  namespace Express {
    interface Request {
      user?: AuthTokenPayload;
      activeTenantId?: string;
      activeMembership?: {
        role: MemberRole;
        tenant: { id: string; slug: string; name: string };
      };
    }
  }
}

export {};
