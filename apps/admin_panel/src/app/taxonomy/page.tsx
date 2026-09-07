"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import { OpsReference, adminApi, readAdminSession } from "@/lib/api";

export default function TaxonomyPage() {
  const [refs, setRefs] = useState<OpsReference>({
    categories: [],
    cities: [],
    areas: [],
  });
  const [error, setError] = useState("");
  const [draftOrders, setDraftOrders] = useState<Record<string, string>>({});
  const [orderStatus, setOrderStatus] = useState<Record<string, "saving" | "saved" | "error">>({});
  const savingOrders = useRef(new Set<string>());

  useEffect(() => {
    const session = readAdminSession();
    if (!session?.accessToken) {
      setError("انتهت الجلسة، يرجى تسجيل الدخول من جديد");
      return;
    }
    adminApi
      .opsReferences(session.accessToken)
      .then((loaded) => {
        setRefs(loaded);
        setDraftOrders(Object.fromEntries(loaded.categories.map((category) => [category.id, String(category.sortOrder ?? 0)])));
      })
      .catch(() => setError("تعذر تحميل الفئات والمناطق."));
  }, []);

  async function saveOrder(id: string, rawValue: string) {
    if (savingOrders.current.has(id)) return;
    const session = readAdminSession();
    const category = refs.categories.find((item) => item.id === id);
    const value = rawValue.trim();
    const sortOrder = Number(value);
    if (!session?.accessToken || !category || !value || !Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 9999) {
      setOrderStatus((current) => ({ ...current, [id]: "error" }));
      return;
    }
    if (sortOrder === category.sortOrder) return;
    savingOrders.current.add(id);
    setOrderStatus((current) => ({ ...current, [id]: "saving" }));
    try {
      const updated = await adminApi.updateCategoryOrder(session.accessToken, id, sortOrder);
      setRefs((current) => ({
        ...current,
        categories: current.categories.map((category) => category.id === id ? { ...category, sortOrder: updated.sortOrder } : category),
      }));
      setDraftOrders((current) => ({ ...current, [id]: String(updated.sortOrder) }));
      setOrderStatus((current) => ({ ...current, [id]: "saved" }));
    } catch {
      setDraftOrders((current) => ({ ...current, [id]: String(category.sortOrder ?? 0) }));
      setOrderStatus((current) => ({ ...current, [id]: "error" }));
    } finally {
      savingOrders.current.delete(id);
    }
  }

  async function moveCategory(id: string, direction: "up" | "down") {
    if (savingOrders.current.has(id)) return;
    const session = readAdminSession();
    if (!session?.accessToken) return;
    savingOrders.current.add(id);
    setOrderStatus((current) => ({ ...current, [id]: "saving" }));
    try {
      const categories = await adminApi.moveCategory(session.accessToken, id, direction);
      setRefs((current) => ({ ...current, categories }));
      setDraftOrders(Object.fromEntries(categories.map((category) => [category.id, String(category.sortOrder)])));
      setOrderStatus((current) => ({ ...current, [id]: "saved" }));
    } catch {
      setOrderStatus((current) => ({ ...current, [id]: "error" }));
    } finally {
      savingOrders.current.delete(id);
    }
  }

  return (
    <AdminLayout title="الفئات والمناطق" eyebrow="ترتيب الفئات قابل للتعديل؛ المدن والمناطق للقراءة فقط">
      <div className="grid">
        {error ? <p className="error-message">{error}</p> : null}
        <section className="taxonomy-grid">
          <section className="card taxonomy-section">
            <h2>الفئات</h2>
            <p className="helper">يمكن تعديل ترتيب عرض الفئات.</p>
            <div className="mini-list">
              {refs.categories.map((item, index) => {
                const duplicate = refs.categories.some((other) => other.id !== item.id && other.sortOrder === item.sortOrder);
                const state = orderStatus[item.id];
                return <div className="taxonomy-item taxonomy-category-row" key={item.id}>
                  <strong className="taxonomy-category-name">{item.nameAr || item.slug || item.id}</strong>
                  <div className="taxonomy-controls"><div className="taxonomy-move-actions"><button type="button" aria-label="تحريك الفئة للأعلى" disabled={index === 0 || savingOrders.current.has(item.id)} onClick={() => void moveCategory(item.id, "up")}>▲</button><button type="button" aria-label="تحريك الفئة للأسفل" disabled={index === refs.categories.length - 1 || savingOrders.current.has(item.id)} onClick={() => void moveCategory(item.id, "down")}>▼</button></div><form className="taxonomy-order-control" onSubmit={(event: FormEvent<HTMLFormElement>) => {
                    event.preventDefault();
                    const value = new FormData(event.currentTarget).get("sortOrder");
                    void saveOrder(item.id, typeof value === "string" ? value : "");
                    event.currentTarget.querySelector("input")?.blur();
                  }}>
                    <label>ترتيب العرض<input aria-label={`ترتيب العرض ${item.nameAr || item.id}`} name="sortOrder" type="number" inputMode="numeric" min="0" max="9999" value={draftOrders[item.id] ?? ""} onChange={(event) => setDraftOrders((current) => ({ ...current, [item.id]: event.target.value }))} onBlur={(event) => void saveOrder(item.id, event.currentTarget.value)} /></label>
                    {state === "saving" ? <small>جارٍ الحفظ...</small> : null}
                    {state === "saved" ? <small className="saved-order">تم الحفظ</small> : null}
                    {state === "error" ? <small className="error-message">قيمة غير صالحة أو تعذر الحفظ.</small> : null}
                  </form></div>
                  {duplicate ? <small className="helper taxonomy-duplicate-warning">هناك فئة أخرى تستخدم نفس ترتيب العرض</small> : null}
                </div>;
              })}
            </div>
          </section>
          <TaxonomySection
            title="المدن"
            items={refs.cities.map((item) => item.nameAr || item.id)}
          />
          <TaxonomySection
            title="المناطق"
            items={refs.areas.map((item) => item.nameAr || item.id)}
          />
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
