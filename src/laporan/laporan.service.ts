import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Response } from 'express';
import * as ExcelJS from 'exceljs';
import { comparePersonelByHierarchy } from '../common/constants/pangkat.constant';

@Injectable()
export class LaporanService {
  constructor(private prisma: PrismaService) {}

  // Helper untuk mengubah angka nominal menjadi kalimat terbilang Rupiah
  terbilang(nilai: number): string {
    const angka = Math.floor(Math.abs(nilai));
    const bilangan = [
      '', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima',
      'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas'
    ];

    function sebut(n: number): string {
      if (n < 12) return bilangan[n];
      if (n < 20) return sebut(n - 10) + ' Belas';
      if (n < 100) return sebut(Math.floor(n / 10)) + ' Puluh ' + sebut(n % 10);
      if (n < 200) return 'Seratus ' + sebut(n - 100);
      if (n < 1000) return sebut(Math.floor(n / 100)) + ' Ratus ' + sebut(n % 100);
      if (n < 2000) return 'Seribu ' + sebut(n - 1000);
      if (n < 1000000) return sebut(Math.floor(n / 1000)) + ' Ribu ' + sebut(n % 1000);
      if (n < 1000000000) return sebut(Math.floor(n / 1000000)) + ' Juta ' + sebut(n % 1000000);
      if (n < 1000000000000) return sebut(Math.floor(n / 1000000000)) + ' Miliar ' + sebut(n % 1000000000);
      return '';
    }

    if (angka === 0) return 'Nol Rupiah';
    return (sebut(angka).replace(/\s+/g, ' ').trim()) + ' Rupiah';
  }

  async getSlipGaji(periodeId: string, personelId?: string) {
    const [setting, periode] = await Promise.all([
      this.prisma.instansiSetting.findUnique({ where: { id: 'default' } }),
      this.prisma.periodePenggajian.findUnique({ where: { id: periodeId } }),
    ]);

    if (!periode) {
      throw new NotFoundException('Periode penggajian tidak ditemukan');
    }

    const where: any = { periodeId };
    if (personelId) {
      where.personelId = personelId;
    }

    const penggajianList = await this.prisma.penggajianGaji.findMany({
      where,
      include: {
        personel: true,
        potongan: {
          include: {
            masterPotongan: true,
          },
          orderBy: { masterPotongan: { urutan: 'asc' } },
        },
      },
    });

    penggajianList.sort((a, b) => comparePersonelByHierarchy(a.personel, b.personel));

    const slips = penggajianList.map((item) => {
      const gajiBersihNum = Number(item.gajiBersih);
      return {
        id: item.id,
        periode: {
          id: periode.id,
          bulan: periode.bulan,
          tahun: periode.tahun,
        },
        personel: {
          id: item.personel.id,
          nrp: item.personel.nrp,
          nama: item.personel.nama,
          pangkat: item.personel.pangkat,
          korp: item.personel.korp || '-',
          jabatan: item.personel.jabatan || '-',
          noRekening: item.personel.noRekening || '-',
        },
        gajiKotor: Number(item.gajiKotor),
        potongan: item.potongan.map((p) => ({
          id: p.id,
          masterPotonganId: p.masterPotonganId,
          nama: p.masterPotongan.nama,
          kode: p.masterPotongan.kode,
          nominal: Number(p.nominal),
        })),
        totalPotongan: Number(item.totalPotongan),
        gajiBersih: gajiBersihNum,
        terbilang: this.terbilang(gajiBersihNum),
        instansi: setting,
      };
    });

    return slips;
  }

  async getSlipTunkin(periodeId: string, personelId?: string) {
    const [setting, periode] = await Promise.all([
      this.prisma.instansiSetting.findUnique({ where: { id: 'default' } }),
      this.prisma.periodePenggajian.findUnique({ where: { id: periodeId } }),
    ]);

    if (!periode) {
      throw new NotFoundException('Periode penggajian tidak ditemukan');
    }

    const where: any = { periodeId };
    if (personelId) {
      where.personelId = personelId;
    }

    const penggajianList = await this.prisma.penggajianTunkin.findMany({
      where,
      include: {
        personel: true,
        potongan: {
          include: {
            masterPotongan: true,
          },
          orderBy: { masterPotongan: { urutan: 'asc' } },
        },
      },
    });

    penggajianList.sort((a, b) => comparePersonelByHierarchy(a.personel, b.personel));

    const slips = penggajianList.map((item) => {
      const tunkinBersihNum = Number(item.tunkinBersih);
      return {
        id: item.id,
        periode: {
          id: periode.id,
          bulan: periode.bulan,
          tahun: periode.tahun,
        },
        personel: {
          id: item.personel.id,
          nrp: item.personel.nrp,
          nama: item.personel.nama,
          pangkat: item.personel.pangkat,
          korp: item.personel.korp || '-',
          jabatan: item.personel.jabatan || '-',
          noRekening: item.personel.noRekening || '-',
        },
        tunkinKotor: Number(item.tunkinKotor),
        potongan: item.potongan.map((p) => ({
          id: p.id,
          masterPotonganId: p.masterPotonganId,
          nama: p.masterPotongan.nama,
          kode: p.masterPotongan.kode,
          nominal: Number(p.nominal),
        })),
        totalPotongan: Number(item.totalPotongan),
        tunkinBersih: tunkinBersihNum,
        terbilang: this.terbilang(tunkinBersihNum),
        instansi: setting,
      };
    });

    return slips;
  }

  async getRekapPotongan(periodeId: string, masterPotonganId: string) {
    const [setting, periode, masterPotongan] = await Promise.all([
      this.prisma.instansiSetting.findUnique({ where: { id: 'default' } }),
      this.prisma.periodePenggajian.findUnique({ where: { id: periodeId } }),
      this.prisma.masterPotongan.findUnique({ where: { id: masterPotonganId } }),
    ]);

    if (!periode) throw new NotFoundException('Periode tidak ditemukan');
    if (!masterPotongan) throw new NotFoundException('Jenis Potongan tidak ditemukan');

    let rows: Array<{
      nrp: string;
      nama: string;
      pangkat: string;
      noRekening: string;
      nominal: number;
    }> = [];

    if (masterPotongan.kategori === 'GAJI') {
      const details = await this.prisma.detailPotonganGaji.findMany({
        where: {
          masterPotonganId,
          penggajianGaji: { periodeId },
          nominal: { gt: 0 },
        },
        include: {
          penggajianGaji: {
            include: { personel: true },
          },
        },
      });

      details.sort((a, b) =>
        comparePersonelByHierarchy(a.penggajianGaji.personel, b.penggajianGaji.personel),
      );

      rows = details.map((d) => ({
        nrp: d.penggajianGaji.personel.nrp,
        nama: d.penggajianGaji.personel.nama,
        pangkat: d.penggajianGaji.personel.pangkat,
        noRekening: d.penggajianGaji.personel.noRekening || '-',
        nominal: Number(d.nominal),
      }));
    } else {
      const details = await this.prisma.detailPotonganTunkin.findMany({
        where: {
          masterPotonganId,
          penggajianTunkin: { periodeId },
          nominal: { gt: 0 },
        },
        include: {
          penggajianTunkin: {
            include: { personel: true },
          },
        },
      });

      details.sort((a, b) =>
        comparePersonelByHierarchy(a.penggajianTunkin.personel, b.penggajianTunkin.personel),
      );

      rows = details.map((d) => ({
        nrp: d.penggajianTunkin.personel.nrp,
        nama: d.penggajianTunkin.personel.nama,
        pangkat: d.penggajianTunkin.personel.pangkat,
        noRekening: d.penggajianTunkin.personel.noRekening || '-',
        nominal: Number(d.nominal),
      }));
    }

    const totalNominal = rows.reduce((acc, curr) => acc + curr.nominal, 0);

    return {
      instansi: setting,
      periode,
      potongan: masterPotongan,
      rows,
      summary: {
        totalPersonel: rows.length,
        totalNominal,
        terbilangTotal: this.terbilang(totalNominal),
      },
    };
  }

  async exportRekapExcel(periodeId: string, masterPotonganId: string, res: Response) {
    const data = await this.getRekapPotongan(periodeId, masterPotonganId);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Rekap Potongan');

    // Judul Rekapitulasi
    worksheet.addRow([data.instansi?.namaSatuan?.toUpperCase() || 'SATUAN KERJA']);
    worksheet.addRow([`DAFTAR REKAPITULASI POTONGAN: ${data.potongan.nama.toUpperCase()}`]);
    worksheet.addRow([`PERIODE: BULAN ${data.periode.bulan} TAHUN ${data.periode.tahun}`]);
    worksheet.addRow([]);

    // Header Tabel
    const headerRow = worksheet.addRow(['No', 'NRP/NIP', 'Nama', 'Pangkat', 'No. Rekening', 'Nominal Potongan']);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1E293B' },
    };

    data.rows.forEach((r, idx) => {
      worksheet.addRow([idx + 1, r.nrp, r.nama, r.pangkat, r.noRekening, r.nominal]);
    });

    // Baris Total
    const totalRow = worksheet.addRow(['TOTAL', '', '', '', '', data.summary.totalNominal]);
    totalRow.font = { bold: true };
    worksheet.mergeCells(`A${totalRow.number}:E${totalRow.number}`);

    worksheet.columns.forEach((column) => {
      let maxLength = 10;
      column.eachCell?.({ includeEmpty: true }, (cell) => {
        const val = cell.value ? cell.value.toString() : '';
        if (val.length > maxLength) maxLength = val.length;
      });
      column.width = maxLength + 3;
    });

    const filename = `rekap_potongan_${data.potongan.kode}_${data.periode.bulan}_${data.periode.tahun}.xlsx`;
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    await workbook.xlsx.write(res);
    res.end();
  }

  async getSlipGabungan(periodeId: string, personelId?: string) {
    const [setting, periode] = await Promise.all([
      this.prisma.instansiSetting.findUnique({ where: { id: 'default' } }),
      this.prisma.periodePenggajian.findUnique({ where: { id: periodeId } }),
    ]);

    if (!periode) {
      throw new NotFoundException('Periode penggajian tidak ditemukan');
    }

    const where: any = { periodeId };
    if (personelId) {
      where.personelId = personelId;
    }

    const [gajiList, tunkinList, personels] = await Promise.all([
      this.prisma.penggajianGaji.findMany({
        where,
        include: {
          personel: true,
          potongan: {
            include: { masterPotongan: true },
            orderBy: { masterPotongan: { urutan: 'asc' } },
          },
        },
      }),
      this.prisma.penggajianTunkin.findMany({
        where,
        include: {
          personel: true,
          potongan: {
            include: { masterPotongan: true },
            orderBy: { masterPotongan: { urutan: 'asc' } },
          },
        },
      }),
      personelId
        ? this.prisma.personel.findMany({ where: { id: personelId } })
        : this.prisma.personel.findMany({
            where: { isActive: true },
          }),
    ]);

    personels.sort(comparePersonelByHierarchy);

    const gajiMap = new Map<string, (typeof gajiList)[0]>();
    gajiList.forEach((g) => gajiMap.set(g.personelId, g));

    const tunkinMap = new Map<string, (typeof tunkinList)[0]>();
    tunkinList.forEach((t) => tunkinMap.set(t.personelId, t));

    const combinedSlips = personels
      .map((p) => {
        const g = gajiMap.get(p.id);
        const t = tunkinMap.get(p.id);

        if (!g && !t && !personelId) return null;

        const gajiKotor = g ? Number(g.gajiKotor) : 0;
        const totalPotonganGaji = g ? Number(g.totalPotongan) : 0;
        const gajiBersih = g ? Number(g.gajiBersih) : 0;

        const tunkinKotor = t ? Number(t.tunkinKotor) : 0;
        const totalPotonganTunkin = t ? Number(t.totalPotongan) : 0;
        const tunkinBersih = t ? Number(t.tunkinBersih) : 0;

        const grandTotalKotor = gajiKotor + tunkinKotor;
        const grandTotalPotongan = totalPotonganGaji + totalPotonganTunkin;
        const grandTotalBersih = gajiBersih + tunkinBersih;

        return {
          id: `${p.id}_${periode.id}`,
          periode: {
            id: periode.id,
            bulan: periode.bulan,
            tahun: periode.tahun,
          },
          personel: {
            id: p.id,
            nrp: p.nrp,
            nama: p.nama,
            pangkat: p.pangkat,
            korp: p.korp || '-',
            jabatan: p.jabatan || '-',
            noRekening: p.noRekening || '-',
          },
          gaji: {
            gajiKotor,
            potongan: g
              ? g.potongan.map((pot) => ({
                  id: pot.id,
                  masterPotonganId: pot.masterPotonganId,
                  nama: pot.masterPotongan.nama,
                  kode: pot.masterPotongan.kode,
                  nominal: Number(pot.nominal),
                }))
              : [],
            totalPotongan: totalPotonganGaji,
            gajiBersih,
          },
          tunkin: {
            tunkinKotor,
            potongan: t
              ? t.potongan.map((pot) => ({
                  id: pot.id,
                  masterPotonganId: pot.masterPotonganId,
                  nama: pot.masterPotongan.nama,
                  kode: pot.masterPotongan.kode,
                  nominal: Number(pot.nominal),
                }))
              : [],
            totalPotongan: totalPotonganTunkin,
            tunkinBersih,
          },
          grandTotalKotor,
          grandTotalPotongan,
          grandTotalBersih,
          terbilang: this.terbilang(grandTotalBersih),
          instansi: setting,
        };
      })
      .filter((slip): slip is NonNullable<typeof slip> => slip !== null);

    return combinedSlips;
  }

  async getRekapGabungan(periodeId: string) {
    const [setting, periode, allPersonels, gajiList, tunkinList] = await Promise.all([
      this.prisma.instansiSetting.findUnique({ where: { id: 'default' } }),
      this.prisma.periodePenggajian.findUnique({ where: { id: periodeId } }),
      this.prisma.personel.findMany({
        where: { isActive: true },
      }),
      this.prisma.penggajianGaji.findMany({ where: { periodeId } }),
      this.prisma.penggajianTunkin.findMany({ where: { periodeId } }),
    ]);

    allPersonels.sort(comparePersonelByHierarchy);

    if (!periode) throw new NotFoundException('Periode tidak ditemukan');

    const gajiMap = new Map<string, (typeof gajiList)[0]>();
    gajiList.forEach((g) => gajiMap.set(g.personelId, g));

    const tunkinMap = new Map<string, (typeof tunkinList)[0]>();
    tunkinList.forEach((t) => tunkinMap.set(t.personelId, t));

    const rows = allPersonels
      .map((p) => {
        const g = gajiMap.get(p.id);
        const t = tunkinMap.get(p.id);

        if (!g && !t) return null;

        const gajiKotor = g ? Number(g.gajiKotor) : 0;
        const potonganGaji = g ? Number(g.totalPotongan) : 0;
        const gajiBersih = g ? Number(g.gajiBersih) : 0;

        const tunkinKotor = t ? Number(t.tunkinKotor) : 0;
        const potonganTunkin = t ? Number(t.totalPotongan) : 0;
        const tunkinBersih = t ? Number(t.tunkinBersih) : 0;

        const totalBersih = gajiBersih + tunkinBersih;

        return {
          personelId: p.id,
          nrp: p.nrp,
          nama: p.nama,
          pangkat: p.pangkat,
          korp: p.korp || '-',
          jabatan: p.jabatan || '-',
          noRekening: p.noRekening || '-',
          gajiKotor,
          potonganGaji,
          gajiBersih,
          tunkinKotor,
          potonganTunkin,
          tunkinBersih,
          totalBersih,
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);

    const summary = rows.reduce(
      (acc, curr) => {
        acc.totalGajiKotor += curr.gajiKotor;
        acc.totalPotonganGaji += curr.potonganGaji;
        acc.totalGajiBersih += curr.gajiBersih;
        acc.totalTunkinKotor += curr.tunkinKotor;
        acc.totalPotonganTunkin += curr.potonganTunkin;
        acc.totalTunkinBersih += curr.tunkinBersih;
        acc.grandTotalBersih += curr.totalBersih;
        return acc;
      },
      {
        totalPersonel: rows.length,
        totalGajiKotor: 0,
        totalPotonganGaji: 0,
        totalGajiBersih: 0,
        totalTunkinKotor: 0,
        totalPotonganTunkin: 0,
        totalTunkinBersih: 0,
        grandTotalBersih: 0,
        terbilangGrandTotal: '',
      },
    );

    summary.terbilangGrandTotal = this.terbilang(summary.grandTotalBersih);

    return {
      instansi: setting,
      periode,
      rows,
      summary,
    };
  }

  async exportRekapGabunganExcel(periodeId: string, res: Response) {
    const data = await this.getRekapGabungan(periodeId);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Rekap Penggajian Gabungan');

    // Header Instansi
    worksheet.addRow([data.instansi?.namaSatuan?.toUpperCase() || 'SATUAN KERJA KEDINASAN']);
    worksheet.addRow(['DAFTAR REKAPITULASI PENGGAJIAN GABUNGAN (GAJI DAN TUNJANGAN KINERJA)']);
    worksheet.addRow([`PERIODE: BULAN ${data.periode.bulan} TAHUN ${data.periode.tahun}`]);
    worksheet.addRow([]);

    // Multi-level Header
    const row5 = worksheet.addRow([
      'No',
      'NRP/NIP',
      'Nama Personel',
      'Pangkat',
      'No. Rekening',
      'GAJI INDUK',
      '',
      '',
      'TUNJANGAN KINERJA',
      '',
      '',
      'TOTAL BERSIH (Rp)',
    ]);

    const row6 = worksheet.addRow([
      '',
      '',
      '',
      '',
      '',
      'Gaji Kotor',
      'Potongan',
      'Gaji Bersih',
      'Tunkin Kotor',
      'Potongan',
      'Tunkin Bersih',
      '',
    ]);

    worksheet.mergeCells('A5:A6');
    worksheet.mergeCells('B5:B6');
    worksheet.mergeCells('C5:C6');
    worksheet.mergeCells('D5:D6');
    worksheet.mergeCells('E5:E6');
    worksheet.mergeCells('F5:H5');
    worksheet.mergeCells('I5:K5');
    worksheet.mergeCells('L5:L6');

    [row5, row6].forEach((row) => {
      row.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      row.alignment = { vertical: 'middle', horizontal: 'center' };
      row.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF1E293B' },
      };
    });

    data.rows.forEach((r, idx) => {
      worksheet.addRow([
        idx + 1,
        r.nrp,
        r.nama,
        r.pangkat,
        r.noRekening,
        r.gajiKotor,
        r.potonganGaji,
        r.gajiBersih,
        r.tunkinKotor,
        r.potonganTunkin,
        r.tunkinBersih,
        r.totalBersih,
      ]);
    });

    // Total Row
    const totalRow = worksheet.addRow([
      'TOTAL KESELURUHAN',
      '',
      '',
      '',
      '',
      data.summary.totalGajiKotor,
      data.summary.totalPotonganGaji,
      data.summary.totalGajiBersih,
      data.summary.totalTunkinKotor,
      data.summary.totalPotonganTunkin,
      data.summary.totalTunkinBersih,
      data.summary.grandTotalBersih,
    ]);
    totalRow.font = { bold: true };
    worksheet.mergeCells(`A${totalRow.number}:E${totalRow.number}`);
    totalRow.alignment = { vertical: 'middle' };

    // Format angka
    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber >= 7) {
        for (let col = 6; col <= 12; col++) {
          const cell = row.getCell(col);
          if (typeof cell.value === 'number') {
            cell.numFmt = '#,##0';
          }
        }
      }
    });

    // Auto-fit kolom
    worksheet.columns.forEach((column) => {
      let maxLength = 10;
      column.eachCell?.({ includeEmpty: true }, (cell) => {
        const val = cell.value ? cell.value.toString() : '';
        if (val.length > maxLength) maxLength = val.length;
      });
      column.width = Math.min(maxLength + 3, 30);
    });

    const filename = `rekap_penggajian_gabungan_${data.periode.bulan}_${data.periode.tahun}.xlsx`;
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    await workbook.xlsx.write(res);
    res.end();
  }
}
