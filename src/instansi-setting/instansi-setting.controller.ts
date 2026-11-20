import { Controller, Get, Patch, Body, UseGuards } from '@nestjs/common';
import { InstansiSettingService } from './instansi-setting.service';
import { UpdateInstansiSettingDto } from './dto/update-instansi-setting.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../generated/prisma/client';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('instansi-setting')
export class InstansiSettingController {
  constructor(private readonly settingService: InstansiSettingService) {}

  @Get()
  async getSetting() {
    return this.settingService.getSetting();
  }

  @Roles(Role.ADMIN)
  @Patch()
  async updateSetting(@Body() dto: UpdateInstansiSettingDto) {
    return this.settingService.updateSetting(dto);
  }
}
