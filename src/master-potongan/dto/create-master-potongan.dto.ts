import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import { KategoriPotongan } from '../../generated/prisma/client';

export class CreateMasterPotonganDto {
  @IsString()
  @IsNotEmpty({ message: 'Nama potongan wajib diisi' })
  nama: string;

  @IsString()
  @IsNotEmpty({ message: 'Kode potongan wajib diisi (misal: KOP, BRI, TWP)' })
  kode: string;

  @IsEnum(KategoriPotongan, { message: 'Kategori harus GAJI atau TUNKIN' })
  kategori: KategoriPotongan;

  @IsString()
  @IsOptional()
  deskripsi?: string;

  @IsString()
  @IsOptional()
  grup?: string;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  urutan?: number = 0;
}
