import {
  Injectable,
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePersonelDto } from './dto/create-personel.dto';
import { UpdatePersonelDto } from './dto/update-personel.dto';
import { QueryPersonelDto } from './dto/query-personel.dto';
import { ImportPersonelBatchDto } from './dto/import-personel.dto';
import {
  comparePersonelByHierarchy,
  findCanonicalKorp,
  findCanonicalPangkat,
  KORP_HIERARCHY,
  PANGKAT_HIERARCHY,
} from '../common/constants/pangkat.constant';
import * as ExcelJS from 'exceljs';
import type { Response } from 'express';

@Injectable()
export class PersonelService {
  constructor(private prisma: PrismaService) {}

  async findAll(query: QueryPersonelDto) {
    const { search, pangkat, page = 1, limit = 100 } = query;
    const skip = (page - 1) * limit;

    const where: any = { isActive: true };

    if (pangkat) {
      where.pangkat = { contains: pangkat, mode: 'insensitive' };
    }

    if (search) {
      where.OR = [
        { nama: { contains: search, mode: 'insensitive' } },
        { nrp: { contains: search, mode: 'insensitive' } },
        { jabatan: { contains: search, mode: 'insensitive' } },
        { noRekening: { contains: search, mode: 'insensitive' } },
      ];
    }

    const allMatching = await this.prisma.personel.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            username: true,
            isActive: true,
            role: true,
          },
        },
      },
    });

    allMatching.sort(comparePersonelByHierarchy);

    const total = allMatching.length;
    const data = allMatching.slice(skip, skip + limit);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const personel = await this.prisma.personel.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            isActive: true,
            role: true,
          },
        },
      },
    });

    if (!personel) {
      throw new NotFoundException('Data Personel tidak ditemukan');
    }

    return personel;
  }

  async findByNrp(nrp: string) {
    return this.prisma.personel.findUnique({
      where: { nrp },
    });
  }

  async create(dto: CreatePersonelDto) {
    const existing = await this.prisma.personel.findUnique({
      where: { nrp: dto.nrp },
    });

    if (existing) {
      throw new ConflictException(`Personel dengan NRP/NIP ${dto.nrp} sudah terdaftar`);
    }

    return this.prisma.personel.create({
      data: {
        nrp: dto.nrp.trim(),
        nama: dto.nama.trim(),
        pangkat: dto.pangkat.trim(),
        korp: dto.korp?.trim() || null,
        jabatan: dto.jabatan?.trim() || null,
        noRekening: dto.noRekening?.trim() || null,
      },
    });
  }

  async update(id: string, dto: UpdatePersonelDto) {
    await this.findOne(id);

    if (dto.nrp) {
      const existing = await this.prisma.personel.findUnique({
        where: { nrp: dto.nrp },
      });
      if (existing && existing.id !== id) {
        throw new ConflictException(`NRP/NIP ${dto.nrp} sudah digunakan oleh personel lain`);
      }
    }

    return this.prisma.personel.update({
      where: { id },
      data: {
        ...(dto.nrp && { nrp: dto.nrp.trim() }),
        ...(dto.nama && { nama: dto.nama.trim() }),
        ...(dto.pangkat && { pangkat: dto.pangkat.trim() }),
        ...(dto.korp !== undefined && { korp: dto.korp?.trim() || null }),
        ...(dto.jabatan !== undefined && { jabatan: dto.jabatan?.trim() || null }),
        ...(dto.noRekening !== undefined && { noRekening: dto.noRekening?.trim() || null }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            isActive: true,
          },
        },
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    // Soft delete personel dengan mengeset isActive ke false
    return this.prisma.personel.update({
      where: { id },
      data: { isActive: false },
    });
  }

  private extractCellText(cell: ExcelJS.Cell): string {
    const val = cell.value;
    if (val === null || val === undefined) return '';
    if (typeof val === 'string') return val.trim();
    if (typeof val === 'number') return String(val).trim();
    if (typeof val === 'object') {
      if ('richText' in val && Array.isArray(val.richText)) {
        return val.richText.map((r: any) => r.text || '').join('').trim();
      }
      if ('result' in val && val.result !== undefined && val.result !== null) {
        return String(val.result).trim();
      }
      if ('text' in val && val.text !== undefined) {
        return String(val.text).trim();
      }
    }
    return (cell.text || '').trim();
  }

  async generateTemplate(res: Response) {
    const personels = await this.prisma.personel.findMany({
      where: { isActive: true },
    });
    personels.sort(comparePersonelByHierarchy);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Data Personel');

    const headers = [
      'NRP/NIP',
      'Nama Lengkap',
      'Pangkat',
      'Korp',
      'Jabatan',
      'No Rekening',
    ];
    const headerRow = worksheet.addRow(headers);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF059669' }, // emerald-600
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

    // Format kolom NRP/NIP & No Rekening sebagai Teks agar angka panjang >15 digit & leading zero aman
    worksheet.getColumn(1).numFmt = '@';
    worksheet.getColumn(6).numFmt = '@';

    personels.forEach((p) => {
      const row = worksheet.addRow([
        String(p.nrp || ''),
        p.nama || '',
        p.pangkat || '',
        p.korp || '',
        p.jabatan || '',
        p.noRekening ? String(p.noRekening) : '',
      ]);
      row.getCell(1).numFmt = '@';
      row.getCell(6).numFmt = '@';
    });

    worksheet.columns = [
      { width: 24 },
      { width: 34 },
      { width: 16 },
      { width: 12 },
      { width: 28 },
      { width: 24 },
    ];

    // Worksheet kedua berisi referensi valid & panduan
    const refSheet = workbook.addWorksheet('Referensi Pangkat & Korp');
    const refHeader = refSheet.addRow([
      'Daftar Pangkat Resmi',
      'Daftar Korp Resmi',
      'Panduan Pengisian',
    ]);
    refHeader.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    refHeader.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1E293B' },
    };

    const notes = [
      '1. NRP/NIP wajib berupa angka 6 sampai 19 digit.',
      '2. Nama Lengkap & Pangkat wajib diisi.',
      '3. Korp opsional (kosongkan atau isi "-" untuk PNS).',
      '4. No Rekening opsional; jika diisi wajib angka 8 sampai 20 digit.',
      '5. Tambahkan personel baru di baris paling bawah pada sheet Data Personel.',
      '6. Format kolom NRP/NIP & No Rekening harus Teks agar tidak berubah menjadi E+.',
    ];

    const maxRows = Math.max(
      PANGKAT_HIERARCHY.length,
      KORP_HIERARCHY.length,
      notes.length,
    );
    for (let i = 0; i < maxRows; i++) {
      refSheet.addRow([
        PANGKAT_HIERARCHY[i] || '',
        KORP_HIERARCHY[i] || '',
        notes[i] || '',
      ]);
    }
    refSheet.columns = [{ width: 24 }, { width: 20 }, { width: 65 }];

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="template_master_personel.xlsx"',
    );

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
    const firstHeader = this.extractCellText(headerRow.getCell(1)).toUpperCase();
    if (!firstHeader.startsWith('NRP')) {
      throw new BadRequestException(
        'Format template tidak valid. Kolom pertama harus berupa NRP/NIP.',
      );
    }

    const allExisting = await this.prisma.personel.findMany();
    const existingMap = new Map<string, (typeof allExisting)[0]>();
    allExisting.forEach((p) => existingMap.set(p.nrp.trim(), p));

    const seenNrpInFile = new Set<string>();
    const previewRows: any[] = [];
    let newCount = 0;
    let updateCount = 0;
    let unchangedCount = 0;
    let errorCount = 0;

    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;

      const nrp = this.extractCellText(row.getCell(1));
      const nama = this.extractCellText(row.getCell(2));
      const pangkatRaw = this.extractCellText(row.getCell(3));
      const korpRaw = this.extractCellText(row.getCell(4));
      const jabatan = this.extractCellText(row.getCell(5));
      const noRekRaw = this.extractCellText(row.getCell(6));

      // Lewati baris kosong sepenuhnya
      if (!nrp && !nama && !pangkatRaw && !korpRaw && !jabatan && !noRekRaw) {
        return;
      }

      const errors: string[] = [];

      // Validasi NRP (wajib 6-19 digit angka)
      if (!nrp) {
        errors.push('NRP/NIP wajib diisi');
      } else if (!/^\d{6,19}$/.test(nrp)) {
        errors.push('NRP/NIP wajib berupa angka 6-19 digit');
      } else if (seenNrpInFile.has(nrp)) {
        errors.push(`NRP/NIP ${nrp} duplikat di dalam file Excel`);
      }

      if (nrp) {
        seenNrpInFile.add(nrp);
      }

      if (!nama) {
        errors.push('Nama Lengkap wajib diisi');
      }

      const canonicalPangkat = findCanonicalPangkat(pangkatRaw);
      if (!pangkatRaw) {
        errors.push('Pangkat wajib diisi');
      } else if (!canonicalPangkat) {
        errors.push(`Pangkat "${pangkatRaw}" tidak valid`);
      }

      let canonicalKorp: string | null = null;
      if (korpRaw && korpRaw !== '-') {
        canonicalKorp = findCanonicalKorp(korpRaw);
        if (!canonicalKorp) {
          errors.push(`Korp "${korpRaw}" tidak valid`);
        }
      }

      const cleanedNoRek = noRekRaw === '-' ? '' : noRekRaw;
      if (cleanedNoRek && !/^\d{8,20}$/.test(cleanedNoRek)) {
        errors.push('No Rekening harus berupa angka 8-20 digit');
      }

      const existing = nrp ? existingMap.get(nrp) : undefined;
      let status: 'BARU' | 'UPDATE' | 'SAMA' | 'ERROR';

      if (errors.length > 0) {
        status = 'ERROR';
        errorCount++;
      } else if (!existing) {
        status = 'BARU';
        newCount++;
      } else {
        const isChanged =
          existing.nama.trim() !== nama ||
          (existing.pangkat || '') !== (canonicalPangkat || '') ||
          (existing.korp || null) !== (canonicalKorp || null) ||
          (existing.jabatan || null) !== (jabatan || null) ||
          (existing.noRekening || null) !== (cleanedNoRek || null) ||
          !existing.isActive;

        if (isChanged) {
          status = 'UPDATE';
          updateCount++;
        } else {
          status = 'SAMA';
          unchangedCount++;
        }
      }

      previewRows.push({
        rowNumber,
        nrp,
        nama,
        pangkat: canonicalPangkat || pangkatRaw,
        korp: canonicalKorp || (korpRaw === '-' ? '' : korpRaw) || null,
        jabatan: jabatan || null,
        noRekening: cleanedNoRek || null,
        status,
        isValid: errors.length === 0,
        errors,
      });
    });

    return {
      summary: {
        totalRows: previewRows.length,
        newCount,
        updateCount,
        unchangedCount,
        validCount: newCount + updateCount,
        errorCount,
      },
      rows: previewRows,
    };
  }

  async importBatch(dto: ImportPersonelBatchDto) {
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('Tidak ada data personel yang dikirim untuk disimpan');
    }

    return this.prisma.$transaction(async (tx) => {
      let createdCount = 0;
      let updatedCount = 0;

      for (const item of dto.items) {
        const nrp = item.nrp.trim();
        const nama = item.nama.trim();
        const canonicalPangkat = findCanonicalPangkat(item.pangkat);
        if (!canonicalPangkat) {
          throw new BadRequestException(`Pangkat "${item.pangkat}" pada NRP ${nrp} tidak valid`);
        }

        let canonicalKorp: string | null = null;
        if (item.korp && item.korp.trim() && item.korp.trim() !== '-') {
          canonicalKorp = findCanonicalKorp(item.korp);
          if (!canonicalKorp) {
            throw new BadRequestException(`Korp "${item.korp}" pada NRP ${nrp} tidak valid`);
          }
        }

        const jabatan = item.jabatan?.trim() || null;
        const noRekening = item.noRekening?.trim() || null;

        const existing = await tx.personel.findUnique({ where: { nrp } });
        if (existing) {
          await tx.personel.update({
            where: { nrp },
            data: {
              nama,
              pangkat: canonicalPangkat,
              korp: canonicalKorp,
              jabatan,
              noRekening,
              isActive: true,
            },
          });
          updatedCount++;
        } else {
          await tx.personel.create({
            data: {
              nrp,
              nama,
              pangkat: canonicalPangkat,
              korp: canonicalKorp,
              jabatan,
              noRekening,
              isActive: true,
            },
          });
          createdCount++;
        }
      }

      return {
        message: `Berhasil memproses ${createdCount + updatedCount} data personel (${createdCount} baru, ${updatedCount} diperbarui)`,
        createdCount,
        updatedCount,
        totalSaved: createdCount + updatedCount,
      };
    });
  }
}
