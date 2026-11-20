import { IsEnum, IsOptional, IsString } from 'class-validator';
import { StatusPeriode } from '../../generated/prisma/client';

export class UpdatePeriodeDto {
  @IsEnum(StatusPeriode)
  @IsOptional()
  status?: StatusPeriode;

  @IsString()
  @IsOptional()
  keterangan?: string;
}
