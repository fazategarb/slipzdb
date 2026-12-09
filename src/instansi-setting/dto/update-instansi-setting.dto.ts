import { IsOptional, IsString } from 'class-validator';

export class UpdateInstansiSettingDto {
  @IsString()
  @IsOptional()
  namaSatuan?: string;

  @IsString()
  @IsOptional()
  namaInstansi?: string;

  @IsString()
  @IsOptional()
  alamat?: string;

  @IsString()
  @IsOptional()
  telepon?: string;

  @IsString()
  @IsOptional()
  logoUrl?: string;

  @IsString()
  @IsOptional()
  ttdUrl?: string;

  @IsString()
  @IsOptional()
  kotaTtd?: string;

  @IsString()
  @IsOptional()
  namaBendahara?: string;

  @IsString()
  @IsOptional()
  pangkatBendahara?: string;

  @IsString()
  @IsOptional()
  nrpBendahara?: string;

  @IsString()
  @IsOptional()
  jabatanBendahara?: string;
}
