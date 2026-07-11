import Link from "next/link";
import { MerchantLayout, StatusBadge } from "@/components/MerchantLayout";

const timeline = [
  "مسودة",
  "بانتظار المراجعة",
  "منشور",
  "ينتهي قريباً",
  "منتهي",
];

export default function DealStatusPage() {
  return (
    <MerchantLayout title="تفاصيل حالة العرض" eyebrow="مراجعة العرض">
      <section className="two-col">
        <article className="card">
          <h2>خصم على قهوة اليوم</h2>
          <div className="status-row">
            <span className="muted">الحالة الحالية</span>
            <StatusBadge status="مرفوض" />
          </div>
          <div className="timeline">
            {timeline.map((item, index) => (
              <div className="timeline-item" key={item}>
                <span className="timeline-dot" />
                <strong>{item}</strong>
                {index === 1 ? <span className="badge warning">الحالي</span> : null}
              </div>
            ))}
          </div>
        </article>

        <aside className="card">
          <h2>ملاحظات إدارة Affario</h2>
          <p className="helper">
            الصورة غير واضحة، يرجى رفع صورة أوضح للعرض.
          </p>
          <div className="rejection-note">
            <p>سبب الرفض: الصورة غير واضحة</p>
            <p>الإجراء المطلوب: ارفع صورة أوضح وأعد الإرسال</p>
          </div>
          <div className="grid">
            <Link className="primary-link" href="/deals/new">
              تعديل وإعادة الإرسال
            </Link>
            <button className="secondary-button">إعادة إرسال للمراجعة</button>
            <button className="danger-button">إيقاف مؤقت</button>
          </div>
          <p className="helper">
            ما معنى بانتظار المراجعة؟ يعني أن فريق Affario يتحقق من وضوح العرض
            قبل ظهوره للمستخدمين.
          </p>
        </aside>
      </section>
    </MerchantLayout>
  );
}
