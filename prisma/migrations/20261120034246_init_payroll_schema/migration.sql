-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'JURU_BAYAR', 'PERSONEL');

-- CreateEnum
CREATE TYPE "KategoriPotongan" AS ENUM ('GAJI', 'TUNKIN');

-- CreateEnum
CREATE TYPE "StatusPeriode" AS ENUM ('DRAFT', 'AKTIF', 'TERKUNCI');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'PERSONEL',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "personelId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "personel" (
    "id" TEXT NOT NULL,
    "nrp" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "pangkat" TEXT NOT NULL,
    "korp" TEXT,
    "jabatan" TEXT,
    "noRekening" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "personel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "periode_penggajian" (
    "id" TEXT NOT NULL,
    "bulan" INTEGER NOT NULL,
    "tahun" INTEGER NOT NULL,
    "status" "StatusPeriode" NOT NULL DEFAULT 'AKTIF',
    "keterangan" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "periode_penggajian_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "master_potongan" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "kode" TEXT NOT NULL,
    "kategori" "KategoriPotongan" NOT NULL,
    "deskripsi" TEXT,
    "urutan" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "master_potongan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "penggajian_gaji" (
    "id" TEXT NOT NULL,
    "periodeId" TEXT NOT NULL,
    "personelId" TEXT NOT NULL,
    "gajiKotor" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "totalPotongan" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "gajiBersih" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "catatan" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "penggajian_gaji_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "detail_potongan_gaji" (
    "id" TEXT NOT NULL,
    "penggajianGajiId" TEXT NOT NULL,
    "masterPotonganId" TEXT NOT NULL,
    "nominal" DECIMAL(15,2) NOT NULL DEFAULT 0,

    CONSTRAINT "detail_potongan_gaji_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "penggajian_tunkin" (
    "id" TEXT NOT NULL,
    "periodeId" TEXT NOT NULL,
    "personelId" TEXT NOT NULL,
    "tunkinKotor" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "totalPotongan" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "tunkinBersih" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "catatan" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "penggajian_tunkin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "detail_potongan_tunkin" (
    "id" TEXT NOT NULL,
    "penggajianTunkinId" TEXT NOT NULL,
    "masterPotonganId" TEXT NOT NULL,
    "nominal" DECIMAL(15,2) NOT NULL DEFAULT 0,

    CONSTRAINT "detail_potongan_tunkin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "instansi_setting" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "namaSatuan" TEXT NOT NULL DEFAULT 'SATUAN KERJA CONTOH',
    "namaInstansi" TEXT NOT NULL DEFAULT 'MARKAS BESAR / DINAS',
    "alamat" TEXT DEFAULT 'Jl. Protokol No. 1',
    "telepon" TEXT,
    "logoUrl" TEXT,
    "kotaTtd" TEXT NOT NULL DEFAULT 'Jakarta',
    "namaBendahara" TEXT NOT NULL DEFAULT 'NAMA BENDAHARA, S.E.',
    "pangkatBendahara" TEXT NOT NULL DEFAULT 'KAPTEN',
    "nrpBendahara" TEXT NOT NULL DEFAULT '123456789',
    "jabatanBendahara" TEXT NOT NULL DEFAULT 'Pekas / Juru Bayar',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "instansi_setting_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");

-- CreateIndex
CREATE UNIQUE INDEX "users_personelId_key" ON "users"("personelId");

-- CreateIndex
CREATE UNIQUE INDEX "personel_nrp_key" ON "personel"("nrp");

-- CreateIndex
CREATE UNIQUE INDEX "periode_penggajian_bulan_tahun_key" ON "periode_penggajian"("bulan", "tahun");

-- CreateIndex
CREATE UNIQUE INDEX "master_potongan_kode_key" ON "master_potongan"("kode");

-- CreateIndex
CREATE UNIQUE INDEX "penggajian_gaji_periodeId_personelId_key" ON "penggajian_gaji"("periodeId", "personelId");

-- CreateIndex
CREATE UNIQUE INDEX "detail_potongan_gaji_penggajianGajiId_masterPotonganId_key" ON "detail_potongan_gaji"("penggajianGajiId", "masterPotonganId");

-- CreateIndex
CREATE UNIQUE INDEX "penggajian_tunkin_periodeId_personelId_key" ON "penggajian_tunkin"("periodeId", "personelId");

-- CreateIndex
CREATE UNIQUE INDEX "detail_potongan_tunkin_penggajianTunkinId_masterPotonganId_key" ON "detail_potongan_tunkin"("penggajianTunkinId", "masterPotonganId");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_personelId_fkey" FOREIGN KEY ("personelId") REFERENCES "personel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penggajian_gaji" ADD CONSTRAINT "penggajian_gaji_periodeId_fkey" FOREIGN KEY ("periodeId") REFERENCES "periode_penggajian"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penggajian_gaji" ADD CONSTRAINT "penggajian_gaji_personelId_fkey" FOREIGN KEY ("personelId") REFERENCES "personel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "detail_potongan_gaji" ADD CONSTRAINT "detail_potongan_gaji_penggajianGajiId_fkey" FOREIGN KEY ("penggajianGajiId") REFERENCES "penggajian_gaji"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "detail_potongan_gaji" ADD CONSTRAINT "detail_potongan_gaji_masterPotonganId_fkey" FOREIGN KEY ("masterPotonganId") REFERENCES "master_potongan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penggajian_tunkin" ADD CONSTRAINT "penggajian_tunkin_periodeId_fkey" FOREIGN KEY ("periodeId") REFERENCES "periode_penggajian"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penggajian_tunkin" ADD CONSTRAINT "penggajian_tunkin_personelId_fkey" FOREIGN KEY ("personelId") REFERENCES "personel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "detail_potongan_tunkin" ADD CONSTRAINT "detail_potongan_tunkin_penggajianTunkinId_fkey" FOREIGN KEY ("penggajianTunkinId") REFERENCES "penggajian_tunkin"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "detail_potongan_tunkin" ADD CONSTRAINT "detail_potongan_tunkin_masterPotonganId_fkey" FOREIGN KEY ("masterPotonganId") REFERENCES "master_potongan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
