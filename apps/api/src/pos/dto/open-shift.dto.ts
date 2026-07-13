import { Type } from "class-transformer";
import { IsNumber, IsString, Min } from "class-validator";

export class OpenShiftDto {
  @IsString()
  branchId!: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  openAmount!: number;
}
