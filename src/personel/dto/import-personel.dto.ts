import {
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class ImportPersonelItemDto {
  @IsString()
  @IsNotEmpty({ message: 'NRP/NIP wajib diisi' })
  @Matches(/^\d{6,19}$/, {
    message: 'NRP/NIP harus berupa angka 6 sampai 19 digit',
  })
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
  @ValidateIf((o) => o.noRekening !== undefined && o.noRekening !== null && String(o.noRekening).trim() !== '')
  @Matches(/^\d{8,20}$/, {
    message: 'Nomor Rekening harus berupa angka 8 sampai 20 digit',
  })
  noRekening?: string;
}

export class ImportPersonelBatchDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ImportPersonelItemDto)
  items: ImportPersonelItemDto[];
}
