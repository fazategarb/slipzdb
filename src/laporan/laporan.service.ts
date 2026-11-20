import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Response } from 'express';
import * as ExcelJS from 'exceljs';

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
      orderBy: [{ personel: { pangkat: 'asc' } }, { personel: { nama: 'asc' } }],
    });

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
      orderBy: [{ personel: { pangkat: 'asc' } }, { personel: { nama: 'asc' } }],
    });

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
        orderBy: [
          { penggajianGaji: { personel: { pangkat: 'asc' } } },
          { penggajianGaji: { personel: { nama: 'asc' } } },
        ],
      });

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
        orderBy: [
          { penggajianTunkin: { personel: { pangkat: 'asc' } } },
          { penggajianTunkin: { personel: { nama: 'asc' } } },
        ],
      });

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
}
