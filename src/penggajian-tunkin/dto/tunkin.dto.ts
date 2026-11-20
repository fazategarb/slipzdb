import { IsNotEmpty, IsNumber, IsObject, IsOptional, IsString, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class ManualTunkinItemDto {
  @IsString()
  @IsNotEmpty({ message: 'Personel ID wajib diisi' })
  personelId: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  tunkinKotor: number;

  @IsObject()
  @IsOptional()
  potongan?: Record<string, number>; // masterPotonganId -> nominal

  @IsString()
  @IsOptional()
  catatan?: string;
}

export class CreateManualTunkinDto {
  @IsString()
  @IsNotEmpty({ message: 'Periode ID wajib diisi' })
  periodeId: string;

  @IsNotEmpty()
  item: ManualTunkinItemDto;
}

export class ImportTunkinBatchDto {
  @IsString()
  @IsNotEmpty({ message: 'Periode ID wajib diisi' })
  periodeId: string;

  @IsNotEmpty()
  items: Array<{
    nrp: string;
    tunkinKotor: number;
    potongan: Record<string, number>; // masterPotonganId -> nominal
    catatan?: string;
  }>;
}
