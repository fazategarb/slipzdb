import { Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { PersonelService } from './personel.service';
import { CreatePersonelDto } from './dto/create-personel.dto';
import { UpdatePersonelDto } from './dto/update-personel.dto';
import { QueryPersonelDto } from './dto/query-personel.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../generated/prisma/client';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('personel')
export class PersonelController {
  constructor(private readonly personelService: PersonelService) {}

  @Roles(Role.ADMIN, Role.JURU_BAYAR)
  @Get()
  async findAll(@Query() query: QueryPersonelDto) {
    return this.personelService.findAll(query);
  }

  @Roles(Role.ADMIN, Role.JURU_BAYAR)
  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.personelService.findOne(id);
  }

  @Roles(Role.ADMIN, Role.JURU_BAYAR)
  @Post()
  async create(@Body() dto: CreatePersonelDto) {
    return this.personelService.create(dto);
  }

  @Roles(Role.ADMIN, Role.JURU_BAYAR)
  @Patch(':id')
  async update(@Param('id') id: string, @Body() dto: UpdatePersonelDto) {
    return this.personelService.update(id, dto);
  }

  @Roles(Role.ADMIN)
  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.personelService.remove(id);
  }
}
