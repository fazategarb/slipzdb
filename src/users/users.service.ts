import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { CreatePersonelUserDto } from './dto/create-personel-user.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { UpdateUsernameDto } from './dto/update-username.dto';
import { Role } from '../generated/prisma/client';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        username: true,
        role: true,
        isActive: true,
        personelId: true,
        personel: {
          select: {
            id: true,
            nrp: true,
            nama: true,
            pangkat: true,
            jabatan: true,
          },
        },
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        personel: true,
      },
    });

    if (!user) {
      throw new NotFoundException('Pengguna tidak ditemukan');
    }

    const { password, ...result } = user;
    return result;
  }

  async create(dto: CreateUserDto) {
    const existing = await this.prisma.user.findUnique({
      where: { username: dto.username },
    });

    if (existing) {
      throw new BadRequestException(`Username "${dto.username}" sudah digunakan`);
    }

    if (dto.personelId) {
      const personel = await this.prisma.personel.findUnique({
        where: { id: dto.personelId },
      });
      if (!personel) {
        throw new NotFoundException('Personel yang ditautkan tidak ditemukan');
      }

      const existingPersonelUser = await this.prisma.user.findUnique({
        where: { personelId: dto.personelId },
      });
      if (existingPersonelUser) {
        throw new BadRequestException('Personel ini sudah memiliki akun login');
      }
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const user = await this.prisma.user.create({
      data: {
        username: dto.username,
        password: hashedPassword,
        role: dto.role,
        personelId: dto.personelId || null,
      },
      include: {
        personel: true,
      },
    });

    const { password, ...result } = user;
    return result;
  }

  async createForPersonel(dto: CreatePersonelUserDto) {
    const personel = await this.prisma.personel.findUnique({
      where: { id: dto.personelId },
    });

    if (!personel) {
      throw new NotFoundException('Personel tidak ditemukan');
    }

    const existingUser = await this.prisma.user.findUnique({
      where: { personelId: dto.personelId },
    });

    if (existingUser) {
      throw new BadRequestException(`Personel ${personel.nama} sudah memiliki akun (Username: ${existingUser.username})`);
    }

    // Gunakan username kustom jika diisi, jika tidak default ke NRP personel
    const username = dto.username?.trim() || personel.nrp;
    const existingUsername = await this.prisma.user.findUnique({
      where: { username },
    });

    if (existingUsername) {
      throw new BadRequestException(`Username "${username}" sudah digunakan oleh akun lain`);
    }

    // Default password menggunakan NRP personel jika tidak ditentukan
    const rawPassword = dto.password || personel.nrp;
    const hashedPassword = await bcrypt.hash(rawPassword, 10);

    const user = await this.prisma.user.create({
      data: {
        username,
        password: hashedPassword,
        role: Role.PERSONEL,
        personelId: personel.id,
      },
      include: {
        personel: true,
      },
    });

    const { password, ...result } = user;
    return {
      message: `Akun untuk ${personel.nama} berhasil dibuat`,
      user: result,
      initialPassword: rawPassword,
    };
  }

  async toggleStatus(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('Pengguna tidak ditemukan');
    }

    return this.prisma.user.update({
      where: { id },
      data: { isActive: !user.isActive },
      select: {
        id: true,
        username: true,
        isActive: true,
        role: true,
      },
    });
  }

  async resetPassword(id: string, dto: ResetPasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('Pengguna tidak ditemukan');
    }

    const hashedPassword = await bcrypt.hash(dto.newPassword, 10);

    await this.prisma.user.update({
      where: { id },
      data: { password: hashedPassword },
    });

    return { message: 'Password pengguna berhasil direset' };
  }

  async updateUsername(id: string, dto: UpdateUsernameDto) {
    const newUsername = dto.username.trim();
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('Pengguna tidak ditemukan');
    }

    const existing = await this.prisma.user.findUnique({
      where: { username: newUsername },
    });
    if (existing && existing.id !== id) {
      throw new BadRequestException(`Username "${newUsername}" sudah digunakan oleh akun lain`);
    }

    return this.prisma.user.update({
      where: { id },
      data: { username: newUsername },
      select: {
        id: true,
        username: true,
        role: true,
        isActive: true,
      },
    });
  }
}
