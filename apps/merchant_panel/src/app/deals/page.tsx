import Link from "next/link";
import { MerchantLayout, MockImage, StatusBadge } from "@/components/MerchantLayout";
import { mockDeals, statusTabs } from "@/lib/mockData";

export default function DealsPage() {
  return (
    <MerchantLayout title="عروضي" eyebrow="إدارة العروض">
      <section className="card">
        <div className="page-header">
          <div>
            <h2>عروضي</h2>
            <p className="helper">
              كل عرض جديد أو معدل ينتقل إلى مراجعة Affario قبل الظهور.
            </p>
          </div>
          <Link href="/deals/new" className="primary-link">
            + إضافة عرض
          </Link>
        </div>

        <div className="tabs">
          {statusTabs.map((tab, index) => (
            <span className={`tab ${index === 0 ? "active" : ""}`} key={tab}>
              {tab}
            </span>
          ))}
        </div>

        {mockDeals.map((deal) => (
          <article className="deal-row" key={deal.id}>
            <div className="deal-main">
              <MockImage />
              <div>
                <strong>{deal.title}</strong>
                <p className="muted">{deal.branch}</p>
                {deal.status === "مرفوض" ? (
                  <div className="rejection-note">
                    <p>سبب الرفض: الصورة غير واضحة</p>
                    <p>الإجراء المطلوب: ارفع صورة أوضح وأعد الإرسال</p>
                  </div>
                ) : null}
              </div>
            </div>
            <StatusBadge status={deal.status} />
            <span>ينتهي: {deal.expiry}</span>
            <span>{deal.views} مشاهدة</span>
            <span>{deal.whatsappClicks} واتساب</span>
            <div className="actions-row">
              <button className="secondary-button">تعديل</button>
              {deal.status === "مرفوض" ? (
                <Link className="danger-button" href="/deals/new">
                  تعديل وإعادة الإرسال
                </Link>
              ) : null}
              <button className="danger-button">إيقاف</button>
              <Link className="secondary-button" href="/deals/status">
                عرض التفاصيل
              </Link>
            </div>
          </article>
        ))}
      </section>
    </MerchantLayout>
  );
}
