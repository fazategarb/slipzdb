import { Module } from '@nestjs/common';
import { PersonelService } from './personel.service';
import { PersonelController } from './personel.controller';

@Module({
  controllers: [PersonelController],
  providers: [PersonelService],
  exports: [PersonelService],
})
export class PersonelModule {}
