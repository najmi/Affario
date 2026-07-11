import { MerchantLayout } from "@/components/MerchantLayout";
import { analyticsMetrics, mockDeals } from "@/lib/mockData";

export default function AnalyticsPage() {
  return (
    <MerchantLayout title="إحصائيات العروض" eyebrow="أداء المتجر">
      <div className="grid">
        <section className="card">
          <div className="tabs">
            <span className="tab active">آخر 7 أيام</span>
            <span className="tab">آخر 30 يوم</span>
            <span className="tab">حسب العرض</span>
          </div>
        </section>

        <section className="metrics-grid">
          {analyticsMetrics.map((metric) => (
            <article className="card metric-card" key={metric.label}>
              <span className="muted">{metric.label}</span>
              <strong>{metric.value}</strong>
              {metric.label === "المشاهدات" ? (
                <p className="metric-help">
                  عدد مرات ظهور عروضك للمستخدمين
                </p>
              ) : null}
              {metric.label === "ضغطات واتساب" ? (
                <p className="metric-help">
                  عدد المستخدمين الذين ضغطوا للتواصل عبر واتساب
                </p>
              ) : null}
              {metric.label === "ضغطات الموقع" ? (
                <p className="metric-help">
                  عدد المستخدمين الذين فتحوا موقع المتجر
                </p>
              ) : null}
            </article>
          ))}
        </section>

        <section className="two-col">
          <article className="card">
            <h2>أفضل العروض أداءً</h2>
            {mockDeals.slice(0, 4).map((deal) => (
              <div className="deal-row" key={deal.id}>
                <strong>{deal.title}</strong>
                <span>{deal.views} مشاهدة</span>
                <span>{deal.whatsappClicks} واتساب</span>
                <span>{deal.directions} موقع</span>
              </div>
            ))}
          </article>
          <aside className="card">
            <h2>ملاحظة ذكية</h2>
            <p className="helper">
              أكثر تفاعل جاء من ضغطات واتساب والموقع.
            </p>
            <p className="helper">
              كيف تزيد فرص ظهور عرضك؟ استخدم صورة واضحة، عنواناً مباشراً،
              وتاريخ انتهاء قريب وواضح.
            </p>
          </aside>
        </section>
      </div>
    </MerchantLayout>
  );
}
