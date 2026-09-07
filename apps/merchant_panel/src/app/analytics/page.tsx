"use client";

import { useEffect, useState } from "react";
import { MerchantLayout } from "@/components/MerchantLayout";
import { MerchantPerformance, merchantApi } from "@/lib/api";
import { loadMerchantSession } from "@/lib/session";

// A presentation threshold only: it is not a quality, ranking, or conversion score.
export const MINIMUM_INTERACTIONS_FOR_NORMAL_PRESENTATION = 10;

type PerformancePresentation = "zero" | "low" | "sufficient";

export function performancePresentation(
  performance: MerchantPerformance,
): PerformancePresentation {
  const total =
    performance.offerDetailsOpens +
    performance.storeDetailsOpens +
    performance.directionsClicks;
  if (total === 0) return "zero";
  return total < MINIMUM_INTERACTIONS_FOR_NORMAL_PRESENTATION
    ? "low"
    : "sufficient";
}

export default function AnalyticsPage() {
  const [performance, setPerformance] = useState<MerchantPerformance | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const session = loadMerchantSession();
    if (!session?.accessToken) {
      setError("انتهت الجلسة، يرجى تسجيل الدخول من جديد");
      return;
    }

    merchantApi
      .performance(session.accessToken)
      .then(setPerformance)
      .catch(() => setError("تعذر تحميل مؤشرات الأداء حالياً."));
  }, []);

  const presentation = performance ? performancePresentation(performance) : null;

  return (
    <MerchantLayout title="أداء المتجر" eyebrow="مؤشرات مقاسة">
      <div className="grid">
        {error ? <p className="error-message">{error}</p> : null}
        {performance ? (
          <>
            {presentation === "zero" ? (
              <p className="helper">لا توجد تفاعلات مقاسة بعد.</p>
            ) : null}
            {presentation === "low" ? (
              <p className="helper">
                بدأنا بجمع بيانات التفاعل مع عروضك. ستظهر مؤشرات الأداء بشكل
                أوضح مع توفر المزيد من التفاعل.
              </p>
            ) : null}
            {presentation === "sufficient" ? (
              <MetricGrid performance={performance} />
            ) : (
              <SecondaryCounts performance={performance} />
            )}
          </>
        ) : !error ? (
          <p className="helper">جاري تحميل مؤشرات الأداء...</p>
        ) : null}
      </div>
    </MerchantLayout>
  );
}

function MetricGrid({ performance }: { performance: MerchantPerformance }) {
  return (
    <section className="metrics-grid">
      <Metric label="فتح العروض" value={performance.offerDetailsOpens} />
      <Metric label="فتح المتجر" value={performance.storeDetailsOpens} />
      <Metric label="طلبات الاتجاه" value={performance.directionsClicks} />
    </section>
  );
}

function SecondaryCounts({ performance }: { performance: MerchantPerformance }) {
  return (
    <section className="card compact-summary">
      <h2>التفاعل المسجل حتى الآن</h2>
      <div className="details-grid compact-details">
        <Metric label="فتح العروض" value={performance.offerDetailsOpens} compact />
        <Metric label="فتح المتجر" value={performance.storeDetailsOpens} compact />
        <Metric label="طلبات الاتجاه" value={performance.directionsClicks} compact />
      </div>
    </section>
  );
}

function Metric({
  label,
  value,
  compact = false,
}: {
  label: string;
  value: number;
  compact?: boolean;
}) {
  return (
    <article className={compact ? "detail-item" : "card metric-card"}>
      <span className="muted">{label}</span>
      <strong>{value}</strong>
    </article>
  );
}
