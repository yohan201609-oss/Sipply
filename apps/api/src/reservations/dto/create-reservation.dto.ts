import { Type } from "class-transformer";
import { IsEmail, IsInt, IsISO8601, IsOptional, IsString, Max, MaxLength, Min, MinLength } from "class-validator";

export class CreateReservationDto {
  @IsString()
  branchId!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(200)
  guestName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  guestPhone?: string;

  @IsOptional()
  @IsEmail()
  guestEmail?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(99)
  partySize!: number;

  @IsISO8601()
  startsAt!: string;

  @IsISO8601()
  endsAt!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  @IsOptional()
  @IsString()
  diningTableId?: string;
}
