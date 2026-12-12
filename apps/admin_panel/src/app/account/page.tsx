"use client";

import { FormEvent, useState } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import { AdminApiError, adminApi, readAdminSession } from "@/lib/api";

const MIN_LENGTH = 12;

export default function AccountPage() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    const session = readAdminSession();
    if (!session?.accessToken) {
      setError("انتهت الجلسة، يرجى تسجيل الدخول من جديد.");
      return;
    }
    if (next.length < MIN_LENGTH) {
      setError(`كلمة المرور الجديدة يجب أن تكون ${MIN_LENGTH} حرفًا على الأقل.`);
      return;
    }
    if (next !== confirm) {
      setError("تأكيد كلمة المرور لا يطابق كلمة المرور الجديدة.");
      return;
    }
    if (next === current) {
      setError("اختر كلمة مرور مختلفة عن الحالية.");
      return;
    }
    setIsSaving(true);
    try {
      await adminApi.changeOwnPassword(session.accessToken, current, next);
      setCurrent("");
      setNext("");
      setConfirm("");
      setSuccess("تم تغيير كلمة المرور. تم تسجيل خروجك من الأجهزة الأخرى.");
    } catch (caught) {
      setError(
        caught instanceof AdminApiError && caught.status === 401
          ? "كلمة المرور الحالية غير صحيحة."
          : "تعذر تغيير كلمة المرور. حاول مرة أخرى.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <AdminLayout title="حسابي" eyebrow="الأمان">
      <div className="grid">
        {error ? <p className="error-message" role="alert">{error}</p> : null}
        {success ? <p className="success-message" role="status">{success}</p> : null}
        <section className="card">
          <h2>تغيير كلمة المرور</h2>
          <form className="form-grid" onSubmit={changePassword} noValidate>
            <label className="field">
              <span>كلمة المرور الحالية</span>
              <input
                type="password"
                dir="ltr"
                autoComplete="current-password"
                value={current}
                onChange={(event) => setCurrent(event.target.value)}
              />
            </label>
            <div className="two-col">
              <label className="field">
                <span>كلمة المرور الجديدة</span>
                <input
                  type="password"
                  dir="ltr"
                  autoComplete="new-password"
                  value={next}
                  onChange={(event) => setNext(event.target.value)}
                />
              </label>
              <label className="field">
                <span>تأكيد كلمة المرور الجديدة</span>
                <input
                  type="password"
                  dir="ltr"
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(event) => setConfirm(event.target.value)}
                />
              </label>
            </div>
            <p className="helper">
              {MIN_LENGTH} حرفًا على الأقل. إن استلمت كلمة مرور مؤقتة فغيّرها هنا فور أول دخول.
            </p>
            <div className="actions-row">
              <button className="primary-button" disabled={isSaving} type="submit">
                تغيير كلمة المرور
              </button>
            </div>
          </form>
        </section>
      </div>
    </AdminLayout>
  );
}
