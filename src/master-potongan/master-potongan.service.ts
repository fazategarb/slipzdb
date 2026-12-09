import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMasterPotonganDto } from './dto/create-master-potongan.dto';
import { UpdateMasterPotonganDto } from './dto/update-master-potongan.dto';
import { KategoriPotongan } from '../generated/prisma/client';

@Injectable()
export class MasterPotonganService {
  constructor(private prisma: PrismaService) {}

  async findAll(kategori?: KategoriPotongan) {
    const where: any = { isActive: true };
    if (kategori) {
      where.kategori = kategori;
    }

    return this.prisma.masterPotongan.findMany({
      where,
      orderBy: [{ urutan: 'asc' }, { nama: 'asc' }],
    });
  }

  async findOne(id: string) {
    const potongan = await this.prisma.masterPotongan.findUnique({
      where: { id },
    });

    if (!potongan) {
      throw new NotFoundException('Data potongan tidak ditemukan');
    }

    return potongan;
  }

  async create(dto: CreateMasterPotonganDto) {
    const kodeUpper = dto.kode.trim().toUpperCase();
    const existing = await this.prisma.masterPotongan.findUnique({
      where: { kode: kodeUpper },
    });

    if (existing) {
      throw new ConflictException(`Kode potongan "${kodeUpper}" sudah digunakan`);
    }

    return this.prisma.masterPotongan.create({
      data: {
        nama: dto.nama.trim(),
        kode: kodeUpper,
        kategori: dto.kategori,
        deskripsi: dto.deskripsi?.trim() || null,
        grup: dto.grup?.trim() || null,
        urutan: dto.urutan ?? 0,
      },
    });
  }

  async update(id: string, dto: UpdateMasterPotonganDto) {
    await this.findOne(id);

    if (dto.kode) {
      const kodeUpper = dto.kode.trim().toUpperCase();
      const existing = await this.prisma.masterPotongan.findUnique({
        where: { kode: kodeUpper },
      });
      if (existing && existing.id !== id) {
        throw new ConflictException(`Kode potongan "${kodeUpper}" sudah digunakan oleh potongan lain`);
      }
      dto.kode = kodeUpper;
    }

    return this.prisma.masterPotongan.update({
      where: { id },
      data: {
        ...(dto.nama && { nama: dto.nama.trim() }),
        ...(dto.kode && { kode: dto.kode }),
        ...(dto.kategori && { kategori: dto.kategori }),
        ...(dto.deskripsi !== undefined && { deskripsi: dto.deskripsi?.trim() || null }),
        ...(dto.grup !== undefined && { grup: dto.grup?.trim() || null }),
        ...(dto.urutan !== undefined && { urutan: dto.urutan }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.masterPotongan.update({
      where: { id },
      data: { isActive: false },
    });
  }
}
