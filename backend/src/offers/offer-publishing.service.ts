import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';

const PUBLIC_SWEEP_INTERVAL_MS = 60_000;

@Injectable()
export class OfferPublishingService {
  private lastPublicSweep: { day: string; at: number } | null = null;

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Public reads call this on every request. Expiry only changes once a day,
   * and public queries already filter by date, so sweeping on each request
   * only added a write to every read. Sweep at most once a minute per
   * process, and straight away when the UTC day changes.
   */
  async markExpiredOffersForPublicRead(now = new Date()): Promise<void> {
    const day = this.publishingDate(now);
    const at = Date.now();
    const last = this.lastPublicSweep;
    if (last && last.day === day && at - last.at < PUBLIC_SWEEP_INTERVAL_MS) {
      return;
    }
    this.lastPublicSweep = { day, at };
    try {
      await this.markExpiredOffers(now);
    } catch (error) {
      this.lastPublicSweep = last;
      throw error;
    }
  }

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
    const today = this.publishingDateValue(now);

    // Relation filters let the database check store, category and branch
    // status. Loading every active id and sending them back as IN lists cost
    // CPU on every public request and grew with the number of merchants.
    return {
      status: 'active',
      startDate: { lte: today },
      endDate: { gte: today },
      store: { status: 'active' },
      category: { status: 'active' },
      OR: [
        { scope: 'store', branchId: null },
        { scope: 'branch', branch: { status: 'active' } },
      ],
    };
  }

  async activationWhere(now = new Date()): Promise<Prisma.DealWhereInput> {
    const { status: _activeStatus, ...where } = await this.publishableWhere(now);
    return where;
  }

  publishingDate(now = new Date()): string {
    return this.dateOnly(now).toISOString().slice(0, 10);
  }

  private publishingDateValue(now: Date): Date {
    return new Date(`${this.publishingDate(now)}T00:00:00.000Z`);
  }

  private dateOnly(value: Date): Date {
    return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));
  }
}
