---
name: slipzdb-development
description: >-
  Standard development workflows, complete API documentation, Prisma 7 operations,
  and module standards for the backend service (slipzdb) built with NestJS,
  Prisma ORM 7, Neon DB (PostgreSQL), and JWT RBAC.
---

# Panduan Pengembangan Backend `slipzdb`

Repo `slipzdb` merupakan backend service untuk Aplikasi Slip Gaji & Tunkin Kedinasan yang dibangun dengan **NestJS 11**, **Prisma ORM 7**, dan **PostgreSQL (Neon DB)**.

---

## 1. Spesifikasi Tech Stack & Library

- **Framework**: NestJS 11 (Express platform)
- **Database ORM**: Prisma ORM v7.10.x
- **Database Engine**: PostgreSQL (Neon Serverless DB) via `@prisma/adapter-pg` & `pg`
- **Autentikasi & Otorisasi**: Custom `JwtAuthGuard` (Dual Auth: Bearer Header & Query String `?token=...`), `RolesGuard`, `bcrypt`
- **Tiga Peran Pengguna (RBAC)**:
  - `ADMIN`: Akses penuh ke seluruh menu, kelola user, dan pengaturan instansi.
  - `JURU_BAYAR`: Manajemen periode, personel, potongan, import Excel, dan cetak massal.
  - `PERSONEL`: Akses terbatas untuk melihat dan mencetak slip miliknya sendiri.
- **Validasi Data**: `class-validator` & `class-transformer` via global `ValidationPipe` (`whitelist: true`, `transform: true`)
- **Olah File Excel**: `exceljs` & `multer` (generate template dinamis & parsing impor)

---

## 2. Aturan Khusus Prisma ORM v7

Prisma 7 memiliki beberapa perubahan fundamental:

1. **`schema.prisma` Datasource**:
   - Properti `url = env("DATABASE_URL")` **tidak boleh** ditaruh di dalam `schema.prisma` (akan memicu error validasi `P1012`).
   - Hanya tentukan `provider = "postgresql"`:
     ```prisma
     datasource db {
       provider = "postgresql"
     }
     ```
2. **Koneksi Database di `prisma7.config.ts` (atau `prisma.config.ts`)**:
   - URL koneksi untuk CLI/Migrasi didefinisikan di file konfigurasi root:
     ```typescript
     import "dotenv/config";
     import { defineConfig } from "prisma/config";

     export default defineConfig({
       schema: "prisma/schema.prisma",
       migrations: {
         path: "prisma/migrations",
       },
       datasource: {
         url: process.env["DATABASE_URL"],
       },
     });
     ```
3. **Generator Block**:
   - Menggunakan provider `prisma-client` dengan output path eksplisit ke `../src/generated/prisma`:
     ```prisma
     generator client {
       provider = "prisma-client"
       output   = "../src/generated/prisma"
     }
     ```
4. **Instansiasi Client di `PrismaService`**:
   - Prisma Client v7 diinisialisasi menggunakan database driver adapter (`@prisma/adapter-pg`):
     ```typescript
     import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
     import { ConfigService } from '@nestjs/config';
     import { PrismaClient } from '../generated/prisma/client';
     import { PrismaPg } from '@prisma/adapter-pg';

     @Injectable()
     export class PrismaService extends (PrismaClient as new (...args: any[]) => PrismaClient) implements OnModuleInit, OnModuleDestroy {
       private readonly logger = new Logger(PrismaService.name);

       constructor(private configService: ConfigService) {
         const connectionString = configService.get<string>('DATABASE_URL') || process.env.DATABASE_URL;
         const adapter = new PrismaPg({ connectionString });
         super({ adapter });
       }

       async onModuleInit() {
         await this.$connect();
       }

       async onModuleDestroy() {
         await this.$disconnect();
       }
     }
     ```

---

## 3. Struktur Modul & Daftar Endpoint API

```text
src/
├── main.ts                       # Global prefix: /api, CORS, ValidationPipe
├── app.module.ts                 # Root module yang mendaftarkan seluruh sub-module
├── seed.ts                       # Database seeder (admin, jurubayar, instansi default)
├── prisma/                       # PrismaModule & PrismaService
├── common/
│   ├── decorators/               # @Roles(...), @CurrentUser(...)
│   └── guards/                   # JwtAuthGuard (dual auth), RolesGuard
├── auth/                         # POST /api/auth/login, GET /api/auth/me
├── users/                        # GET, POST /api/users, POST /api/users/create-for-personel
├── personel/                     # GET, POST, PATCH, DELETE /api/personel
├── periode/                      # GET, POST, PATCH /api/periode, GET /api/periode/active
├── master-potongan/              # GET, POST, PATCH, DELETE /api/master-potongan
├── penggajian-gaji/              # GET /template, POST /preview, POST /import, POST /manual
├── penggajian-tunkin/            # GET /template, POST /preview, POST /import, POST /manual
├── laporan/                      # GET /slip-gaji, GET /slip-tunkin, GET /slip-gabungan, GET /rekap-potongan, GET /rekap-gabungan
└── instansi-setting/             # GET, PATCH /api/instansi-setting
```

### Tabel Rangkuman Endpoint API:

| Endpoint | Method | Role | Keterangan |
|---|---|---|---|
| `/api/auth/login` | POST | Public | Login akun (Username atau NRP) & generate JWT token (`1d` / 24 jam) |
| `/api/auth/me` | GET | All Authenticated | Ambil profil user saat ini |
| `/api/auth/refresh` | POST | All Authenticated | Perpanjang sesi & terbitkan JWT baru (`1d`) saat user lanjutkan sesi |
| `/api/users` | GET, POST | `ADMIN` | Kelola akun operator |
| `/api/users/create-for-personel` | POST | `ADMIN`, `JURU_BAYAR` | Buat akun login mandiri untuk personel (username kustom opsional) |
| `/api/users/:id/username` | PATCH | `ADMIN`, `JURU_BAYAR` | Ubah username akun login personel |
| `/api/personel` | GET, POST | `ADMIN`, `JURU_BAYAR` | Pencarian, paginasi, dan tambah personel (NRP 6-19 digit, NoRek opsional 8-20 digit) |
| `/api/personel/template` | GET | `ADMIN`, `JURU_BAYAR` | Download template Excel Master Personel terisi data eksisting |
| `/api/personel/preview` | POST | `ADMIN`, `JURU_BAYAR` | Upload & validasi massal baris Master Personel (`BARU`/`UPDATE`/`SAMA`/`ERROR`) |
| `/api/personel/import` | POST | `ADMIN`, `JURU_BAYAR` | Batch upsert Master Personel dalam transaksi DB |
| `/api/personel/:id` | PATCH, DELETE | `ADMIN`, `JURU_BAYAR` | Edit & nonaktifkan personel |
| `/api/periode` | GET, POST, PATCH | `ADMIN`, `JURU_BAYAR` | Kelola periode bulanan & kunci periode |
| `/api/master-potongan` | GET, POST, PATCH, DELETE | `ADMIN`, `JURU_BAYAR` | Kelola master jenis potongan Gaji & Tunkin |
| `/api/penggajian-gaji/template` | GET | `ADMIN`, `JURU_BAYAR` | Download template Excel dinamis Potongan Gaji (opsional `?periodeId=...` untuk prefill data eksisting) |
| `/api/penggajian-gaji/preview` | POST | `ADMIN`, `JURU_BAYAR` | Upload & validasi baris Excel sebelum disimpan |
| `/api/penggajian-gaji/import` | POST | `ADMIN`, `JURU_BAYAR` | Batch upsert data gaji hasil validasi |
| `/api/penggajian-gaji/manual` | POST | `ADMIN`, `JURU_BAYAR` | Input manual perorangan |
| `/api/penggajian-tunkin/template` | GET | `ADMIN`, `JURU_BAYAR` | Download template Excel dinamis Potongan Tunkin (opsional `?periodeId=...` untuk prefill data eksisting) |
| `/api/penggajian-tunkin/preview` | POST | `ADMIN`, `JURU_BAYAR` | Upload & validasi baris Excel Tunkin |
| `/api/penggajian-tunkin/import` | POST | `ADMIN`, `JURU_BAYAR` | Batch upsert data tunkin hasil validasi |
| `/api/penggajian-tunkin/manual` | POST | `ADMIN`, `JURU_BAYAR` | Input manual perorangan |
| `/api/laporan/slip-gaji` | GET | All Authenticated | Cetak Slip Gaji (Satuan/Massal; Personel hanya slip miliknya) |
| `/api/laporan/slip-tunkin` | GET | All Authenticated | Cetak Slip Tunkin (Satuan/Massal; Personel hanya slip miliknya) |
| `/api/laporan/slip-gabungan` | GET | All Authenticated | Cetak Slip Gabungan 1 Lembar (Gaji + Tunkin) |
| `/api/laporan/rekap-potongan` | GET | `ADMIN`, `JURU_BAYAR` | Laporan rekap per jenis potongan |
| `/api/laporan/rekap-potongan/export-excel` | GET | `ADMIN`, `JURU_BAYAR` | Ekspor rekapitulasi potongan ke file Excel |
| `/api/laporan/rekap-gabungan` | GET | `ADMIN`, `JURU_BAYAR` | Rekapitulasi penggajian gabungan (Gaji + Tunkin) se-Satker |
| `/api/laporan/rekap-gabungan/export-excel` | GET | `ADMIN`, `JURU_BAYAR` | Ekspor rekapitulasi penggajian gabungan ke file Excel |
| `/api/instansi-setting` | GET, PATCH | `ADMIN` (PATCH) | Konfigurasi Kop Surat, logo, dan tanda tangan |

---

## 4. Mekanisme Dual Authentication pada `JwtAuthGuard`

Untuk mencegah error `401 Unauthorized` saat mengunduh file biner (Excel/PDF) melalui tab browser atau link eksternal:
- `JwtAuthGuard` memeriksa header `Authorization: Bearer <token>`.
- Jika tidak ada header, guard memeriksa query string parameter `?token=<token>`.

---

## 5. Perintah Pengembangan Utama

```bash
# Menjalankan server development
npm run start:dev

# Menjalankan seed data awal
npm run seed

# Menjalankan validasi schema Prisma
npx prisma validate

# Melakukan migrasi database
npx prisma migrate dev --name <nama_migrasi>

# Men-generate Prisma Client setelah schema berubah
npx prisma generate

# Membuka Prisma Studio (web visualizer database)
npx prisma studio

# Build produksi
npm run build
```
