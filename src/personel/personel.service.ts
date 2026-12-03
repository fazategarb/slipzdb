import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePersonelDto } from './dto/create-personel.dto';
import { UpdatePersonelDto } from './dto/update-personel.dto';
import { QueryPersonelDto } from './dto/query-personel.dto';
import { comparePersonelByHierarchy } from '../common/constants/pangkat.constant';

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
}
