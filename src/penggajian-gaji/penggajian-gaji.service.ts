import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateManualGajiDto, ImportGajiBatchDto } from './dto/gaji.dto';
import { KategoriPotongan, Prisma } from '../generated/prisma/client';
import * as ExcelJS from 'exceljs';
import { Response } from 'express';
import { comparePersonelByHierarchy } from '../common/constants/pangkat.constant';

@Injectable()
export class PenggajianGajiService {
  constructor(private prisma: PrismaService) {}

  async findAllByPeriode(periodeId: string, search?: string) {
    const where: any = { periodeId };

    if (search) {
      where.personel = {
        OR: [
          { nama: { contains: search, mode: 'insensitive' } },
          { nrp: { contains: search, mode: 'insensitive' } },
          { pangkat: { contains: search, mode: 'insensitive' } },
        ],
      };
    }

    const records = await this.prisma.penggajianGaji.findMany({
      where,
      include: {
        personel: true,
        potongan: {
          include: {
            masterPotongan: true,
          },
        },
      },
    });

    return records.sort((a, b) => comparePersonelByHierarchy(a.personel, b.personel));
  }

  async generateTemplate(res: Response, periodeId?: string) {
    const [personels, masterPotongans, periode] = await Promise.all([
      this.prisma.personel.findMany({
        where: { isActive: true },
      }),
      this.prisma.masterPotongan.findMany({
        where: { kategori: KategoriPotongan.GAJI, isActive: true },
        orderBy: { urutan: 'asc' },
      }),
      periodeId ? this.prisma.periodePenggajian.findUnique({ where: { id: periodeId } }) : null,
    ]);

    personels.sort(comparePersonelByHierarchy);

    const existingGajiList = periodeId
      ? await this.prisma.penggajianGaji.findMany({
          where: { periodeId },
          include: { potongan: true },
        })
      : [];

    // Petakan data eksisting jika ada
    const existingMap = new Map<
      string,
      { gajiKotor: number; potonganMap: Map<string, number> }
    >();

    if (existingGajiList && existingGajiList.length > 0) {
      existingGajiList.forEach((g) => {
        const pMap = new Map<string, number>();
        g.potongan.forEach((p) => {
          pMap.set(p.masterPotonganId, Number(p.nominal));
        });
        existingMap.set(g.personelId, {
          gajiKotor: Number(g.gajiKotor),
          potonganMap: pMap,
        });
      });
    }

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Potongan Gaji');

    // Buat Headers
    const headers = ['NRP', 'Nama', 'Pangkat', 'Gaji Kotor'];
    masterPotongans.forEach((mp) => {
      headers.push(`${mp.nama} [${mp.kode}]`);
    });

    const headerRow = worksheet.addRow(headers);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1E293B' }, // slate-800
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

    // Isi Baris Personel
    personels.forEach((p) => {
      const existing = existingMap.get(p.id);
      const gajiKotorVal = existing ? existing.gajiKotor : 0;
      const rowData: any[] = [p.nrp, p.nama, p.pangkat, gajiKotorVal];

      masterPotongans.forEach((mp) => {
        const nominal = existing ? existing.potonganMap.get(mp.id) || 0 : 0;
        rowData.push(nominal);
      });
      worksheet.addRow(rowData);
    });

    // Auto-fit kolom
    worksheet.columns.forEach((column) => {
      let maxLength = 12;
      column.eachCell?.({ includeEmpty: true }, (cell) => {
        const val = cell.value ? cell.value.toString() : '';
        if (val.length > maxLength) maxLength = val.length;
      });
      column.width = maxLength + 3;
    });

    const filename = periode
      ? `template_potongan_gaji_periode_${periode.bulan}_${periode.tahun}.xlsx`
      : 'template_potongan_gaji.xlsx';

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    await workbook.xlsx.write(res);
    res.end();
  }

  async previewExcel(file: Express.Multer.File) {
    if (!file || !file.buffer) {
      throw new BadRequestException('File Excel wajib diunggah');
    }

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(file.buffer as any);
    const worksheet = workbook.worksheets[0];

    if (!worksheet) {
      throw new BadRequestException('Lembar kerja Excel kosong');
    }

    const headerRow = worksheet.getRow(1);
    const headerValues: string[] = [];
    headerRow.eachCell((cell) => {
      headerValues.push(cell.value ? cell.value.toString().trim() : '');
    });

    if (headerValues.length < 4 || headerValues[0].toUpperCase() !== 'NRP') {
      throw new BadRequestException(
        'Format template tidak valid. Kolom pertama harus berupa NRP.',
      );
    }

    const [allPersonel, allPotongan] = await Promise.all([
      this.prisma.personel.findMany({ where: { isActive: true } }),
      this.prisma.masterPotongan.findMany({
        where: { kategori: KategoriPotongan.GAJI, isActive: true },
      }),
    ]);

    const personelMap = new Map<string, (typeof allPersonel)[0]>();
    allPersonel.forEach((p) => personelMap.set(p.nrp.trim(), p));

    // Petakan kolom potongan
    const potonganColumns: Array<{ index: number; potongan: (typeof allPotongan)[0] }> = [];
    for (let i = 4; i < headerValues.length; i++) {
      const h = headerValues[i];
      // Cari master potongan yang cocok (berdasarkan kode di dalam kurung [KODE] atau nama)
      const matched = allPotongan.find((mp) => {
        return h.includes(`[${mp.kode}]`) || h.toLowerCase() === mp.nama.toLowerCase();
      });
      if (matched) {
        potonganColumns.push({ index: i + 1, potongan: matched });
      }
    }

    const previewRows: any[] = [];
    let validCount = 0;
    let errorCount = 0;

    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return; // Lewati header

      const nrpRaw = row.getCell(1).value?.toString().trim();
      if (!nrpRaw) return; // Lewati baris kosong

      const namaCell = row.getCell(2).value?.toString().trim() || '';
      const pangkatCell = row.getCell(3).value?.toString().trim() || '';
      const gajiKotorRaw = Number(row.getCell(4).value) || 0;

      const matchedPersonel = personelMap.get(nrpRaw);
      const errors: string[] = [];

      if (!matchedPersonel) {
        errors.push(`NRP ${nrpRaw} tidak ditemukan dalam Master Personel`);
      }

      if (isNaN(gajiKotorRaw) || gajiKotorRaw < 0) {
        errors.push('Nilai Gaji Kotor harus berupa angka valid');
      }

      const potonganData: Record<string, { nama: string; nominal: number }> = {};
      let totalPotongan = 0;

      potonganColumns.forEach(({ index, potongan }) => {
        const val = Number(row.getCell(index).value) || 0;
        potonganData[potongan.id] = {
          nama: potongan.nama,
          nominal: val,
        };
        totalPotongan += val;
      });

      const gajiBersih = Math.max(0, gajiKotorRaw - totalPotongan);
      const isValid = errors.length === 0;

      if (isValid) validCount++;
      else errorCount++;

      previewRows.push({
        rowNumber,
        nrp: nrpRaw,
        nama: matchedPersonel ? matchedPersonel.nama : namaCell,
        pangkat: matchedPersonel ? matchedPersonel.pangkat : pangkatCell,
        personelId: matchedPersonel?.id || null,
        gajiKotor: gajiKotorRaw,
        potongan: potonganData,
        totalPotongan,
        gajiBersih,
        isValid,
        errors,
      });
    });

    return {
      summary: {
        totalRows: previewRows.length,
        validCount,
        errorCount,
        detectedPotonganColumns: potonganColumns.map((pc) => pc.potongan.nama),
      },
      rows: previewRows,
    };
  }

  async importBatch(dto: ImportGajiBatchDto) {
    const periode = await this.prisma.periodePenggajian.findUnique({
      where: { id: dto.periodeId },
    });

    if (!periode) {
      throw new NotFoundException('Periode penggajian tidak ditemukan');
    }

    if (periode.status === 'TERKUNCI') {
      throw new BadRequestException('Periode penggajian ini sudah terkunci dan tidak dapat diubah');
    }

    const allPersonels = await this.prisma.personel.findMany({
      where: { isActive: true },
    });
    const personelMap = new Map<string, string>();
    allPersonels.forEach((p) => personelMap.set(p.nrp.trim(), p.id));

    // Lakukan eksekusi dalam transaksi
    return this.prisma.$transaction(async (tx) => {
      let savedCount = 0;

      for (const item of dto.items) {
        const personelId = personelMap.get(item.nrp.trim());
        if (!personelId) continue;

        let totalPotongan = 0;
        const potonganEntries = Object.entries(item.potongan || {});
        potonganEntries.forEach(([_, val]) => {
          totalPotongan += Number(val) || 0;
        });

        const gajiKotor = new Prisma.Decimal(item.gajiKotor || 0);
        const totalPotonganDec = new Prisma.Decimal(totalPotongan);
        const gajiBersih = new Prisma.Decimal(
          Math.max(0, Number(gajiKotor) - totalPotongan),
        );

        // Upsert Penggajian Gaji
        const gajiRecord = await tx.penggajianGaji.upsert({
          where: {
            periodeId_personelId: {
              periodeId: dto.periodeId,
              personelId,
            },
          },
          update: {
            gajiKotor,
            totalPotongan: totalPotonganDec,
            gajiBersih,
            catatan: item.catatan || null,
          },
          create: {
            periodeId: dto.periodeId,
            personelId,
            gajiKotor,
            totalPotongan: totalPotonganDec,
            gajiBersih,
            catatan: item.catatan || null,
          },
        });

        // Hapus detail lama jika ada, lalu masukkan yang baru
        await tx.detailPotonganGaji.deleteMany({
          where: { penggajianGajiId: gajiRecord.id },
        });

        if (potonganEntries.length > 0) {
          const detailData = potonganEntries.map(([masterPotonganId, nominal]) => ({
            penggajianGajiId: gajiRecord.id,
            masterPotonganId,
            nominal: new Prisma.Decimal(nominal || 0),
          }));

          await tx.detailPotonganGaji.createMany({
            data: detailData,
          });
        }

        savedCount++;
      }

      return {
        message: `Berhasil mengimpor data gaji untuk ${savedCount} personel`,
        savedCount,
      };
    });
  }

  async createManual(dto: CreateManualGajiDto) {
    const { periodeId, item } = dto;
    const periode = await this.prisma.periodePenggajian.findUnique({
      where: { id: periodeId },
    });

    if (!periode) {
      throw new NotFoundException('Periode penggajian tidak ditemukan');
    }

    if (periode.status === 'TERKUNCI') {
      throw new BadRequestException('Periode penggajian terkunci');
    }

    const potonganEntries = Object.entries(item.potongan || {});
    let totalPotongan = 0;
    potonganEntries.forEach(([_, val]) => {
      totalPotongan += Number(val) || 0;
    });

    const gajiKotor = new Prisma.Decimal(item.gajiKotor || 0);
    const totalPotonganDec = new Prisma.Decimal(totalPotongan);
    const gajiBersih = new Prisma.Decimal(Math.max(0, Number(gajiKotor) - totalPotongan));

    return this.prisma.$transaction(async (tx) => {
      const gajiRecord = await tx.penggajianGaji.upsert({
        where: {
          periodeId_personelId: {
            periodeId,
            personelId: item.personelId,
          },
        },
        update: {
          gajiKotor,
          totalPotongan: totalPotonganDec,
          gajiBersih,
          catatan: item.catatan || null,
        },
        create: {
          periodeId,
          personelId: item.personelId,
          gajiKotor,
          totalPotongan: totalPotonganDec,
          gajiBersih,
          catatan: item.catatan || null,
        },
      });

      await tx.detailPotonganGaji.deleteMany({
        where: { penggajianGajiId: gajiRecord.id },
      });

      if (potonganEntries.length > 0) {
        await tx.detailPotonganGaji.createMany({
          data: potonganEntries.map(([masterPotonganId, nominal]) => ({
            penggajianGajiId: gajiRecord.id,
            masterPotonganId,
            nominal: new Prisma.Decimal(nominal || 0),
          })),
        });
      }

      return gajiRecord;
    });
  }

  async delete(id: string) {
    return this.prisma.penggajianGaji.delete({
      where: { id },
    });
  }
}
