import { Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { MasterPotonganService } from './master-potongan.service';
import { CreateMasterPotonganDto } from './dto/create-master-potongan.dto';
import { UpdateMasterPotonganDto } from './dto/update-master-potongan.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role, KategoriPotongan } from '../generated/prisma/client';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('master-potongan')
export class MasterPotonganController {
  constructor(private readonly potonganService: MasterPotonganService) {}

  @Get()
  async findAll(@Query('kategori') kategori?: KategoriPotongan) {
    return this.potonganService.findAll(kategori);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.potonganService.findOne(id);
  }

  @Roles(Role.ADMIN, Role.JURU_BAYAR)
  @Post()
  async create(@Body() dto: CreateMasterPotonganDto) {
    return this.potonganService.create(dto);
  }

  @Roles(Role.ADMIN, Role.JURU_BAYAR)
  @Patch(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateMasterPotonganDto) {
    return this.potonganService.update(id, dto);
  }

  @Roles(Role.ADMIN)
  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.potonganService.remove(id);
  }
}
