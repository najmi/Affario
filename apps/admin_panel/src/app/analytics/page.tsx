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
      <div className="analytics-dashboard" dir="rtl">
        {error ? <p className="error-message">{error}</p> : null}
        {analytics ? (
          <>
            <section className="analytics-kpis" aria-label="المؤشرات الرئيسية">
              <Metric label="ظهور بطاقات العروض" value={analytics.summary.offerImpressions} />
              <Metric label="فتح العروض" value={analytics.summary.offerDetailsOpens} />
              <Metric label="فتح المتجر" value={analytics.summary.storeDetailsOpens} />
              <Metric label="طلبات الاتجاه" value={analytics.summary.directionsClicks} />
            </section>

            <section className="analytics-section">
              <header className="section-heading">
                <div>
                  <span className="section-kicker">نظرة تشغيلية</span>
                  <h2>أداء المتاجر</h2>
                </div>
              </header>
              <p className="measurement-note">
                المؤشرات عدّادات مستقلة وليست مسار تحويل واحدًا. يُسجّل ظهور العرض بعد ظهور نصف البطاقة على الأقل لمدة ثانية، ولا يثبت قراءة الإعلان أو زيارة المتجر.
              </p>
              <div className="table-scroll">
                <table className="analytics-table store-performance-table">
                  <thead>
                    <tr>
                      <th scope="col">المتجر</th>
                      <th scope="col" className="numeric-column">ظهور العروض</th>
                      <th scope="col" className="numeric-column">فتح العروض</th>
                      <th scope="col" className="numeric-column">فتح المتجر</th>
                      <th scope="col" className="numeric-column">طلبات الاتجاه</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.stores.map((store) => (
                      <tr key={store.storeId}>
                        <th scope="row" className="store-name">{store.storeName}</th>
                        <td className="numeric-cell">{store.offerImpressions}</td>
                        <td className="numeric-cell">{store.offerDetailsOpens}</td>
                        <td className="numeric-cell">{store.storeDetailsOpens}</td>
                        <td className="numeric-cell">{store.directionsClicks}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="analytics-section search-section">
              <header className="section-heading">
                <div>
                  <span className="section-kicker">فرص تحسين الاكتشاف</span>
                  <h2>عمليات بحث بدون نتائج</h2>
                </div>
              </header>
              {analytics.zeroResultSearches.length === 0 ? (
                <p className="empty-message">لا توجد بيانات بعد.</p>
              ) : (
                <div className="table-scroll">
                  <table className="analytics-table search-table">
                    <thead>
                      <tr>
                        <th scope="col">عبارة البحث</th>
                        <th scope="col">النطاق</th>
                        <th scope="col" className="numeric-column">العدد</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analytics.zeroResultSearches.map((item) => (
                        <tr key={`${item.scope}-${item.query}`}>
                          <th scope="row" className="search-query">{item.query}</th>
                          <td>{scopeLabel(item.scope)}</td>
                          <td className="numeric-cell">{item.count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        ) : !error ? (
          <p className="helper">جاري تحميل الإحصائيات...</p>
        ) : null}

        <style jsx>{`
          .analytics-dashboard {
            display: grid;
            width: 100%;
            min-width: 0;
            gap: 24px;
          }

          .analytics-kpis {
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 14px;
          }

          .analytics-section {
            min-width: 0;
            padding: 22px;
            border: 1px solid #e5e7eb;
            border-radius: 16px;
            background: #ffffff;
            box-shadow: 0 8px 24px rgba(15, 23, 42, 0.04);
          }

          .search-section {
            padding-bottom: 18px;
          }

          .section-heading {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            margin-bottom: 14px;
          }

          .section-heading h2 {
            margin: 3px 0 0;
            color: #0f172a;
            font-size: 20px;
            line-height: 1.35;
          }

          .section-kicker {
            color: #64748b;
            font-size: 12px;
            font-weight: 700;
          }

          .measurement-note {
            max-width: 920px;
            margin: 0 0 18px;
            padding-inline-start: 12px;
            border-inline-start: 3px solid #99f6e4;
            color: #64748b;
            font-size: 13px;
            line-height: 1.75;
          }

          .table-scroll {
            width: 100%;
            min-width: 0;
            overflow-x: auto;
            border: 1px solid #e8edf2;
            border-radius: 12px;
          }

          .analytics-table {
            width: 100%;
            border-collapse: collapse;
            color: #334155;
            font-size: 14px;
          }

          .store-performance-table {
            min-width: 760px;
          }

          .search-table {
            min-width: 520px;
          }

          .analytics-table th,
          .analytics-table td {
            padding: 14px 16px;
            border-bottom: 1px solid #edf1f5;
            text-align: start;
            vertical-align: middle;
          }

          .analytics-table thead th {
            background: #f8fafc;
            color: #475569;
            font-size: 12px;
            font-weight: 800;
            white-space: nowrap;
          }

          .analytics-table tbody tr:last-child > * {
            border-bottom: 0;
          }

          .analytics-table tbody tr:hover {
            background: #fbfdfd;
          }

          .store-name,
          .search-query {
            min-width: 210px;
            color: #0f172a;
            font-weight: 750;
          }

          .numeric-column,
          .numeric-cell {
            min-width: 110px;
            text-align: center !important;
          }

          .numeric-cell {
            direction: ltr;
            color: #0f172a;
            font-variant-numeric: tabular-nums;
            font-weight: 800;
          }

          .empty-message {
            margin: 0;
            padding: 18px;
            border: 1px dashed #dbe3ea;
            border-radius: 12px;
            background: #f8fafc;
            color: #64748b;
            text-align: center;
          }

          @media (max-width: 900px) {
            .analytics-kpis {
              grid-template-columns: repeat(2, minmax(0, 1fr));
            }
          }

          @media (max-width: 520px) {
            .analytics-dashboard {
              gap: 18px;
            }

            .analytics-kpis {
              grid-template-columns: 1fr;
              gap: 10px;
            }

            .analytics-section {
              padding: 16px;
              border-radius: 14px;
            }
          }
        `}</style>
      </div>
    </AdminLayout>
  );
}

function scopeLabel(scope: "GENERAL" | "OFFERS" | "STORES") {
  return scope === "GENERAL" ? "عام" : scope === "OFFERS" ? "عروض" : "متاجر";
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <article className="metric-card">
      <span>{label}</span>
      <strong>{value}</strong>
      <style jsx>{`
        .metric-card {
          display: flex;
          min-height: 118px;
          flex-direction: column;
          justify-content: space-between;
          padding: 19px 20px;
          border: 1px solid #e2e8f0;
          border-radius: 15px;
          background: #ffffff;
          box-shadow: 0 8px 22px rgba(15, 23, 42, 0.045);
        }

        span {
          color: #64748b;
          font-size: 13px;
          font-weight: 750;
          line-height: 1.5;
        }

        strong {
          direction: ltr;
          color: #0f766e;
          font-size: clamp(30px, 3vw, 40px);
          font-variant-numeric: tabular-nums;
          line-height: 1;
          text-align: start;
        }
      `}</style>
    </article>
  );
}
