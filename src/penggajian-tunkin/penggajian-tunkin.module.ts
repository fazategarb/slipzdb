import { Module } from '@nestjs/common';
import { PenggajianTunkinService } from './penggajian-tunkin.service';
import { PenggajianTunkinController } from './penggajian-tunkin.controller';

@Module({
  controllers: [PenggajianTunkinController],
  providers: [PenggajianTunkinService],
  exports: [PenggajianTunkinService],
})
export class PenggajianTunkinModule {}
