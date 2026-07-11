"use client";

import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import { adminApi, readAdminSession } from "@/lib/api";

export default function AdminAnalyticsPage() {
  const [metrics, setMetrics] = useState({
    stores: 0,
    activeOffers: 0,
    pendingSubmissions: 0,
  });
  const [error, setError] = useState("");

  useEffect(() => {
    const session = readAdminSession();
    if (!session?.accessToken) {
      setError("انتهت الجلسة، يرجى تسجيل الدخول من جديد");
      return;
    }
    adminApi
      .opsDashboard(session.accessToken)
      .then(setMetrics)
      .catch(() => setError("تعذر تحميل الإحصائيات."));
  }, []);

  return (
    <AdminLayout title="الإحصائيات" eyebrow="مؤشرات MVP فقط">
      <div className="grid">
        {error ? <p className="error-message">{error}</p> : null}
        <section className="metrics-grid">
          <Metric label="المتاجر النشطة" value={metrics.stores} />
          <Metric label="العروض النشطة" value={metrics.activeOffers} />
          <Metric label="الطلبات بانتظار المراجعة" value={metrics.pendingSubmissions} />
        </section>
        <section className="card controlled-placeholder">
          <h2>لا توجد تحليلات متقدمة في هذا الإصدار</h2>
          <p className="helper">
            تعرض هذه الصفحة أرقاما تشغيلية بسيطة فقط من البيانات المتاحة حاليا.
          </p>
        </section>
      </div>
    </AdminLayout>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <article className="card metric">
      <span className="muted">{label}</span>
      <strong>{value}</strong>
    </article>
  );
}
