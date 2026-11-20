import { IsOptional, IsString, IsBoolean } from 'class-validator';

export class UpdatePersonelDto {
  @IsString()
  @IsOptional()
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
  noRekening?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
