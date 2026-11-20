import 'dotenv/config';
import { PrismaClient } from './generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';

async function seed() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error('DATABASE_URL belum dikonfigurasi di .env');
    process.exit(1);
  }

  const adapter = new PrismaPg({ connectionString });
  const prisma = new PrismaClient({ adapter });

  console.log('--- Memulai Seeding Database ---');

  try {
    // 1. Seed Instansi Setting
    const existingSetting = await prisma.instansiSetting.findUnique({
      where: { id: 'default' },
    });

    if (!existingSetting) {
      await prisma.instansiSetting.create({
        data: {
          id: 'default',
          namaSatuan: 'KOMANDO DAERAH MILITER / SATUAN KERJA',
          namaInstansi: 'KORPS KEUANGAN',
          alamat: 'Jl. Merdeka No. 10, Jakarta',
          telepon: '(021) 555-0199',
          kotaTtd: 'Jakarta',
          namaBendahara: 'KASIMIN, S.E., M.M.',
          pangkatBendahara: 'MAYOR CKU',
          nrpBendahara: '11020034560181',
          jabatanBendahara: 'Pekas / Juru Bayar Pengeluaran',
        },
      });
      console.log('✔ Instansi setting berhasil diinisialisasi');
    } else {
      console.log('ℹ Instansi setting sudah ada');
    }

    // 2. Seed Default Admin User
    const existingAdmin = await prisma.user.findUnique({
      where: { username: 'admin' },
    });

    if (!existingAdmin) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await prisma.user.create({
        data: {
          username: 'admin',
          password: hashedPassword,
          role: 'ADMIN',
          isActive: true,
        },
      });
      console.log('✔ User Admin awal berhasil dibuat: username=admin, password=admin123');
    } else {
      console.log('ℹ User admin sudah terdaftar');
    }

    // 3. Seed Default Juru Bayar User
    const existingJuruBayar = await prisma.user.findUnique({
      where: { username: 'jurubayar' },
    });

    if (!existingJuruBayar) {
      const hashedPassword = await bcrypt.hash('bayar123', 10);
      await prisma.user.create({
        data: {
          username: 'jurubayar',
          password: hashedPassword,
          role: 'JURU_BAYAR',
          isActive: true,
        },
      });
      console.log('✔ User Juru Bayar awal berhasil dibuat: username=jurubayar, password=bayar123');
    } else {
      console.log('ℹ User jurubayar sudah terdaftar');
    }

    console.log('--- Seeding Selesai Sukses! ---');
  } catch (error) {
    console.error('Error saat seeding database:', error);
  } finally {
    await prisma.$disconnect();
  }
}

seed();
