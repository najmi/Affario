import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class OfferPublishingService {
  constructor(private readonly prisma: PrismaService) {}

  async markExpiredOffers(now = new Date()): Promise<number> {
    const result = await this.prisma.deal.updateMany({
      where: {
        status: { in: ['pending_review', 'active', 'paused'] },
        endDate: { lt: this.dateOnly(now) },
      },
      data: { status: 'expired', updatedAt: now },
    });
    return result.count;
  }

  async findPublishableOffers(now = new Date()) {
    return this.prisma.deal.findMany({
      where: await this.publishableWhere(now),
      orderBy: { createdAt: 'desc' },
    });
  }

  async publishableWhere(now = new Date()): Promise<Prisma.DealWhereInput> {
    const today = this.dateOnly(now);
    const [stores, categories, branches] = await Promise.all([
      this.prisma.store.findMany({ where: { status: 'active' }, select: { id: true } }),
      this.prisma.category.findMany({ where: { status: 'active' }, select: { id: true } }),
      this.prisma.branch.findMany({ where: { status: 'active' }, select: { id: true } }),
    ]);

    return {
      status: 'active',
      startDate: { lte: today },
      endDate: { gte: today },
      storeId: { in: stores.map((store) => store.id) },
      categoryId: { in: categories.map((category) => category.id) },
      OR: [
        { branchId: null },
        { scope: { not: 'branch' } },
        { branchId: { in: branches.map((branch) => branch.id) } },
      ],
    };
  }

  private dateOnly(value: Date): Date {
    return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));
  }
}
