import { Controller, Get, Query, Res, UseGuards, ForbiddenException } from '@nestjs/common';
import type { Response } from 'express';
import { LaporanService } from './laporan.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Role } from '../generated/prisma/client';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('laporan')
export class LaporanController {
  constructor(private readonly laporanService: LaporanService) {}

  @Get('slip-gaji')
  async getSlipGaji(
    @Query('periodeId') periodeId: string,
    @Query('personelId') personelId: string,
    @CurrentUser() user: any,
  ) {
    // Jika role PERSONEL, hanya boleh melihat slip miliknya sendiri
    if (user.role === Role.PERSONEL) {
      if (!user.personelId) {
        throw new ForbiddenException('Akun Anda belum terhubung dengan data Personel');
      }
      return this.laporanService.getSlipGaji(periodeId, user.personelId);
    }

    return this.laporanService.getSlipGaji(periodeId, personelId);
  }

  @Get('slip-tunkin')
  async getSlipTunkin(
    @Query('periodeId') periodeId: string,
    @Query('personelId') personelId: string,
    @CurrentUser() user: any,
  ) {
    if (user.role === Role.PERSONEL) {
      if (!user.personelId) {
        throw new ForbiddenException('Akun Anda belum terhubung dengan data Personel');
      }
      return this.laporanService.getSlipTunkin(periodeId, user.personelId);
    }

    return this.laporanService.getSlipTunkin(periodeId, personelId);
  }

  @Get('slip-gabungan')
  async getSlipGabungan(
    @Query('periodeId') periodeId: string,
    @Query('personelId') personelId: string,
    @CurrentUser() user: any,
  ) {
    if (user.role === Role.PERSONEL) {
      if (!user.personelId) {
        throw new ForbiddenException('Akun Anda belum terhubung dengan data Personel');
      }
      return this.laporanService.getSlipGabungan(periodeId, user.personelId);
    }

    return this.laporanService.getSlipGabungan(periodeId, personelId);
  }

  @Roles(Role.ADMIN, Role.JURU_BAYAR)
  @Get('rekap-potongan')
  async getRekapPotongan(
    @Query('periodeId') periodeId: string,
    @Query('masterPotonganId') masterPotonganId: string,
  ) {
    return this.laporanService.getRekapPotongan(periodeId, masterPotonganId);
  }

  @Roles(Role.ADMIN, Role.JURU_BAYAR)
  @Get('rekap-potongan/export-excel')
  async exportRekapExcel(
    @Query('periodeId') periodeId: string,
    @Query('masterPotonganId') masterPotonganId: string,
    @Res() res: Response,
  ) {
    return this.laporanService.exportRekapExcel(periodeId, masterPotonganId, res);
  }

  @Roles(Role.ADMIN, Role.JURU_BAYAR)
  @Get('rekap-gabungan')
  async getRekapGabungan(@Query('periodeId') periodeId: string) {
    return this.laporanService.getRekapGabungan(periodeId);
  }

  @Roles(Role.ADMIN, Role.JURU_BAYAR)
  @Get('rekap-gabungan/export-excel')
  async exportRekapGabunganExcel(
    @Query('periodeId') periodeId: string,
    @Res() res: Response,
  ) {
    return this.laporanService.exportRekapGabunganExcel(periodeId, res);
  }
}
