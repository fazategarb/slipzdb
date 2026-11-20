import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers?.authorization;
    let token: string | undefined;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } else if (request.query?.token) {
      token = request.query.token as string;
    }

    if (!token) {
      throw new UnauthorizedException('Token otorisasi Bearer tidak ditemukan');
    }
    try {
      const secret = this.configService.get<string>('JWT_SECRET') || 'slipz_super_secret_jwt_key_2026';
      const payload = await this.jwtService.verifyAsync(token, { secret });

      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        include: { personel: true },
      });

      if (!user || !user.isActive) {
        throw new UnauthorizedException('Sesi telah berakhir atau akun dinonaktifkan');
      }

      request.user = {
        id: user.id,
        username: user.username,
        role: user.role,
        personelId: user.personelId,
        personel: user.personel,
      };

      return true;
    } catch {
      throw new UnauthorizedException('Token kedaluwarsa atau tidak valid');
    }
  }
}
