"use client";

import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import { AdminApiError, AuditLogEntry, adminApi, readAdminSession } from "@/lib/api";
import {
  actionLabels,
  entityLabels,
  fieldLabels,
  formatDateTime,
  roleLabel,
  valueLabel,
} from "@/lib/admin-labels";

const entityFilters = ["", "admin_user", "deal", "store", "store_request", "auth"];

type Change = { field: string; from?: string; to: string };

/** One line per changed field, with Arabic field names and values. */
function changesOf(entry: AuditLogEntry): Change[] {
  const before = entry.oldValue ?? {};
  const after = entry.newValue ?? {};
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])];
  return keys
    .filter((key) => JSON.stringify(before[key]) !== JSON.stringify(after[key]))
    .map((key) => ({
      field: fieldLabels[key] ?? key,
      from: key in before ? valueLabel(before[key]) : undefined,
      to: valueLabel(after[key]),
    }));
}

export default function AuditLogPage() {
  const [entries, setEntries] = useState<AuditLogEntry[]>([]);
  const [entityType, setEntityType] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    void load(entityType, page);
  }, [entityType, page]);

  async function load(filter: string, pageNumber: number) {
    const session = readAdminSession();
    if (!session?.accessToken) {
      setError("انتهت الجلسة، يرجى تسجيل الدخول من جديد.");
      return;
    }
    setIsLoading(true);
    setError("");
    try {
      const result = await adminApi.auditLogs(session.accessToken, {
        entityType: filter || undefined,
        page: pageNumber,
      });
      setEntries(result.items);
      setTotal(result.pagination?.total ?? result.items.length);
      setTotalPages(Math.max(1, result.pagination?.totalPages ?? 1));
    } catch (caught) {
      setError(
        caught instanceof AdminApiError && caught.status === 403
          ? "ليست لديك صلاحية عرض سجل النشاط."
          : "تعذر تحميل سجل النشاط.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <AdminLayout title="سجل النشاط" eyebrow="من فعل ماذا ومتى">
      <div className="grid">
        {error ? <p className="error-message" role="alert">{error}</p> : null}
        <section className="card">
          <div className="card-head">
            <h2>آخر الأحداث ({total})</h2>
            <label className="field compact-field">
              <span>النوع</span>
              <select
                value={entityType}
                onChange={(event) => {
                  setPage(1);
                  setEntityType(event.target.value);
                }}
              >
                {entityFilters.map((value) => (
                  <option key={value} value={value}>
                    {value ? entityLabels[value] ?? value : "الكل"}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {isLoading ? <p className="helper">جارٍ التحميل…</p> : null}
          {!isLoading && entries.length === 0 ? <p className="helper">لا توجد أحداث.</p> : null}
          {entries.length > 0 ? (
            <div className="table-scroll">
              <table className="audit-table">
                <thead>
                  <tr>
                    <th scope="col">الوقت</th>
                    <th scope="col">المنفّذ</th>
                    <th scope="col">الإجراء</th>
                    <th scope="col">التفاصيل</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((entry) => {
                    const changes = changesOf(entry);
                    return (
                      <tr key={entry.id}>
                        <td className="audit-time">{formatDateTime(entry.createdAt)}</td>
                        <td>
                          <strong>{entry.admin?.name ?? roleLabel(entry.role)}</strong>
                          {entry.admin?.email ? (
                            <span className="muted audit-sub">
                              <bdi>{entry.admin.email}</bdi>
                            </span>
                          ) : null}
                        </td>
                        <td>
                          {actionLabels[entry.action] ?? entry.action}
                          <span className="muted audit-sub">
                            {entityLabels[entry.entityType] ?? entry.entityType}
                          </span>
                        </td>
                        <td>
                          {changes.length === 0 && !entry.reason ? <span className="muted">—</span> : null}
                          <ul className="audit-changes">
                            {changes.map((change) => (
                              <li key={change.field}>
                                <span className="muted">{change.field}:</span>{" "}
                                {change.from !== undefined ? (
                                  <>
                                    من <bdi>{change.from}</bdi> إلى <bdi>{change.to}</bdi>
                                  </>
                                ) : (
                                  <bdi>{change.to}</bdi>
                                )}
                              </li>
                            ))}
                            {entry.reason ? (
                              <li>
                                <span className="muted">السبب:</span> {entry.reason}
                              </li>
                            ) : null}
                          </ul>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : null}
          <div className="actions-row">
            <button
              className="secondary-button"
              type="button"
              disabled={page <= 1 || isLoading}
              onClick={() => setPage(page - 1)}
            >
              الأحدث
            </button>
            <span className="muted">
              صفحة {page} من {totalPages}
            </span>
            <button
              className="secondary-button"
              type="button"
              disabled={page >= totalPages || isLoading}
              onClick={() => setPage(page + 1)}
            >
              الأقدم
            </button>
          </div>
        </section>
      </div>
    </AdminLayout>
  );
}
