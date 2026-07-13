"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MerchantApiError, merchantApi } from "@/lib/api";
import { loadMerchantSession, saveMerchantSession } from "@/lib/session";

export default function MerchantLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("merchant.owner@affario.local");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (loadMerchantSession()) {
      router.replace("/dashboard");
    }
  }, [router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const tokens = await merchantApi.login(identifier.trim(), password);
      saveMerchantSession(tokens);
      router.replace("/dashboard");
    } catch (caught) {
      const apiError = caught instanceof MerchantApiError ? caught : null;
      setError(
        apiError?.status === 401
          ? "البيانات غير صحيحة، تحقق من البريد وكلمة المرور"
          : "تعذر تسجيل الدخول، حاول لاحقاً",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <div className="brand-row">
          <span className="brand-mark">A</span>
          <div>
            <strong>Affario</strong>
            <p className="muted">لوحة التجار</p>
          </div>
        </div>
        <div style={{ height: 22 }} />
        <h1>تسجيل دخول التاجر</h1>
        <p>
          أدخل بياناتك لعرض بيانات متجرك وعروضك
        </p>

        <form className="form-grid" onSubmit={handleSubmit}>
          <label className="field">
            <span>البريد الإلكتروني</span>
            <input
              id="merchant-login-email"
              name="email"
              className="ltr-input"
              type="email"
              autoComplete="username"
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              placeholder="merchant.owner@affario.local"
              required
            />
          </label>
          <label className="field">
            <span>كلمة المرور</span>
            <input
              id="merchant-login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
              required
            />
          </label>
          {error ? <p className="error-message">{error}</p> : null}
          <button className="primary-button" type="submit" disabled={isSubmitting}>
            {isSubmitting
              ? "جاري الدخول..."
              : "دخول"}
          </button>
        </form>
        <p className="helper">
          للتجربة المحلية: merchant.owner@affario.local أو merchant.staff@affario.local
        </p>
      </section>
    </main>
  );
}
