import { MemberRole } from "@prisma/client";
import { IsEmail, IsEnum, IsOptional } from "class-validator";

export class InviteMemberDto {
  @IsEmail()
  email!: string;

  @IsOptional()
  @IsEnum(MemberRole)
  role?: MemberRole;
}
