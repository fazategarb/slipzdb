import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateInstansiSettingDto } from './dto/update-instansi-setting.dto';

@Injectable()
export class InstansiSettingService {
  constructor(private prisma: PrismaService) {}

  async getSetting() {
    let setting = await this.prisma.instansiSetting.findUnique({
      where: { id: 'default' },
    });

    if (!setting) {
      setting = await this.prisma.instansiSetting.create({
        data: {
          id: 'default',
          namaSatuan: 'SATUAN KERJA KEDINASAN',
          namaInstansi: 'MARKAS BESAR DINAS KEUANGAN',
          alamat: 'Jl. Protokol Kedinasan No. 1, Jakarta Pusat',
          telepon: '(021) 12345678',
          kotaTtd: 'Jakarta',
          namaBendahara: 'JURU BAYAR, S.E.',
          pangkatBendahara: 'KAPTEN',
          nrpBendahara: '1234567890',
          jabatanBendahara: 'Pekas / Juru Bayar',
        },
      });
    }

    return setting;
  }

  async updateSetting(dto: UpdateInstansiSettingDto) {
    return this.prisma.instansiSetting.upsert({
      where: { id: 'default' },
      update: { ...dto },
      create: {
        id: 'default',
        ...dto,
      },
    });
  }
}
