"use client";

import { useCallback, useEffect, useState } from "react";
import { MerchantLayout } from "@/components/MerchantLayout";
import { VisitCounter } from "@/components/VisitCounter";
import {
  MerchantReport,
  ReportMetrics,
  ReportPeriodDays,
  merchantApi,
} from "@/lib/api";
import {
  WEEKDAY_NAMES,
  busiestTimes,
  changeFrom,
  formatNumber,
  periodLabel,
  reportSummaryText,
  totalInterest,
} from "@/lib/report";
import { loadMerchantSession } from "@/lib/session";

const PERIODS: ReportPeriodDays[] = [7, 30, 90];
// The Libyan week starts on Saturday; byWeekday is Monday-first.
const DISPLAY_WEEKDAYS = [5, 6, 0, 1, 2, 3, 4];

type MetricDefinition = {
  key: keyof ReportMetrics;
  label: string;
  help: string;
  strong?: boolean;
};

const METRICS: MetricDefinition[] = [
  { key: "impressions", label: "ظهور عروضك", help: "مرات ظهور بطاقات عروضك على شاشات الناس" },
  { key: "offerOpens", label: "فتح تفاصيل العروض", help: "مرات فتح صفحة العرض" },
  { key: "storeOpens", label: "فتح صفحة المتجر", help: "مرات فتح صفحة متجرك" },
  { key: "saves", label: "الحفظ في المفضلة", help: "مرات حفظ عروضك للرجوع إليها" },
  { key: "directions", label: "طلبات الاتجاه", help: "ضغطات على زر الاتجاه إلى متجرك", strong: true },
  { key: "whatsapp", label: "رسائل واتساب", help: "ضغطات على زر واتساب لمراسلتك", strong: true },
  { key: "shares", label: "مشاركات", help: "مرات ضغط زر المشاركة على عروضك أو متجرك" },
  { key: "newFollowers", label: "متابعون جدد", help: "أشخاص بدأوا متابعة متجرك" },
  { key: "reportedVisits", label: "زبائن من أفاريو", help: "زبائن سجلتهم بزر «زبون من أفاريو»", strong: true },
];

export default function AnalyticsPage() {
  const [days, setDays] = useState<ReportPeriodDays>(30);
  const [report, setReport] = useState<MerchantReport | null>(null);
  const [storeName, setStoreName] = useState<string | undefined>();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async (period: ReportPeriodDays) => {
    const session = loadMerchantSession();
    if (!session?.accessToken) {
      setError("انتهت الجلسة، يرجى تسجيل الدخول من جديد");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const [nextReport, store] = await Promise.all([
        merchantApi.report(session.accessToken, period),
        merchantApi.store(session.accessToken).catch(() => null),
      ]);
      setReport(nextReport);
      setStoreName(store?.nameAr ?? undefined);
    } catch {
      setError("تعذر تحميل التقرير حالياً.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(days);
  }, [days, load]);

  const summary = report ? reportSummaryText(report, storeName) : "";

  async function copySummary() {
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <MerchantLayout title="تقرير الأداء" eyebrow="ما يحدث لعروضك على أفاريو">
      <div className="grid report-page">
        <section className="card report-toolbar">
          <div>
            <h2>الفترة</h2>
            <p className="helper">نقارن كل رقم بالفترة السابقة بنفس الطول.</p>
          </div>
          <div className="status-filter-row" role="group" aria-label="اختيار الفترة">
            {PERIODS.map((period) => (
              <button
                key={period}
                type="button"
                className={`filter-button${period === days ? " active-filter" : ""}`}
                aria-pressed={period === days}
                onClick={() => setDays(period)}
              >
                {periodLabel(period)}
              </button>
            ))}
          </div>
        </section>

        <VisitCounter onChange={() => void load(days)} />

        {error ? <p className="error-message">{error}</p> : null}
        {loading && !report ? <p className="helper">جاري تحميل التقرير...</p> : null}

        {report ? (
          <>
            {totalInterest(report.current) === 0 && report.current.impressions === 0 ? (
              <p className="helper">
                لا توجد تفاعلات مسجلة في هذه الفترة بعد. أضف عروضاً بصور واضحة
                وأسعار محددة ليبدأ الناس بالتفاعل معها.
              </p>
            ) : null}

            <section className="report-metrics" aria-label="أرقام الفترة">
              {METRICS.map((metric) => (
                <MetricCard
                  key={metric.key}
                  metric={metric}
                  current={report.current[metric.key]}
                  previous={report.previous[metric.key]}
                />
              ))}
              {report.current.calls > 0 ? (
                <MetricCard
                  metric={{ key: "calls", label: "اتصالات", help: "ضغطات على زر الاتصال", strong: true }}
                  current={report.current.calls}
                  previous={report.previous.calls}
                />
              ) : null}
            </section>
            <p className="helper report-honesty">
              هذه أرقام اهتمام حقيقي بعروضك، وليست مبيعات. طلبات الاتجاه ورسائل
              واتساب هي أقرب مؤشر لزيارة متجرك، و«زبائن من أفاريو» هم من سجلتهم
              بنفسك.
              {report.followersTotal > 0
                ? ` يتابع متجرك الآن ${formatNumber(report.followersTotal)} شخص، ويصلهم كل عرض جديد تنشره.`
                : ""}
            </p>

            <BestOffer report={report} />
            <WhenPeopleLook report={report} />
            <CategoryComparison report={report} />
            <UnmetSearches report={report} />
            <OffersTable report={report} />

            <section className="card report-summary">
              <div className="status-row">
                <div>
                  <h2>ملخص جاهز للمشاركة</h2>
                  <p className="helper">انسخه أو أرسله لنفسك أو لشريكك على واتساب.</p>
                </div>
              </div>
              <pre className="report-summary-text" dir="rtl">{summary}</pre>
              <div className="actions-row">
                <button type="button" className="primary-button" onClick={copySummary}>
                  {copied ? "تم النسخ ✓" : "نسخ الملخص"}
                </button>
                <a
                  className="secondary-button"
                  href={`https://wa.me/?text=${encodeURIComponent(summary)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  إرسال على واتساب
                </a>
              </div>
            </section>
          </>
        ) : null}
      </div>
    </MerchantLayout>
  );
}

function MetricCard({
  metric,
  current,
  previous,
}: {
  metric: MetricDefinition;
  current: number;
  previous: number;
}) {
  const change = changeFrom(current, previous);
  return (
    <article className={`card report-metric${metric.strong ? " report-metric-strong" : ""}`}>
      <span className="muted">{metric.label}</span>
      <strong>{formatNumber(current)}</strong>
      {change ? <span className={`report-change report-change-${change.tone}`}>{change.label}</span> : null}
      <span className="report-metric-help">{metric.help}</span>
    </article>
  );
}

function BestOffer({ report }: { report: MerchantReport }) {
  const best = report.offers.find((offer) => offer.id === report.bestOfferId);
  if (!best) return null;
  return (
    <section className="card report-best">
      <span className="eyebrow">أفضل عرض في الفترة</span>
      <h2>{best.title}</h2>
      <div className="report-best-facts">
        <span>فتح: {formatNumber(best.opens)}</span>
        <span>حفظ: {formatNumber(best.saves)}</span>
        <span>اتجاه: {formatNumber(best.directions)}</span>
        <span>تواصل: {formatNumber(best.contacts)}</span>
      </div>
      <p className="helper">
        عروض مشابهة لهذا العرض تجذب اهتماماً أكبر. جرّب عرضاً بنفس الأسلوب في
        الفترة القادمة.
      </p>
    </section>
  );
}

function WhenPeopleLook({ report }: { report: MerchantReport }) {
  const busiest = busiestTimes(report);
  const max = Math.max(1, ...report.activity.byWeekday);
  return (
    <section className="card">
      <h2>متى يهتم الناس بعروضك؟</h2>
      {busiest ? (
        <p className="helper">
          أكثر يوم: <strong>{busiest.day}</strong>، وأكثر وقت: <strong>{busiest.hours}</strong>.
          انشر عروضك الجديدة قبل هذا الوقت.
        </p>
      ) : (
        <p className="helper">سنعرض أفضل الأيام والأوقات عندما يتوفر تفاعل أكثر.</p>
      )}
      <div className="report-bars" aria-label="التفاعل حسب أيام الأسبوع">
        {DISPLAY_WEEKDAYS.map((index) => {
          const count = report.activity.byWeekday[index] ?? 0;
          return (
          <div className="report-bar" key={WEEKDAY_NAMES[index]}>
            <div className="report-bar-track">
              <div className="report-bar-fill" style={{ height: `${Math.round((count / max) * 100)}%` }} />
            </div>
            <span className="report-bar-value">{formatNumber(count)}</span>
            <span className="report-bar-label">{WEEKDAY_NAMES[index]}</span>
          </div>
          );
        })}
      </div>
    </section>
  );
}

function CategoryComparison({ report }: { report: MerchantReport }) {
  const category = report.category;
  if (!category) return null;
  const opensVsAverage =
    category.averageOpens > 0 ? category.yourOpens / category.averageOpens : null;
  let message = "";
  // Framed as next steps, not a ranking: a merchant told they are "below
  // average" with nothing to do tends to stop posting.
  if (opensVsAverage === null) message = "لا يوجد تفاعل كافٍ في فئتك للمقارنة بعد.";
  else if (opensVsAverage >= 1.2) message = "متجرك يجذب اهتماماً أعلى من متوسط فئته. استمر بنشر عروض بنفس الأسلوب.";
  else if (opensVsAverage <= 0.8)
    message =
      "فرصة لزيادة الاهتمام: المتاجر الأكثر تفاعلاً تنشر صورة واضحة للمنتج، وتكتب السعر قبل وبعد الخصم، وتجدد عروضها كل أسبوع.";
  else message = "متجرك قريب من متوسط فئته. عرض جديد بصورة واضحة قد يضعك في المقدمة.";
  return (
    <section className="card">
      <h2>مقارنة مع متاجر {category.name}</h2>
      <p className="helper">
        مقارنة مع {formatNumber(category.storesCompared)} متجراً آخر في نفس الفئة، دون كشف أسمائها.
      </p>
      <div className="details-grid compact-details">
        <div className="detail-item">
          <span className="muted">فتح العروض والمتجر</span>
          <strong>
            {formatNumber(category.yourOpens)}
            <span className="report-average"> / متوسط الفئة {formatNumber(category.averageOpens)}</span>
          </strong>
        </div>
        <div className="detail-item">
          <span className="muted">طلبات الاتجاه</span>
          <strong>
            {formatNumber(category.yourDirections)}
            <span className="report-average"> / متوسط الفئة {formatNumber(category.averageDirections)}</span>
          </strong>
        </div>
      </div>
      <p className="helper">{message}</p>
    </section>
  );
}

function UnmetSearches({ report }: { report: MerchantReport }) {
  if (report.unmetSearches.length === 0) return null;
  return (
    <section className="card">
      <h2>ما يبحث عنه الناس ولا يجدونه</h2>
      <p className="helper">
        عمليات بحث على أفاريو لم تجد أي عرض. إذا كنت تبيع شيئاً منها، أضف عرضاً
        له لتكون أول من يظهر.
      </p>
      <ul className="report-searches">
        {report.unmetSearches.map((item) => (
          <li key={item.query}>
            <span>{item.query}</span>
            <span className="muted">{formatNumber(item.count)} بحث</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const STATUS_LABELS: Record<string, string> = {
  active: "نشط",
  paused: "متوقف",
  expired: "منتهي",
};

function OffersTable({ report }: { report: MerchantReport }) {
  if (report.offers.length === 0) return null;
  return (
    <section className="card">
      <h2>أداء كل عرض</h2>
      <div className="report-table-wrap">
        <table className="report-table">
          <thead>
            <tr>
              <th>العرض</th>
              <th>الحالة</th>
              <th>ظهور</th>
              <th>فتح</th>
              <th>حفظ</th>
              <th>اتجاه</th>
              <th>تواصل</th>
            </tr>
          </thead>
          <tbody>
            {report.offers.map((offer) => (
              <tr key={offer.id} className={offer.id === report.bestOfferId ? "report-row-best" : undefined}>
                <td>{offer.title}</td>
                <td>{STATUS_LABELS[offer.status] ?? offer.status}</td>
                <td>{formatNumber(offer.impressions)}</td>
                <td>{formatNumber(offer.opens)}</td>
                <td>{formatNumber(offer.saves)}</td>
                <td>{formatNumber(offer.directions)}</td>
                <td>{formatNumber(offer.contacts)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
