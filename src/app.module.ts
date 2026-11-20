import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { PersonelModule } from './personel/personel.module';
import { InstansiSettingModule } from './instansi-setting/instansi-setting.module';
import { PeriodeModule } from './periode/periode.module';
import { MasterPotonganModule } from './master-potongan/master-potongan.module';
import { PenggajianGajiModule } from './penggajian-gaji/penggajian-gaji.module';
import { PenggajianTunkinModule } from './penggajian-tunkin/penggajian-tunkin.module';
import { LaporanModule } from './laporan/laporan.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    AuthModule,
    UsersModule,
    PersonelModule,
    InstansiSettingModule,
    PeriodeModule,
    MasterPotonganModule,
    PenggajianGajiModule,
    PenggajianTunkinModule,
    LaporanModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
