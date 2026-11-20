import { IsNotEmpty, IsNumber, IsObject, IsOptional, IsString, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class ManualGajiItemDto {
  @IsString()
  @IsNotEmpty({ message: 'Personel ID wajib diisi' })
  personelId: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  gajiKotor: number;

  @IsObject()
  @IsOptional()
  potongan?: Record<string, number>; // masterPotonganId -> nominal

  @IsString()
  @IsOptional()
  catatan?: string;
}

export class CreateManualGajiDto {
  @IsString()
  @IsNotEmpty({ message: 'Periode ID wajib diisi' })
  periodeId: string;

  @IsNotEmpty()
  item: ManualGajiItemDto;
}

export class ImportGajiBatchDto {
  @IsString()
  @IsNotEmpty({ message: 'Periode ID wajib diisi' })
  periodeId: string;

  @IsNotEmpty()
  items: Array<{
    nrp: string;
    gajiKotor: number;
    potongan: Record<string, number>; // masterPotonganId atau kode -> nominal
    catatan?: string;
  }>;
}
