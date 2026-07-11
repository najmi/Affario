"use client";

import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import { OpsReference, adminApi, readAdminSession } from "@/lib/api";

export default function TaxonomyPage() {
  const [refs, setRefs] = useState<OpsReference>({
    categories: [],
    cities: [],
    areas: [],
  });
  const [error, setError] = useState("");

  useEffect(() => {
    const session = readAdminSession();
    if (!session?.accessToken) {
      setError("انتهت الجلسة، يرجى تسجيل الدخول من جديد");
      return;
    }
    adminApi
      .opsReferences(session.accessToken)
      .then(setRefs)
      .catch(() => setError("تعذر تحميل الفئات والمناطق."));
  }, []);

  return (
    <AdminLayout title="الفئات والمناطق" eyebrow="قراءة مرجعية آمنة">
      <div className="grid">
        {error ? <p className="error-message">{error}</p> : null}
        <section className="taxonomy-grid">
          <TaxonomySection
            title="الفئات"
            items={refs.categories.map((item) => item.nameAr || item.slug || item.id)}
          />
          <TaxonomySection
            title="المدن"
            items={refs.cities.map((item) => item.nameAr || item.id)}
          />
          <TaxonomySection
            title="المناطق"
            items={refs.areas.map((item) => item.nameAr || item.id)}
          />
        </section>
        <section className="card controlled-placeholder">
          <h2>التعديل غير مفعل في هذا الإصدار</h2>
          <p className="helper">
            البيانات تظهر من الخادم بدون أزرار وهمية. تعديل التصنيف يحتاج سياسة
            تشغيل منفصلة.
          </p>
        </section>
      </div>
    </AdminLayout>
  );
}

function TaxonomySection({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="card">
      <h2>{title}</h2>
      <div className="mini-list">
        {items.length === 0 ? <p className="helper">لا توجد بيانات حاليا.</p> : null}
        {items.map((item) => (
          <div className="taxonomy-item" key={item}>
            <strong>{item}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}
