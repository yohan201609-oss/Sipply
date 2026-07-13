import { IsEnum, IsOptional, IsString } from "class-validator";
import { OrderStatus } from "@prisma/client";

export class ListOrdersQueryDto {
  @IsString()
  branchId!: string;

  @IsOptional()
  @IsString()
  tableId?: string;

  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;
}
