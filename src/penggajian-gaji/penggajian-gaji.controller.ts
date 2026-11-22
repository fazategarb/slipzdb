import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  Query,
  Res,
  UseGuards,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { PenggajianGajiService } from './penggajian-gaji.service';
import { CreateManualGajiDto, ImportGajiBatchDto } from './dto/gaji.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../generated/prisma/client';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('penggajian-gaji')
export class PenggajianGajiController {
  constructor(private readonly gajiService: PenggajianGajiService) {}

  @Roles(Role.ADMIN, Role.JURU_BAYAR)
  @Get()
  async findAll(@Query('periodeId') periodeId: string, @Query('search') search?: string) {
    return this.gajiService.findAllByPeriode(periodeId, search);
  }

  @Roles(Role.ADMIN, Role.JURU_BAYAR)
  @Get('template')
  async downloadTemplate(
    @Query('periodeId') periodeId: string | undefined,
    @Res() res: Response,
  ) {
    return this.gajiService.generateTemplate(res, periodeId);
  }

  @Roles(Role.ADMIN, Role.JURU_BAYAR)
  @Post('preview')
  @UseInterceptors(FileInterceptor('file'))
  async previewExcel(@UploadedFile() file: Express.Multer.File) {
    return this.gajiService.previewExcel(file);
  }

  @Roles(Role.ADMIN, Role.JURU_BAYAR)
  @Post('import')
  async importBatch(@Body() dto: ImportGajiBatchDto) {
    return this.gajiService.importBatch(dto);
  }

  @Roles(Role.ADMIN, Role.JURU_BAYAR)
  @Post('manual')
  async createManual(@Body() dto: CreateManualGajiDto) {
    return this.gajiService.createManual(dto);
  }

  @Roles(Role.ADMIN, Role.JURU_BAYAR)
  @Delete(':id')
  async delete(@Param('id') id: string) {
    return this.gajiService.delete(id);
  }
}
