import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async login(loginDto: LoginDto) {
    const identifier = loginDto.username.trim();
    let user = await this.prisma.user.findUnique({
      where: { username: identifier },
      include: {
        personel: true,
      },
    });

    // Fallback: izinkan login memakai NRP personel meski username telah dikustomisasi
    if (!user) {
      user = await this.prisma.user.findFirst({
        where: {
          personel: { nrp: identifier },
        },
        include: {
          personel: true,
        },
      });
    }

    if (!user) {
      throw new UnauthorizedException('Username / NRP atau password tidak valid');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Akun Anda dinonaktifkan, silakan hubungi Administrator');
    }

    const isPasswordValid = await bcrypt.compare(loginDto.password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Username / NRP atau password tidak valid');
    }

    const payload = {
      sub: user.id,
      username: user.username,
      role: user.role,
      personelId: user.personelId,
    };

    const accessToken = this.jwtService.sign(payload);

    return {
      message: 'Login berhasil',
      accessToken,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        personelId: user.personelId,
        personel: user.personel,
      },
    };
  }

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        role: true,
        isActive: true,
        personelId: true,
        personel: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Pengguna tidak ditemukan');
    }

    return user;
  }

  async refreshToken(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        personel: true,
      },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Sesi telah berakhir atau akun dinonaktifkan');
    }

    const payload = {
      sub: user.id,
      username: user.username,
      role: user.role,
      personelId: user.personelId,
    };

    const accessToken = this.jwtService.sign(payload);

    return {
      message: 'Sesi berhasil diperbarui',
      accessToken,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        personelId: user.personelId,
        personel: user.personel,
      },
    };
  }
}
