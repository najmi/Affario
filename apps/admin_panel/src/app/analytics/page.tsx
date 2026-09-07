"use client";

import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import { AdminAnalytics, adminApi, readAdminSession } from "@/lib/api";

export default function AdminAnalyticsPage() {
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const session = readAdminSession();
    if (!session?.accessToken) {
      setError("انتهت الجلسة، يرجى تسجيل الدخول من جديد");
      return;
    }
    adminApi
      .opsAnalytics(session.accessToken)
      .then(setAnalytics)
      .catch(() => setError("تعذر تحميل الإحصائيات."));
  }, []);

  return (
    <AdminLayout title="الإحصائيات" eyebrow="مؤشرات تشغيلية">
      <div className="grid">
        {error ? <p className="error-message">{error}</p> : null}
        {analytics ? <>
          <section className="metrics-grid">
            <Metric label="فتح العروض" value={analytics.summary.offerDetailsOpens} />
            <Metric label="فتح المتجر" value={analytics.summary.storeDetailsOpens} />
            <Metric label="طلبات الاتجاه" value={analytics.summary.directionsClicks} />
          </section>
          <section className="card">
            <h2>أداء المتاجر</h2>
            <table className="data-table"><thead><tr><th>المتجر</th><th>فتح العروض</th><th>فتح المتجر</th><th>طلبات الاتجاه</th></tr></thead><tbody>
              {analytics.stores.map((store) => <tr key={store.storeId}><td>{store.storeName}</td><td>{store.offerDetailsOpens}</td><td>{store.storeDetailsOpens}</td><td>{store.directionsClicks}</td></tr>)}
            </tbody></table>
          </section>
          <section className="card">
            <h2>عمليات بحث بدون نتائج</h2>
            {analytics.zeroResultSearches.length === 0 ? <p className="helper">لا توجد بيانات بعد.</p> : <table className="data-table"><thead><tr><th>العبارة</th><th>النطاق</th><th>العدد</th></tr></thead><tbody>
              {analytics.zeroResultSearches.map((item) => <tr key={`${item.scope}-${item.query}`}><td>{item.query}</td><td>{scopeLabel(item.scope)}</td><td>{item.count}</td></tr>)}
            </tbody></table>}
          </section>
        </> : !error ? <p className="helper">جاري تحميل الإحصائيات...</p> : null}
      </div>
    </AdminLayout>
  );
}

function scopeLabel(scope: "GENERAL" | "OFFERS" | "STORES") {
  return scope === "GENERAL" ? "عام" : scope === "OFFERS" ? "عروض" : "متاجر";
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <article className="card metric">
      <span className="muted">{label}</span>
      <strong>{value}</strong>
    </article>
  );
}
