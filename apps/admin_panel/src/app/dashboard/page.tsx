"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import { adminApi, readAdminSession } from "@/lib/api";

export default function DashboardPage() {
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
      .catch(() => setError("تعذر تحميل مؤشرات اللوحة."));
  }, []);

  return (
    <AdminLayout title="الرئيسية" eyebrow="لوحة التحكم">
      <div className="grid">
        {error ? <p className="error-message">{error}</p> : null}
        <section className="metrics-grid">
          <Metric label="المتاجر النشطة" value={metrics.stores} />
          <Metric label="العروض النشطة" value={metrics.activeOffers} />
          <Metric label="الطلبات بانتظار المراجعة" value={metrics.pendingSubmissions} />
        </section>
        <section className="card">
          <h2>روابط تشغيلية سريعة</h2>
          <div className="grid">
            <Link className="primary-button" href="/deal-reviews">
              مراجعة العروض
            </Link>
            <Link className="secondary-button" href="/store-requests">
              طلبات المتاجر
            </Link>
            <Link className="secondary-button" href="/stores">
              إدارة المتاجر
            </Link>
            <Link className="secondary-button" href="/taxonomy">
              الفئات والمناطق
            </Link>
          </div>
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
