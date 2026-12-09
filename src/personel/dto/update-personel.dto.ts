import { IsBoolean, IsOptional, IsString, Matches, ValidateIf } from 'class-validator';

export class UpdatePersonelDto {
  @IsString()
  @IsOptional()
  @ValidateIf((o) => o.nrp !== undefined && o.nrp !== null && String(o.nrp).trim() !== '')
  @Matches(/^\d{6,19}$/, {
    message: 'NRP/NIP harus berupa angka 6 sampai 19 digit',
  })
  nrp?: string;

  @IsString()
  @IsOptional()
  nama?: string;

  @IsString()
  @IsOptional()
  pangkat?: string;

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

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
