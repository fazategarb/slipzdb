import { Controller, Get, Post, Patch, Param, Body, UseGuards } from '@nestjs/common';
import { PeriodeService } from './periode.service';
import { CreatePeriodeDto } from './dto/create-periode.dto';
import { UpdatePeriodeDto } from './dto/update-periode.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../generated/prisma/client';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('periode')
export class PeriodeController {
  constructor(private readonly periodeService: PeriodeService) {}

  @Get()
  async findAll() {
    return this.periodeService.findAll();
  }

  @Get('active')
  async findActive() {
    return this.periodeService.findActive();
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.periodeService.findOne(id);
  }

  @Roles(Role.ADMIN, Role.JURU_BAYAR)
  @Post()
  async create(@Body() dto: CreatePeriodeDto) {
    return this.periodeService.create(dto);
  }

  @Roles(Role.ADMIN, Role.JURU_BAYAR)
  @Patch(':id')
  async update(@Param('id') id: string, @Body() dto: UpdatePeriodeDto) {
    return this.periodeService.update(id, dto);
  }
}
