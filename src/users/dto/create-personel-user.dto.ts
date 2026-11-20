import { IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';

export class CreatePersonelUserDto {
  @IsString()
  @IsNotEmpty({ message: 'Personel ID tidak boleh kosong' })
  personelId: string;

  @IsString()
  @IsOptional()
  @MinLength(6, { message: 'Password minimal 6 karakter' })
  password?: string; // Jika kosong, gunakan default (misal NRP personel)
}
