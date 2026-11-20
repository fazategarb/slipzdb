import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePeriodeDto } from './dto/create-periode.dto';
import { UpdatePeriodeDto } from './dto/update-periode.dto';
import { StatusPeriode } from '../generated/prisma/client';

@Injectable()
export class PeriodeService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.periodePenggajian.findMany({
      include: {
        _count: {
          select: {
            penggajianGaji: true,
            penggajianTunkin: true,
          },
        },
      },
      orderBy: [{ tahun: 'desc' }, { bulan: 'desc' }],
    });
  }

  async findActive() {
    return this.prisma.periodePenggajian.findFirst({
      where: { status: StatusPeriode.AKTIF },
      orderBy: [{ tahun: 'desc' }, { bulan: 'desc' }],
    });
  }

  async findOne(id: string) {
    const periode = await this.prisma.periodePenggajian.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            penggajianGaji: true,
            penggajianTunkin: true,
          },
        },
      },
    });

    if (!periode) {
      throw new NotFoundException('Periode penggajian tidak ditemukan');
    }

    return periode;
  }

  async create(dto: CreatePeriodeDto) {
    const existing = await this.prisma.periodePenggajian.findUnique({
      where: {
        bulan_tahun: {
          bulan: dto.bulan,
          tahun: dto.tahun,
        },
      },
    });

    if (existing) {
      throw new ConflictException(`Periode bulan ${dto.bulan} tahun ${dto.tahun} sudah pernah dibuat`);
    }

    return this.prisma.periodePenggajian.create({
      data: {
        bulan: dto.bulan,
        tahun: dto.tahun,
        status: dto.status || StatusPeriode.AKTIF,
        keterangan: dto.keterangan || null,
      },
    });
  }

  async update(id: string, dto: UpdatePeriodeDto) {
    await this.findOne(id);
    return this.prisma.periodePenggajian.update({
      where: { id },
      data: {
        ...(dto.status && { status: dto.status }),
        ...(dto.keterangan !== undefined && { keterangan: dto.keterangan }),
      },
    });
  }
}
