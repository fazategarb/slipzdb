import { IsBoolean, IsEnum, IsInt, IsOptional, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import { KategoriPotongan } from '../../generated/prisma/client';

export class UpdateMasterPotonganDto {
  @IsString()
  @IsOptional()
  nama?: string;

  @IsString()
  @IsOptional()
  kode?: string;

  @IsEnum(KategoriPotongan)
  @IsOptional()
  kategori?: KategoriPotongan;

  @IsString()
  @IsOptional()
  deskripsi?: string;

  @IsString()
  @IsOptional()
  grup?: string;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  urutan?: number;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
