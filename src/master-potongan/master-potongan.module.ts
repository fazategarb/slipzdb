import { Module } from '@nestjs/common';
import { MasterPotonganService } from './master-potongan.service';
import { MasterPotonganController } from './master-potongan.controller';

@Module({
  controllers: [MasterPotonganController],
  providers: [MasterPotonganService],
  exports: [MasterPotonganService],
})
export class MasterPotonganModule {}
