import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { AbuseProtectionService } from "../abuse-protection/abuse-protection.service";
import { AuditLogsService } from "../audit-logs/audit-logs.service";
import { AuthPrincipal } from "../common/types/auth-principal";
import { PrismaService } from "../database/prisma.service";

export const OFFER_REPORT_REASONS = [
  "offer_ended",
  "wrong_price",
  "wrong_location",
  "store_not_responding",
  "unclear_info",
  "other",
] as const;
export type OfferReportReason = (typeof OFFER_REPORT_REASONS)[number];

export const OFFER_REPORT_STATUSES = ["open", "resolved", "dismissed"] as const;
export type OfferReportStatus = (typeof OFFER_REPORT_STATUSES)[number];

const MAX_NOTES = 300;
const MAX_GROUPS = 100;
const LATEST_NOTES_PER_OFFER = 3;

interface RequestContext {
  requestId?: string;
  ipAddress?: string;
  userAgent?: string;
}

export type OfferReportGroup = {
  offerId: string;
  offerTitle: string;
  offerStatus: string;
  offerEndDate: string;
  storeId: string;
  storeName: string;
  total: number;
  byReason: Partial<Record<OfferReportReason, number>>;
  latestNotes: Array<{ reason: string; notes: string; createdAt: string }>;
  firstReportedAt: string;
  lastReportedAt: string;
};

export type MerchantOfferReport = {
  offerId: string;
  offerTitle: string;
  total: number;
  byReason: Partial<Record<OfferReportReason, number>>;
  latestNote: string | null;
};

/** Removes phone numbers and links people may paste into a note. */
export function cleanReportNotes(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const cleaned = raw
    .replace(/https?:\/\/\S+|www\.\S+/giu, " [رابط] ")
    .replace(/(?:\+?\d[\s-]?){7,}/gu, " [رقم] ")
    .replace(/\s+/gu, " ")
    .trim()
    .slice(0, MAX_NOTES);
  return cleaned.length > 0 ? cleaned : null;
}

@Injectable()
export class OfferReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly abuse: AbuseProtectionService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  /** A customer reports a problem with a public offer. No sign-in needed. */
  async create(
    offerId: string,
    reason: OfferReportReason,
    notes: string | undefined,
    ipAddress?: string,
    sessionId?: string,
  ): Promise<{ received: true }> {
    await this.abuse.assertEngagementEventAllowed("offer-report", ipAddress, offerId, sessionId);
    // Active and paused offers can be opened from a link, so both can be reported.
    const offer = await this.prisma.deal.findFirst({
      where: { id: offerId, status: { in: ["active", "paused"] }, store: { status: "active" } },
      select: { id: true },
    });
    if (!offer) throw new NotFoundException();
    await this.prisma.dealReport.create({
      data: {
        dealId: offerId,
        reportType: reason,
        notes: cleanReportNotes(notes),
        status: "open",
      },
    });
    return { received: true };
  }

  /** Reports grouped by offer, the most reported first. */
  async list(status: OfferReportStatus = "open"): Promise<{ groups: OfferReportGroup[]; openTotal: number }> {
    const [rows, openTotal] = await Promise.all([
      this.prisma.$queryRaw<Array<{
        deal_id: string;
        report_type: string;
        count: number;
        first_at: Date;
        last_at: Date;
      }>>`
        SELECT deal_id, report_type, COUNT(*)::int AS count,
          MIN(created_at) AS first_at, MAX(created_at) AS last_at
        FROM deal_reports
        WHERE status = ${status}
        GROUP BY deal_id, report_type`,
      this.prisma.dealReport.count({ where: { status: "open" } }),
    ]);

    const byOffer = new Map<string, { total: number; byReason: Record<string, number>; first: Date; last: Date }>();
    for (const row of rows) {
      const entry = byOffer.get(row.deal_id) ?? { total: 0, byReason: {}, first: row.first_at, last: row.last_at };
      const count = Number(row.count);
      entry.total += count;
      entry.byReason[row.report_type] = (entry.byReason[row.report_type] ?? 0) + count;
      if (row.first_at < entry.first) entry.first = row.first_at;
      if (row.last_at > entry.last) entry.last = row.last_at;
      byOffer.set(row.deal_id, entry);
    }
    const offerIds = [...byOffer.entries()]
      .sort(([, a], [, b]) => b.total - a.total || b.last.getTime() - a.last.getTime())
      .slice(0, MAX_GROUPS)
      .map(([id]) => id);
    if (offerIds.length === 0) return { groups: [], openTotal };

    const [offers, notes] = await Promise.all([
      this.prisma.deal.findMany({
        where: { id: { in: offerIds } },
        select: { id: true, title: true, status: true, endDate: true, storeId: true },
      }),
      this.prisma.$queryRaw<Array<{ deal_id: string; report_type: string; notes: string; created_at: Date }>>`
        SELECT deal_id, report_type, notes, created_at FROM (
          SELECT deal_id, report_type, notes, created_at,
            ROW_NUMBER() OVER (PARTITION BY deal_id ORDER BY created_at DESC) AS position
          FROM deal_reports
          WHERE status = ${status}
            AND notes IS NOT NULL
            AND deal_id IN (${Prisma.join(offerIds.map((id) => Prisma.sql`${id}::uuid`))})
        ) latest
        WHERE position <= ${LATEST_NOTES_PER_OFFER}`,
    ]);
    const stores = await this.prisma.store.findMany({
      where: { id: { in: [...new Set(offers.map((offer) => offer.storeId))] } },
      select: { id: true, nameAr: true },
    });
    const storeNames = new Map(stores.map((store) => [store.id, store.nameAr]));
    const offerById = new Map(offers.map((offer) => [offer.id, offer]));
    const notesByOffer = new Map<string, OfferReportGroup["latestNotes"]>();
    for (const note of notes) {
      const list = notesByOffer.get(note.deal_id) ?? [];
      list.push({ reason: note.report_type, notes: note.notes, createdAt: note.created_at.toISOString() });
      notesByOffer.set(note.deal_id, list);
    }

    const groups: OfferReportGroup[] = [];
    for (const offerId of offerIds) {
      const offer = offerById.get(offerId);
      const entry = byOffer.get(offerId);
      if (!offer || !entry) continue;
      groups.push({
        offerId,
        offerTitle: offer.title,
        offerStatus: offer.status,
        offerEndDate: offer.endDate.toISOString().slice(0, 10),
        storeId: offer.storeId,
        storeName: storeNames.get(offer.storeId) ?? "",
        total: entry.total,
        byReason: entry.byReason as OfferReportGroup["byReason"],
        latestNotes: notesByOffer.get(offerId) ?? [],
        firstReportedAt: entry.first.toISOString(),
        lastReportedAt: entry.last.toISOString(),
      });
    }
    return { groups, openTotal };
  }

  /** Closes every open report on an offer: fixed ("resolved") or not a real problem ("dismissed"). */
  async close(
    admin: AuthPrincipal,
    offerId: string,
    outcome: "resolved" | "dismissed",
    context: RequestContext,
  ): Promise<{ closed: number }> {
    const result = await this.prisma.dealReport.updateMany({
      where: { dealId: offerId, status: "open" },
      data: { status: outcome, resolvedByAdminUserId: admin.id, updatedAt: new Date() },
    });
    if (result.count === 0) throw new NotFoundException();
    await this.auditLogs.recordAdminAction({
      action: outcome === "resolved" ? "offer_reports_resolved" : "offer_reports_dismissed",
      principal: admin,
      entityType: "deal",
      entityId: offerId,
      oldValue: { status: "open", reports: result.count },
      newValue: { status: outcome },
      requestId: context.requestId,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
    });
    return { closed: result.count };
  }

  /**
   * Open reports on the merchant's own offers, so they can fix an ended or
   * wrong offer themselves. Notes are already stripped of numbers and links.
   */
  async openForStore(storeId: string): Promise<MerchantOfferReport[]> {
    const rows = await this.prisma.$queryRaw<Array<{ deal_id: string; title: string; report_type: string; count: number }>>`
      SELECT r.deal_id, d.title, r.report_type, COUNT(*)::int AS count
      FROM deal_reports r
      JOIN deals d ON d.id = r.deal_id
      WHERE d.store_id = ${storeId}::uuid AND r.status = 'open'
      GROUP BY r.deal_id, d.title, r.report_type`;
    if (rows.length === 0) return [];
    const byOffer = new Map<string, MerchantOfferReport>();
    for (const row of rows) {
      const entry = byOffer.get(row.deal_id) ?? { offerId: row.deal_id, offerTitle: row.title, total: 0, byReason: {}, latestNote: null };
      const count = Number(row.count);
      entry.total += count;
      entry.byReason[row.report_type as OfferReportReason] = count;
      byOffer.set(row.deal_id, entry);
    }
    const notes = await this.prisma.dealReport.findMany({
      where: { dealId: { in: [...byOffer.keys()] }, status: "open", notes: { not: null } },
      orderBy: { createdAt: "desc" },
      select: { dealId: true, notes: true },
      take: 50,
    });
    for (const note of notes) {
      const entry = byOffer.get(note.dealId);
      if (entry && !entry.latestNote) entry.latestNote = note.notes;
    }
    return [...byOffer.values()].sort((a, b) => b.total - a.total);
  }
}
