"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MerchantOfferReport, merchantApi } from "@/lib/api";
import { loadMerchantSession } from "@/lib/session";

const REASON_LABELS: Record<string, string> = {
  offer_ended: "العرض انتهى",
  wrong_price: "السعر غير صحيح",
  wrong_location: "الموقع غير صحيح",
  store_not_responding: "المتجر لا يرد",
  unclear_info: "معلومات غير واضحة",
  other: "أخرى",
};

/**
 * Customers' reports on this store's offers. Shown only when there are any,
 * so the merchant can pause or fix an offer before the Affario team has to.
 */
export function CustomerReports() {
  const [reports, setReports] = useState<MerchantOfferReport[]>([]);

  useEffect(() => {
    const session = loadMerchantSession();
    if (!session?.accessToken) return;
    merchantApi
      .offerReports(session.accessToken)
      .then(setReports)
      .catch(() => setReports([]));
  }, []);

  if (reports.length === 0) return null;
  return (
    <section className="card customer-reports" aria-live="polite">
      <h2>ملاحظات من العملاء على عروضك</h2>
      <p className="helper">
        أبلغ بعض العملاء عن مشكلة في هذه العروض. إذا انتهى العرض، أوقفه من قائمة
        عروضك. وإذا كان قائماً، تأكد أن السعر والموقع صحيحان. يراجع فريق أفاريو
        هذه البلاغات أيضاً.
      </p>
      <ul className="customer-reports-list">
        {reports.map((report) => (
          <li key={report.offerId}>
            <strong>{report.offerTitle}</strong>
            <div className="customer-reports-reasons">
              {Object.entries(report.byReason).map(([reason, count]) => (
                <span key={reason}>
                  {REASON_LABELS[reason] ?? reason}: {count}
                </span>
              ))}
            </div>
            {report.latestNote ? <p className="muted">«{report.latestNote}»</p> : null}
          </li>
        ))}
      </ul>
      <Link href="/deals" className="secondary-button">
        إدارة العروض
      </Link>
    </section>
  );
}
