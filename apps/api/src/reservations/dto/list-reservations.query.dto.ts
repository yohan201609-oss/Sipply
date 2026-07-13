import { IsISO8601, IsOptional, IsString } from "class-validator";

export class ListReservationsQueryDto {
  @IsOptional()
  @IsString()
  branchId?: string;

  /** Inicio del rango (ISO 8601). Por defecto: hoy 00:00 local del servidor. */
  @IsOptional()
  @IsISO8601()
  from?: string;

  /** Fin del rango (ISO 8601). Por defecto: +7 días desde `from`. */
  @IsOptional()
  @IsISO8601()
  to?: string;
}
