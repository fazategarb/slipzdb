import { Module } from '@nestjs/common';
import { InstansiSettingService } from './instansi-setting.service';
import { InstansiSettingController } from './instansi-setting.controller';

@Module({
  controllers: [InstansiSettingController],
  providers: [InstansiSettingService],
  exports: [InstansiSettingService],
})
export class InstansiSettingModule {}
