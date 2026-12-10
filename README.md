# SLIPZDB — Backend Service Aplikasi Slip Gaji & Tunkin

Backend REST API untuk sistem informasi penggajian dan tunjangan kinerja kedinasan (**SLIPZ APP**), dibangun menggunakan **NestJS 11**, **Prisma ORM v7**, **PostgreSQL (Neon DB default / PostgreSQL Lokal)**, dan **ExcelJS**.

---

## 1. Prasyarat Sistem

Pastikan perangkat pengembangan Anda telah terpasang:
1. **Node.js (Versi LTS yang disarankan: v20.x atau v22.x)**
   - Unduh installer resmi dari [https://nodejs.org/](https://nodejs.org/).
   - Pilih **LTS**, jalankan installer, dan pastikan opsi *"Add to PATH"* aktif.
   - Verifikasi instalasi melalui terminal (PowerShell / CMD / Bash):
     ```bash
     node -v
     npm -v
     ```
2. **Git** (untuk clone repositori dan version control): [https://git-scm.com/](https://git-scm.com/).
3. **Database PostgreSQL** (pilih salah satu):
   - **Opsi A (Default)**: Akun **Neon PostgreSQL** serverless di [https://console.neon.tech/](https://console.neon.tech/).
   - **Opsi B (Lokal / Tanpa Neon DB)**: **PostgreSQL Lokal** ([https://www.postgresql.org/download/](https://www.postgresql.org/download/)) — cocok untuk pengembangan offline atau server lokal tanpa mengubah kode aplikasi.

---

## 2. Langkah Setup Database PostgreSQL

### Opsi A (Default): Neon PostgreSQL (Cloud Serverless)

1. Buka [https://console.neon.tech/](https://console.neon.tech/) dan masuk (dapat memakai akun GitHub/Google).
2. Klik **New Project**, beri nama project (misal: `slipzdb`), pilih region terdekat (misal Singapore `ap-southeast-1`), lalu klik **Create Project**.
3. Pada halaman **Dashboard / Connection Details**, salin **Connection String** PostgreSQL (pilih opsi *Pooled connection* atau *Direct*, pastikan berakhiran `?sslmode=require`):
   ```text
   postgresql://<user>:<password>@<endpoint-host>.aws.neon.tech/<dbname>?sslmode=require
   ```

### Opsi B (Alternatif Tanpa Neon DB): PostgreSQL Lokal

Karena `slipzdb` menggunakan provider PostgreSQL standar dan driver adapter `@prisma/adapter-pg`, Anda bisa memakai PostgreSQL yang terpasang langsung di komputer/server lokal **tanpa mengubah satu baris kode atau skema Prisma pun**.

1. **Instal PostgreSQL Server** dari [https://www.postgresql.org/download/](https://www.postgresql.org/download/) (sertakan **pgAdmin 4** bila menggunakan Windows installer). Saat instalasi, catat username superuser (default `postgres`), **password**, dan port (default `5432`).
2. **Pastikan service PostgreSQL berjalan**, lalu buat database kosong bernama `slipzdb`:
   - **Melalui Terminal** (`psql` / `createdb`):
     ```bash
     createdb -U postgres slipzdb
     ```
     *(Alternatif di dalam shell `psql -U postgres`: jalankan `CREATE DATABASE slipzdb;`)*
   - **Atau melalui pgAdmin 4**: buka server lokal -> klik kanan **Databases** -> **Create** -> **Database...** -> isi nama `slipzdb` -> **Save**.
3. **Siapkan Connection String Lokal** (umumnya tanpa `?sslmode=require` karena koneksi lokal non-SSL):
   ```text
   postgresql://postgres:<password_postgres>@localhost:5432/slipzdb
   ```
   *(Jika port PostgreSQL lokal Anda bukan `5432`, atau memakai user/nama database lain, sesuaikan pada string di atas).*

---

## 3. Langkah Instalasi & Menjalankan Project Lokal

### A. Masuk ke Folder Repo & Install Dependencies
```bash
cd slipzdb
npm install
```

### B. Konfigurasi File `.env`
Salin template `.env.example` menjadi `.env`:
```bash
# Windows PowerShell / Linux / macOS
cp .env.example .env
```
Buka file `slipzdb/.env` dan sesuaikan isinya (gunakan `DATABASE_URL` dari Neon DB atau PostgreSQL Lokal):
```env
PORT=4000
# Opsi A (Default - Neon DB):
DATABASE_URL="postgresql://<user>:<password>@<neon-host>/<dbname>?sslmode=require"
# Opsi B (PostgreSQL Lokal - hapus '#' di bawah dan beri '#' pada Opsi A jika memakai DB lokal):
# DATABASE_URL="postgresql://postgres:<password>@localhost:5432/slipzdb"
JWT_SECRET="ganti_dengan_string_acak_minimal_32_karakter"
JWT_EXPIRES_IN="1d"
```
> **Catatan Sesi (`JWT_EXPIRES_IN="1d"`)**: Token JWT diset berdurasi 1 hari (24 jam) dan diperpanjang otomatis lewat endpoint `POST /api/auth/refresh` saat user memilih melanjutkan sesi pada dialog idle frontend.

### C. Migrasi Database & Generate Prisma Client (Prisma ORM v7)
> [!IMPORTANT]
> Proyek ini menggunakan **Prisma ORM v7**. Konfigurasi datasource URL berada di `prisma7.config.ts` (bukan di `prisma/schema.prisma`), sehingga setiap perintah CLI Prisma **wajib** menyertakan `--config prisma7.config.ts`.

Jalankan perintah berikut secara berurutan:
```bash
# 1. Validasi struktur schema.prisma
npx prisma validate --config prisma7.config.ts

# 2. Terapkan seluruh migrasi tabel ke database PostgreSQL (Neon atau Lokal)
npx prisma migrate deploy --config prisma7.config.ts

# 3. Generate Prisma Client ke src/generated/prisma
npx prisma generate --config prisma7.config.ts
```
*(Jika Anda membuat perubahan pada `prisma/schema.prisma` di masa mendatang, gunakan `npx prisma migrate dev --name <nama_migrasi> --config prisma7.config.ts`.)*

### D. Seeding Data Awal (Akun Admin, Juru Bayar, & Instansi Default)
Jalankan seeder agar database langsung memiliki akun untuk login pertama kali:
```bash
npm run seed
```
Akun default yang dibuat oleh `src/seed.ts`:
| Role | Username | Password Default |
|---|---|---|
| `ADMIN` | `admin` | `admin123` |
| `JURU_BAYAR` | `jurubayar` | `bayar123` |

### E. Menjalankan Server Development
```bash
npm run start:dev
```
Jika berhasil, terminal akan menampilkan:
`Aplikasi Backend Slipz berjalan di: http://localhost:4000/api`

---

## 4. Perintah Harian & Production Build

```bash
# Development mode (hot reload)
npm run start:dev

# Build aplikasi ke folder dist/ (TypeScript check + Nest build)
npm run build

# Menjalankan hasil build produksi
npm run start:prod

# Membuka Prisma Studio (antarmuka visual database)
npx prisma studio --config prisma7.config.ts

# Menjalankan unit test / linter
npm run test
npm run lint
```

---

## 5. Arsitektur Modul & Fitur Utama Backend

```text
src/
├── main.ts                       # Global prefix `/api`, ValidationPipe (`whitelist`, `transform`), CORS
├── app.module.ts                 # Root module
├── seed.ts                       # Seeder user & instansi default
├── prisma/                       # PrismaService dengan adapter @prisma/adapter-pg
├── common/
│   ├── constants/pangkat.constant.ts # Hierarki Pangkat TNI/PNS & Korp + normalisasi kanonik
│   ├── decorators/               # @Roles(...), @CurrentUser(...)
│   └── guards/                   # JwtAuthGuard (Dual Auth Header & ?token=), RolesGuard
├── auth/                         # POST /api/auth/login (Username/NRP), GET /me, POST /refresh
├── users/                        # Kelola operator, aktivasi akun personel, PATCH /:id/username
├── personel/                     # CRUD Personel + GET /template, POST /preview, POST /import (Excel)
├── master-potongan/              # CRUD jenis potongan dinamis (GAJI/TUNKIN) + kolom `grup` slip
├── periode/                      # Kelola periode bulanan (DRAFT / AKTIF / TERKUNCI)
├── penggajian-gaji/              # Template prefill eksisting, preview/import Excel, input/edit manual
├── penggajian-tunkin/            # Template prefill eksisting, preview/import Excel, input/edit manual
├── laporan/                      # Slip Gaji/Tunkin/Gabungan, Rekap Potongan & Rekap Gabungan (JSON/Excel)
└── instansi-setting/             # Pengaturan kop instansi, bendahara, & ttdUrl digital
```

### Aturan Validasi & Keamanan Penting
- **NRP / NIP**: Wajib angka `6–19 digit` (`/^\d{6,19}$/`).
- **Nomor Rekening**: Opsional; jika diisi wajib angka `8–20 digit` (`/^\d{8,20}$/`).
- **Perhitungan Bersih**: `Gaji/Tunkin Bersih = Kotor - Total Potongan` (nilai minus tidak di-clamp ke 0 agar laporan akuntansi slip akurat).
- **Prisma v7 Warning**: Jangan pernah menambahkan `url = env("DATABASE_URL")` di `prisma/schema.prisma` karena akan memicu error validasi `P1012`. Selalu gunakan `prisma7.config.ts`.
