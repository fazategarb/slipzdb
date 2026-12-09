import { Controller, Get, Post, Patch, Param, Body, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { CreatePersonelUserDto } from './dto/create-personel-user.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { UpdateUsernameDto } from './dto/update-username.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../generated/prisma/client';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Roles(Role.ADMIN)
  @Get()
  async findAll() {
    return this.usersService.findAll();
  }

  @Roles(Role.ADMIN)
  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Roles(Role.ADMIN)
  @Post()
  async create(@Body() dto: CreateUserDto) {
    return this.usersService.create(dto);
  }

  @Roles(Role.ADMIN, Role.JURU_BAYAR)
  @Post('create-for-personel')
  async createForPersonel(@Body() dto: CreatePersonelUserDto) {
    return this.usersService.createForPersonel(dto);
  }

  @Roles(Role.ADMIN)
  @Patch(':id/toggle-status')
  async toggleStatus(@Param('id') id: string) {
    return this.usersService.toggleStatus(id);
  }

  @Roles(Role.ADMIN)
  @Patch(':id/reset-password')
  async resetPassword(@Param('id') id: string, @Body() dto: ResetPasswordDto) {
    return this.usersService.resetPassword(id, dto);
  }

  @Roles(Role.ADMIN, Role.JURU_BAYAR)
  @Patch(':id/username')
  async updateUsername(@Param('id') id: string, @Body() dto: UpdateUsernameDto) {
    return this.usersService.updateUsername(id, dto);
  }
}
