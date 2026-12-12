"use client";

import { FormEvent, useEffect, useState } from "react";
import { AdminLayout, Badge } from "@/components/AdminLayout";
import {
  AdminApiError,
  AdminRoleOption,
  ManagedAdmin,
  adminApi,
  readAdminSession,
} from "@/lib/api";
import { formatDateTime, roleLabel } from "@/lib/admin-labels";

const emptyForm = { email: "", name: "", roleName: "content_reviewer" };

type OneTimePassword = { email: string; password: string; reason: "created" | "reset" };

function messageFor(error: unknown, fallback: string): string {
  if (!(error instanceof AdminApiError)) return fallback;
  if (error.status === 401) return "انتهت الجلسة، يرجى تسجيل الدخول من جديد.";
  if (error.status === 403) return "ليست لديك صلاحية لهذا الإجراء. إدارة حسابات المدير العام تتطلب مديرًا عامًا.";
  if (error.status === 409) return "يوجد حساب إداري بهذا البريد الإلكتروني.";
  if (error.status === 400)
    return "لا يمكن تنفيذ هذا التغيير: لا يمكنك تعديل دورك أو حالتك بنفسك، ويجب أن يبقى مدير عام نشط واحد على الأقل.";
  return fallback;
}

export default function AdminUsersPage() {
  const [admins, setAdmins] = useState<ManagedAdmin[]>([]);
  const [roles, setRoles] = useState<AdminRoleOption[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [oneTime, setOneTime] = useState<OneTimePassword | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [forbidden, setForbidden] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    void loadData();
  }, []);

  function token(): string | null {
    const session = readAdminSession();
    if (!session?.accessToken) {
      setError("انتهت الجلسة، يرجى تسجيل الدخول من جديد.");
      return null;
    }
    return session.accessToken;
  }

  async function loadData() {
    const accessToken = token();
    if (!accessToken) return;
    try {
      const [loadedAdmins, loadedRoles] = await Promise.all([
        adminApi.adminUsers(accessToken),
        adminApi.adminRoles(accessToken),
      ]);
      setAdmins(loadedAdmins);
      setRoles(loadedRoles);
    } catch (caught) {
      if (caught instanceof AdminApiError && caught.status === 403) {
        setForbidden(true);
        return;
      }
      setError(messageFor(caught, "تعذر تحميل حسابات الإدارة."));
    }
  }

  async function run(action: () => Promise<void>, fallback: string) {
    setIsSaving(true);
    setError("");
    setSuccess("");
    try {
      await action();
      await loadData();
    } catch (caught) {
      setError(messageFor(caught, fallback));
    } finally {
      setIsSaving(false);
    }
  }

  async function createAdmin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const accessToken = token();
    if (!accessToken) return;
    const email = form.email.trim().toLowerCase();
    const name = form.name.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || name.length < 2) {
      setError("أدخل بريدًا إلكترونيًا صحيحًا واسمًا من حرفين على الأقل.");
      return;
    }
    await run(async () => {
      const result = await adminApi.createAdminUser(accessToken, { email, name, roleName: form.roleName });
      setOneTime({ email: result.admin.email, password: result.temporaryPassword, reason: "created" });
      setCopied(false);
      setForm(emptyForm);
      setSuccess("تم إنشاء الحساب.");
    }, "تعذر إنشاء الحساب.");
  }

  async function changeRole(admin: ManagedAdmin, roleName: string) {
    const accessToken = token();
    if (!accessToken || roleName === admin.role?.name) return;
    if (!window.confirm(`تغيير دور ${admin.name} إلى «${roleLabel(roleName)}»؟`)) return;
    await run(async () => {
      await adminApi.updateAdminUser(accessToken, admin.id, { roleName });
      setSuccess("تم تغيير الدور.");
    }, "تعذر تغيير الدور.");
  }

  async function toggleStatus(admin: ManagedAdmin) {
    const accessToken = token();
    if (!accessToken) return;
    const disabling = admin.status === "active";
    const question = disabling
      ? `تعطيل حساب ${admin.name}؟ سيتم تسجيل خروجه من كل الأجهزة فورًا.`
      : `إعادة تفعيل حساب ${admin.name}؟`;
    if (!window.confirm(question)) return;
    await run(async () => {
      await adminApi.updateAdminUser(accessToken, admin.id, {
        status: disabling ? "disabled" : "active",
      });
      setSuccess(disabling ? "تم تعطيل الحساب وإنهاء جلساته." : "تمت إعادة تفعيل الحساب.");
    }, "تعذر تغيير حالة الحساب.");
  }

  async function resetPassword(admin: ManagedAdmin) {
    const accessToken = token();
    if (!accessToken) return;
    if (!window.confirm(`إعادة تعيين كلمة مرور ${admin.name}؟ ستتوقف كلمة المرور الحالية ويُسجَّل خروجه من كل الأجهزة.`)) return;
    await run(async () => {
      const result = await adminApi.resetAdminPassword(accessToken, admin.id);
      setOneTime({ email: admin.email, password: result.temporaryPassword, reason: "reset" });
      setCopied(false);
      setSuccess("تمت إعادة تعيين كلمة المرور.");
    }, "تعذر إعادة تعيين كلمة المرور.");
  }

  async function copyPassword() {
    if (!oneTime) return;
    try {
      await navigator.clipboard.writeText(oneTime.password);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  if (forbidden) {
    return (
      <AdminLayout title="المستخدمون والصلاحيات" eyebrow="حسابات الإدارة">
        <section className="card">
          <h2>لا تملك صلاحية إدارة الحسابات</h2>
          <p className="helper">
            هذه الصفحة متاحة للمدير العام ومدير العمليات فقط. لتغيير كلمة مرورك استخدم صفحة «حسابي».
          </p>
        </section>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="المستخدمون والصلاحيات" eyebrow="حسابات الإدارة">
      <div className="grid">
        {error ? <p className="error-message" role="alert">{error}</p> : null}
        {success ? <p className="success-message" role="status">{success}</p> : null}

        {oneTime ? (
          <section className="card one-time-password" aria-live="polite">
            <h2>{oneTime.reason === "created" ? "كلمة المرور المؤقتة للحساب الجديد" : "كلمة المرور المؤقتة الجديدة"}</h2>
            <p className="helper">
              الحساب: <strong><bdi>{oneTime.email}</bdi></strong>. سلّم كلمة المرور لصاحب الحساب بطريقة آمنة،
              واطلب منه تغييرها فور الدخول من صفحة «حسابي». <strong>لن تظهر مرة أخرى.</strong>
            </p>
            <p className="one-time-value" dir="ltr">{oneTime.password}</p>
            <div className="actions-row">
              <button className="primary-button" type="button" onClick={copyPassword}>
                {copied ? "تم النسخ" : "نسخ كلمة المرور"}
              </button>
              <button className="secondary-button" type="button" onClick={() => setOneTime(null)}>
                تم، إخفاء
              </button>
            </div>
          </section>
        ) : null}

        <section className="card">
          <h2>إضافة حساب إداري</h2>
          <form className="form-grid" onSubmit={createAdmin} noValidate>
            <div className="two-col">
              <label className="field">
                <span>الاسم</span>
                <input
                  value={form.name}
                  autoComplete="off"
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                />
              </label>
              <label className="field">
                <span>البريد الإلكتروني</span>
                <input
                  type="email"
                  dir="ltr"
                  value={form.email}
                  autoComplete="off"
                  onChange={(event) => setForm({ ...form, email: event.target.value })}
                />
              </label>
            </div>
            <label className="field">
              <span>الدور</span>
              <select
                value={form.roleName}
                onChange={(event) => setForm({ ...form, roleName: event.target.value })}
              >
                {roles.map((role) => (
                  <option key={role.name} value={role.name}>
                    {roleLabel(role.name)}
                  </option>
                ))}
              </select>
            </label>
            <p className="helper">ستظهر كلمة مرور مؤقتة مرة واحدة بعد الإنشاء.</p>
            <div className="actions-row">
              <button className="primary-button" disabled={isSaving} type="submit">
                إنشاء الحساب
              </button>
            </div>
          </form>
        </section>

        <section className="card">
          <h2>حسابات الإدارة ({admins.length})</h2>
          {admins.length === 0 ? <p className="helper">لا توجد حسابات.</p> : null}
          {admins.map((admin) => (
            <article className="admin-row" key={admin.id}>
              <div>
                <strong>{admin.name}</strong>
                <p className="muted">
                  <bdi>{admin.email}</bdi>
                </p>
              </div>
              <label className="field compact-field">
                <span className="visually-hidden">دور {admin.name}</span>
                <select
                  value={admin.role?.name ?? ""}
                  disabled={isSaving}
                  onChange={(event) => changeRole(admin, event.target.value)}
                >
                  {roles.map((role) => (
                    <option key={role.name} value={role.name}>
                      {roleLabel(role.name)}
                    </option>
                  ))}
                </select>
              </label>
              <span className="muted">
                آخر دخول
                <br />
                {formatDateTime(admin.lastLoginAt)}
              </span>
              <Badge value={admin.status === "active" ? "نشط" : "موقوف"} />
              <div className="actions-row">
                <button
                  className="secondary-button compact-action"
                  type="button"
                  disabled={isSaving}
                  onClick={() => resetPassword(admin)}
                >
                  إعادة تعيين كلمة المرور
                </button>
                <button
                  className="danger-button compact-action"
                  type="button"
                  disabled={isSaving}
                  onClick={() => toggleStatus(admin)}
                >
                  {admin.status === "active" ? "تعطيل" : "تفعيل"}
                </button>
              </div>
            </article>
          ))}
        </section>
      </div>
    </AdminLayout>
  );
}
