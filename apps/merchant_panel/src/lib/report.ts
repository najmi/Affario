import type { MerchantReport, ReportMetrics } from "./api";

// ISO weekday order (Monday first), matching the backend's byWeekday array.
export const WEEKDAY_NAMES = [
  "الاثنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
  "الجمعة",
  "السبت",
  "الأحد",
];

const numberFormat = new Intl.NumberFormat("ar-LY-u-nu-latn");

export function formatNumber(value: number): string {
  return numberFormat.format(value);
}

export function periodLabel(days: number): string {
  if (days === 7) return "آخر 7 أيام";
  if (days === 90) return "آخر 3 أشهر";
  return "آخر 30 يوماً";
}

export type Change = { tone: "up" | "down" | "flat" | "new"; label: string } | null;

// Below this, a percentage exaggerates (1 → 3 would read "↑ 200%"), so the
// plain difference is shown instead.
const MIN_PREVIOUS_FOR_PERCENT = 10;

/** Compares with the previous period of the same length. */
export function changeFrom(current: number, previous: number): Change {
  if (current === 0 && previous === 0) return null;
  if (previous === 0) return { tone: "new", label: "جديد في هذه الفترة" };
  if (previous < MIN_PREVIOUS_FOR_PERCENT) {
    const difference = current - previous;
    if (difference === 0) return { tone: "flat", label: "مثل الفترة السابقة" };
    return difference > 0
      ? { tone: "up", label: `+${formatNumber(difference)} عن الفترة السابقة` }
      : { tone: "down", label: `−${formatNumber(Math.abs(difference))} عن الفترة السابقة` };
  }
  const percent = Math.round(((current - previous) / previous) * 100);
  if (percent === 0) return { tone: "flat", label: "مثل الفترة السابقة" };
  return percent > 0
    ? { tone: "up", label: `↑ ${formatNumber(percent)}% عن الفترة السابقة` }
    : { tone: "down", label: `↓ ${formatNumber(Math.abs(percent))}% عن الفترة السابقة` };
}

export function contacts(metrics: ReportMetrics): number {
  return metrics.whatsapp + metrics.calls;
}

export function totalInterest(metrics: ReportMetrics): number {
  return (
    metrics.offerOpens +
    metrics.storeOpens +
    metrics.directions +
    metrics.whatsapp +
    metrics.calls +
    metrics.shares +
    metrics.saves
  );
}

/** The busiest day and a two-hour window, or null when there is too little data. */
export function busiestTimes(report: MerchantReport): { day: string; hours: string } | null {
  const { byWeekday, byHour } = report.activity;
  const total = byWeekday.reduce((sum, value) => sum + value, 0);
  if (total < 10) return null;
  const dayIndex = byWeekday.indexOf(Math.max(...byWeekday));
  let bestStart = 0;
  let bestCount = -1;
  for (let hour = 0; hour < 24; hour += 1) {
    const count = byHour[hour] + byHour[(hour + 1) % 24];
    if (count > bestCount) {
      bestCount = count;
      bestStart = hour;
    }
  }
  return { day: WEEKDAY_NAMES[dayIndex], hours: hourRange(bestStart, (bestStart + 2) % 24) };
}

function hourLabel(hour: number): string {
  const period = hour < 12 ? "ص" : "م";
  const twelve = hour % 12 === 0 ? 12 : hour % 12;
  return `${twelve}${period}`;
}

function hourRange(start: number, end: number): string {
  return `${hourLabel(start)} – ${hourLabel(end)}`;
}

/**
 * A short Arabic summary the merchant can copy or send on WhatsApp. It only
 * states measured interest, never sales.
 */
export function reportSummaryText(report: MerchantReport, storeName?: string): string {
  const m = report.current;
  const lines: string[] = [];
  lines.push(`تقرير أفاريو${storeName ? ` – ${storeName}` : ""} (${periodLabel(report.period.days)})`);
  const rows: Array<[string, number]> = [
    ["ظهور عروضك", m.impressions],
    ["فتح تفاصيل العروض", m.offerOpens],
    ["الحفظ في المفضلة", m.saves],
    ["طلبات الاتجاه إلى متجرك", m.directions],
    ["رسائل واتساب", m.whatsapp],
    ["اتصالات", m.calls],
    ["مشاركات العروض", m.shares],
    ["متابعون جدد", m.newFollowers],
    ["زبائن قالوا إنهم جاؤوا من أفاريو", m.reportedVisits],
  ];
  for (const [label, value] of rows) {
    if (value > 0) lines.push(`• ${label}: ${formatNumber(value)}`);
  }
  if (report.followersTotal > 0) lines.push(`• مجموع متابعي متجرك: ${formatNumber(report.followersTotal)}`);
  const best = report.offers.find((offer) => offer.id === report.bestOfferId);
  if (best) lines.push(`أفضل عرض: ${best.title}`);
  if (report.unmetSearches.length > 0) {
    lines.push(
      `يبحث الناس على أفاريو عن: ${report.unmetSearches
        .slice(0, 3)
        .map((item) => item.query)
        .join("، ")}`,
    );
  }
  if (lines.length === 1) lines.push("لا توجد تفاعلات مسجلة بعد في هذه الفترة.");
  return lines.join("\n");
}
