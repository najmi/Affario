"use client";

import { useEffect, useState } from "react";
import { merchantApi } from "@/lib/api";
import { formatNumber } from "@/lib/report";
import { loadMerchantSession } from "@/lib/session";

/**
 * One tap each time a customer says they found the store on Affario. It is the
 * merchant's own count, so the report labels it that way.
 */
export function VisitCounter({ onChange }: { onChange?: () => void }) {
  const [today, setToday] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const session = loadMerchantSession();
    if (!session?.accessToken) return;
    merchantApi
      .todayVisits(session.accessToken)
      .then((result) => setToday(result.todayCount))
      .catch(() => setToday(null));
  }, []);

  async function run(action: "add" | "undo") {
    const session = loadMerchantSession();
    if (!session?.accessToken || busy) return;
    setBusy(true);
    setMessage("");
    try {
      const result =
        action === "add"
          ? await merchantApi.recordVisit(session.accessToken)
          : await merchantApi.undoVisit(session.accessToken);
      setToday(result.todayCount);
      if (action === "add") {
        setCanUndo(true);
        setMessage("تم التسجيل ✓");
      } else {
        setCanUndo(false);
        setMessage(result.undone ? "تم التراجع" : "لا يوجد تسجيل حديث للتراجع عنه");
      }
      onChange?.();
    } catch {
      setMessage("تعذر التسجيل حالياً، حاول مرة أخرى.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card visit-counter">
      <div className="visit-counter-text">
        <h2>زبون جاء من أفاريو؟</h2>
        <p className="helper">
          اسأل زبائنك «كيف عرفت عنا؟». كل من يقول أفاريو، اضغط الزر مرة واحدة.
        </p>
      </div>
      <div className="visit-counter-actions">
        <button
          type="button"
          className="primary-button visit-counter-button"
          disabled={busy}
          onClick={() => void run("add")}
        >
          + زبون من أفاريو
        </button>
        {canUndo ? (
          <button type="button" className="secondary-button" disabled={busy} onClick={() => void run("undo")}>
            تراجع
          </button>
        ) : null}
        <span className="visit-counter-today">
          اليوم: <strong>{today === null ? "—" : formatNumber(today)}</strong>
        </span>
        {message ? <span className="helper" role="status">{message}</span> : null}
      </div>
    </section>
  );
}
