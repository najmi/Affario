"use client";

import type { FormEvent } from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { adminApi, saveAdminSession } from "@/lib/api";

export default function AdminLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("superadmin@affario.local");
  const [password, setPassword] = useState("AffarioAdmin123!");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsLoading(true);
    try {
      const tokens = await adminApi.login(identifier.trim(), password);
      saveAdminSession(tokens);
      router.push("/deal-reviews");
    } catch {
      setError("تعذر تسجيل الدخول. تأكد من البريد وكلمة المرور ثم حاول مرة أخرى.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <div className="brand-row">
          <span className="brand-mark">A</span>
          <div>
            <strong>Affario</strong>
            <p className="muted">لوحة الإدارة</p>
          </div>
        </div>
        <h1>دخول الإدارة</h1>
        <p className="helper">سجل الدخول لمراجعة عروض التجار قبل نشرها للمستخدمين.</p>
        <form className="form-grid" onSubmit={submit}>
          <label className="field">
            <span>البريد الإلكتروني</span>
            <input
              autoComplete="username"
              dir="ltr"
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              placeholder="admin@affario.local"
              required
            />
          </label>
          <label className="field">
            <span>كلمة المرور</span>
            <input
              autoComplete="current-password"
              dir="ltr"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
              type="password"
              required
            />
          </label>
          {error ? <p className="error-message">{error}</p> : null}
          <button className="primary-button" type="submit" disabled={isLoading}>
            {isLoading ? "جاري الدخول..." : "دخول"}
          </button>
        </form>
      </section>
    </main>
  );
}
