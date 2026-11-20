import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { StatusPeriode } from '../../generated/prisma/client';

export class CreatePeriodeDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  @IsNotEmpty({ message: 'Bulan wajib diisi (1 - 12)' })
  bulan: number;

  @Type(() => Number)
  @IsInt()
  @Min(2000)
  @Max(2100)
  @IsNotEmpty({ message: 'Tahun wajib diisi' })
  tahun: number;

  @IsEnum(StatusPeriode)
  @IsOptional()
  status?: StatusPeriode = StatusPeriode.AKTIF;

  @IsString()
  @IsOptional()
  keterangan?: string;
}
