import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreatePersonelDto {
  @IsString()
  @IsNotEmpty({ message: 'NRP/NIP wajib diisi' })
  nrp: string;

  @IsString()
  @IsNotEmpty({ message: 'Nama personel wajib diisi' })
  nama: string;

  @IsString()
  @IsNotEmpty({ message: 'Pangkat wajib diisi' })
  pangkat: string;

  @IsString()
  @IsOptional()
  korp?: string;

  @IsString()
  @IsOptional()
  jabatan?: string;

  @IsString()
  @IsOptional()
  noRekening?: string;
}
