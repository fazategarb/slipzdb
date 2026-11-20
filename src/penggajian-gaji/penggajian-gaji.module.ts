import { Module } from '@nestjs/common';
import { PenggajianGajiService } from './penggajian-gaji.service';
import { PenggajianGajiController } from './penggajian-gaji.controller';

@Module({
  controllers: [PenggajianGajiController],
  providers: [PenggajianGajiService],
  exports: [PenggajianGajiService],
})
export class PenggajianGajiModule {}
