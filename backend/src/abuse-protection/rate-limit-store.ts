import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';

export const RATE_LIMIT_STORE = Symbol('RATE_LIMIT_STORE');

/**
 * Counts events per key with a sliding-window approximation: the current
 * fixed window's count plus the previous window's count weighted by how much
 * of it still overlaps the sliding window. Limits therefore don't reset all
 * at once on a window boundary.
 */
export interface RateLimitStore {
  /** Records one event and returns the estimated count including it. */
  hit(key: string, windowMs: number, now?: number): Promise<number>;
  /** Returns the estimated count without recording an event. */
  peek(key: string, windowMs: number, now?: number): Promise<number>;
  /** Forgets every recorded event for a key. */
  clear(key: string): Promise<void>;
}

function windowStartOf(now: number, windowMs: number): number {
  return Math.floor(now / windowMs) * windowMs;
}

function estimate(previous: number, current: number, now: number, windowMs: number): number {
  const elapsed = (now - windowStartOf(now, windowMs)) / windowMs;
  return Math.floor(previous * (1 - elapsed)) + current;
}

/** Process-local store: used by unit tests and as a fallback in scripts. */
export class InMemoryRateLimitStore implements RateLimitStore {
  private readonly counts = new Map<string, number>();

  async hit(key: string, windowMs: number, now = Date.now()): Promise<number> {
    const start = windowStartOf(now, windowMs);
    const slot = `${key}@${start}`;
    const current = (this.counts.get(slot) ?? 0) + 1;
    this.counts.set(slot, current);
    this.prune(now, windowMs);
    return estimate(this.counts.get(`${key}@${start - windowMs}`) ?? 0, current, now, windowMs);
  }

  async peek(key: string, windowMs: number, now = Date.now()): Promise<number> {
    const start = windowStartOf(now, windowMs);
    return estimate(
      this.counts.get(`${key}@${start - windowMs}`) ?? 0,
      this.counts.get(`${key}@${start}`) ?? 0,
      now,
      windowMs,
    );
  }

  async clear(key: string): Promise<void> {
    for (const slot of [...this.counts.keys()]) {
      if (slot.startsWith(`${key}@`)) this.counts.delete(slot);
    }
  }

  private prune(now: number, windowMs: number): void {
    if (this.counts.size < 10_000) return;
    for (const slot of [...this.counts.keys()]) {
      const start = Number(slot.slice(slot.lastIndexOf('@') + 1));
      if (start < now - 2 * windowMs) this.counts.delete(slot);
    }
  }
}

/**
 * PostgreSQL-backed store: limits survive restarts and are shared by every
 * backend instance. Each hit is one atomic upsert.
 */
@Injectable()
export class PrismaRateLimitStore implements RateLimitStore {
  private readonly logger = new Logger(PrismaRateLimitStore.name);
  private lastPrune = 0;

  constructor(private readonly prisma: PrismaService) {}

  async hit(key: string, windowMs: number, now = Date.now()): Promise<number> {
    const start = windowStartOf(now, windowMs);
    const rows = await this.prisma.$queryRaw<Array<{ count: number }>>(Prisma.sql`
      INSERT INTO "rate_limit_buckets" ("key", "window_start", "count", "expires_at")
      VALUES (${key}, ${new Date(start)}, 1, ${new Date(start + 2 * windowMs)})
      ON CONFLICT ("key", "window_start")
      DO UPDATE SET "count" = "rate_limit_buckets"."count" + 1
      RETURNING "count"
    `);
    const previous = await this.countAt(key, start - windowMs);
    void this.pruneExpired(now);
    return estimate(previous, Number(rows[0]?.count ?? 1), now, windowMs);
  }

  async peek(key: string, windowMs: number, now = Date.now()): Promise<number> {
    const start = windowStartOf(now, windowMs);
    const [previous, current] = await Promise.all([
      this.countAt(key, start - windowMs),
      this.countAt(key, start),
    ]);
    return estimate(previous, current, now, windowMs);
  }

  async clear(key: string): Promise<void> {
    await this.prisma.$executeRaw(Prisma.sql`
      DELETE FROM "rate_limit_buckets" WHERE "key" = ${key}
    `);
  }

  private async countAt(key: string, start: number): Promise<number> {
    const rows = await this.prisma.$queryRaw<Array<{ count: number }>>(Prisma.sql`
      SELECT "count" FROM "rate_limit_buckets"
      WHERE "key" = ${key} AND "window_start" = ${new Date(start)}
    `);
    return Number(rows[0]?.count ?? 0);
  }

  /** Deletes expired buckets at most once a minute per instance. */
  private async pruneExpired(now: number): Promise<void> {
    if (now - this.lastPrune < 60_000) return;
    this.lastPrune = now;
    try {
      await this.prisma.$executeRaw(Prisma.sql`
        DELETE FROM "rate_limit_buckets" WHERE "expires_at" < ${new Date(now)}
      `);
    } catch (error) {
      this.logger.warn(`Rate-limit pruning failed: ${(error as Error).message}`);
    }
  }
}
