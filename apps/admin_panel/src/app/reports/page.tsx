"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AdminLayout, Badge } from "@/components/AdminLayout";
import {
  OfferReportGroup,
  OfferReportStatus,
  adminApi,
  ar,
  clearAdminSession,
  readAdminSession,
} from "@/lib/api";

const REASON_LABELS: Record<string, string> = {
  offer_ended: "العرض انتهى",
  wrong_price: "السعر غير صحيح",
  wrong_location: "الموقع غير صحيح",
  store_not_responding: "المتجر لا يرد",
  unclear_info: "معلومات غير واضحة",
  other: "أخرى",
};

const OFFER_STATUS_LABELS: Record<string, string> = {
  active: "نشط",
  paused: "موقوف مؤقتاً",
  expired: "منتهي",
  rejected: "مرفوض",
  pending_review: "بانتظار المراجعة",
};

const TABS: Array<{ status: OfferReportStatus; label: string }> = [
  { status: "open", label: "مفتوحة" },
  { status: "resolved", label: "تم الحل" },
  { status: "dismissed", label: "مستبعدة" },
];

const PAUSE_REASON = "أبلغ عدد من المستخدمين أن العرض انتهى أو غير صحيح. يرجى تحديثه أو إيقافه.";

const dateFormat = new Intl.DateTimeFormat("ar-LY-u-nu-latn", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

const endDateFormat = new Intl.DateTimeFormat("ar-LY-u-nu-latn", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export default function ReportsPage() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [status, setStatus] = useState<OfferReportStatus>("open");
  const [groups, setGroups] = useState<OfferReportGroup[]>([]);
  const [openTotal, setOpenTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(
    async (activeToken: string, nextStatus: OfferReportStatus) => {
      setLoading(true);
      setError("");
      try {
        const result = await adminApi.offerReports(activeToken, nextStatus);
        setGroups(result.groups ?? []);
        setOpenTotal(result.openTotal ?? 0);
      } catch (caught) {
        handleAuthError(caught, router);
        setError(caught instanceof Error ? caught.message : ar("networkError"));
      } finally {
        setLoading(false);
      }
    },
    [router],
  );

  useEffect(() => {
    const session = readAdminSession();
    if (!session?.accessToken) {
      router.replace("/");
      return;
    }
    setToken(session.accessToken);
  }, [router]);

  useEffect(() => {
    if (token) void load(token, status);
  }, [token, status, load]);

  async function act(group: OfferReportGroup, action: "resolved" | "dismissed" | "pause") {
    if (!token || busyId) return;
    if (action === "pause" && !window.confirm(`إيقاف العرض «${group.offerTitle}» مؤقتاً؟ سيرى التاجر سبب الإيقاف.`)) {
      return;
    }
    setBusyId(group.offerId);
    setError("");
    setMessage("");
    try {
      if (action === "pause") {
        if (group.offerStatus === "active") await adminApi.pauseOffer(token, group.offerId, PAUSE_REASON);
        await adminApi.closeOfferReports(token, group.offerId, "resolved");
        setMessage(`تم إيقاف «${group.offerTitle}» وإغلاق بلاغاته.`);
      } else {
        await adminApi.closeOfferReports(token, group.offerId, action);
        setMessage(action === "resolved" ? "تم تعليم البلاغات كمحلولة." : "تم استبعاد البلاغات.");
      }
      await load(token, status);
    } catch (caught) {
      handleAuthError(caught, router);
      setError(caught instanceof Error ? caught.message : ar("networkError"));
    } finally {
      setBusyId("");
    }
  }

  return (
    <AdminLayout title="بلاغات العروض">
      <div className="grid">
        <section className="card">
          <div className="status-row">
            <div>
              <h2>بلاغات المستخدمين</h2>
              <p className="muted">
                يرسل المستخدمون بلاغاً عندما يجدون عرضاً منتهياً أو غير صحيح. العروض الأكثر بلاغات تظهر أولاً.
              </p>
            </div>
            <Badge value={`مفتوح: ${openTotal}`} />
          </div>
          <div className="actions-row report-tabs">
            {TABS.map((tab) => (
              <button
                key={tab.status}
                type="button"
                className={tab.status === status ? "primary-button" : "secondary-button"}
                aria-pressed={tab.status === status}
                onClick={() => setStatus(tab.status)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </section>

        {error ? <p className="error-message">{error}</p> : null}
        {message ? <p className="success-message">{message}</p> : null}
        {loading ? <p className="muted">جاري تحميل البلاغات...</p> : null}
        {!loading && groups.length === 0 ? (
          <section className="card">
            <p className="muted">
              {status === "open" ? "لا توجد بلاغات مفتوحة. ممتاز." : "لا توجد بلاغات في هذا القسم."}
            </p>
          </section>
        ) : null}

        {groups.map((group) => (
          <section className="card report-group" key={group.offerId}>
            <div className="status-row">
              <div>
                <h3>{group.offerTitle}</h3>
                <p className="muted">
                  {group.storeName} · ينتهي {endDateFormat.format(new Date(`${group.offerEndDate}T00:00:00Z`))}
                </p>
              </div>
              <Badge value={OFFER_STATUS_LABELS[group.offerStatus] ?? group.offerStatus} />
            </div>
            <div className="report-reasons">
              {Object.entries(group.byReason)
                .sort(([, a], [, b]) => b - a)
                .map(([reason, count]) => (
                  <span key={reason} className="report-reason">
                    {REASON_LABELS[reason] ?? reason}: <strong>{count}</strong>
                  </span>
                ))}
            </div>
            {group.latestNotes.length > 0 ? (
              <ul className="report-notes">
                {group.latestNotes.map((note) => (
                  <li key={`${note.createdAt}-${note.reason}`}>
                    <span className="muted">
                      {REASON_LABELS[note.reason] ?? note.reason} · {dateFormat.format(new Date(note.createdAt))}
                    </span>
                    <span>{note.notes}</span>
                  </li>
                ))}
              </ul>
            ) : null}
            <p className="muted">
              {group.total} بلاغ · آخر بلاغ {dateFormat.format(new Date(group.lastReportedAt))}
            </p>
            {status === "open" ? (
              <div className="actions-row">
                {group.offerStatus === "active" ? (
                  <button
                    type="button"
                    className="danger-button"
                    disabled={busyId === group.offerId}
                    onClick={() => void act(group, "pause")}
                  >
                    إيقاف العرض مؤقتاً
                  </button>
                ) : null}
                <button
                  type="button"
                  className="primary-button"
                  disabled={busyId === group.offerId}
                  onClick={() => void act(group, "resolved")}
                >
                  تم الحل
                </button>
                <button
                  type="button"
                  className="secondary-button"
                  disabled={busyId === group.offerId}
                  onClick={() => void act(group, "dismissed")}
                >
                  استبعاد
                </button>
              </div>
            ) : null}
          </section>
        ))}
      </div>
    </AdminLayout>
  );
}

function handleAuthError(caught: unknown, router: ReturnType<typeof useRouter>) {
  if (caught instanceof Error && caught.message === ar("unauthorized")) {
    clearAdminSession();
    router.replace("/");
  }
}
