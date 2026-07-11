"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { AdminLayout, Badge } from "@/components/AdminLayout";
import { OpsReference, OpsStore, adminApi, readAdminSession } from "@/lib/api";

const emptyForm = {
  id: "",
  nameAr: "",
  categoryId: "",
  cityId: "",
  areaId: "",
  address: "",
  phone: "",
  whatsapp: "",
  description: "",
  status: "active",
};

type StoreForm = typeof emptyForm;

export default function StoresPage() {
  const [stores, setStores] = useState<OpsStore[]>([]);
  const [refs, setRefs] = useState<OpsReference>({
    categories: [],
    cities: [],
    areas: [],
  });
  const [form, setForm] = useState<StoreForm>(emptyForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    void loadData();
  }, []);

  const areas = useMemo(
    () => refs.areas.filter((area) => !form.cityId || area.cityId === form.cityId),
    [form.cityId, refs.areas],
  );

  async function loadData() {
    const session = readAdminSession();
    if (!session?.accessToken) {
      setError("انتهت الجلسة، يرجى تسجيل الدخول من جديد");
      return;
    }
    try {
      const [loadedStores, loadedRefs] = await Promise.all([
        adminApi.opsStores(session.accessToken),
        adminApi.opsReferences(session.accessToken),
      ]);
      setStores(loadedStores);
      setRefs(loadedRefs);
    } catch {
      setError("تعذر تحميل بيانات المتاجر.");
    }
  }

  async function saveStore(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const session = readAdminSession();
    if (!session?.accessToken) {
      setError("انتهت الجلسة، يرجى تسجيل الدخول من جديد");
      return;
    }
    const reasons = validateStore(form);
    if (reasons.length > 0) {
      setError(reasons.join(" "));
      return;
    }
    const payload = {
      nameAr: form.nameAr.trim(),
      categoryId: form.categoryId,
      cityId: form.cityId,
      areaId: form.areaId,
      address: form.address.trim(),
      phone: form.phone.trim() || undefined,
      whatsapp: form.whatsapp.trim() || undefined,
      description: form.description.trim() || undefined,
      status: form.status,
    };
    setIsSaving(true);
    setError("");
    setSuccess("");
    try {
      if (form.id) {
        await adminApi.updateOpsStore(session.accessToken, form.id, payload);
        setSuccess("تم تعديل المتجر.");
      } else {
        await adminApi.createOpsStore(session.accessToken, payload);
        setSuccess("تمت إضافة المتجر.");
      }
      setForm(emptyForm);
      await loadData();
    } catch {
      setError("تعذر حفظ المتجر. تحقق من البيانات والصلاحيات.");
    } finally {
      setIsSaving(false);
    }
  }

  async function toggleStore(store: OpsStore) {
    const session = readAdminSession();
    if (!session?.accessToken || !store.id) return;
    setIsSaving(true);
    setError("");
    setSuccess("");
    try {
      await adminApi.updateOpsStore(session.accessToken, store.id, {
        status: store.status === "active" ? "inactive" : "active",
      });
      setSuccess(store.status === "active" ? "تم تعطيل المتجر بدون حذف." : "تم تفعيل المتجر.");
      await loadData();
    } catch {
      setError("تعذر تغيير حالة المتجر.");
    } finally {
      setIsSaving(false);
    }
  }

  function editStore(store: OpsStore) {
    setForm({
      id: store.id,
      nameAr: store.nameAr || "",
      categoryId: store.categoryId || "",
      cityId: store.cityId || "",
      areaId: store.areaId || "",
      address: store.address || "",
      phone: store.phone || "",
      whatsapp: store.whatsapp || "",
      description: store.description || "",
      status: store.status || "active",
    });
  }

  return (
    <AdminLayout title="المتاجر" eyebrow="إدارة المتاجر MVP">
      <div className="grid">
        {error ? <p className="error-message">{error}</p> : null}
        {success ? <p className="success-note">{success}</p> : null}
        <section className="card">
          <h2>{form.id ? "تعديل متجر" : "إضافة متجر"}</h2>
          <form className="form-grid" onSubmit={saveStore} noValidate>
            <label className="field">
              <span>اسم المتجر</span>
              <input
                value={form.nameAr}
                onChange={(event) => setForm({ ...form, nameAr: event.target.value })}
              />
            </label>
            <div className="two-col">
              <label className="field">
                <span>الفئة</span>
                <select
                  value={form.categoryId}
                  onChange={(event) => setForm({ ...form, categoryId: event.target.value })}
                >
                  <option value="">اختر الفئة</option>
                  {refs.categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.nameAr || category.slug || category.id}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>الحالة</span>
                <select
                  value={form.status}
                  onChange={(event) => setForm({ ...form, status: event.target.value })}
                >
                  <option value="active">نشط</option>
                  <option value="inactive">غير نشط</option>
                </select>
              </label>
            </div>
            <div className="two-col">
              <label className="field">
                <span>المدينة</span>
                <select
                  value={form.cityId}
                  onChange={(event) =>
                    setForm({ ...form, cityId: event.target.value, areaId: "" })
                  }
                >
                  <option value="">اختر المدينة</option>
                  {refs.cities.map((city) => (
                    <option key={city.id} value={city.id}>
                      {city.nameAr || city.id}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>المنطقة</span>
                <select
                  value={form.areaId}
                  onChange={(event) => setForm({ ...form, areaId: event.target.value })}
                >
                  <option value="">اختر المنطقة</option>
                  {areas.map((area) => (
                    <option key={area.id} value={area.id}>
                      {area.nameAr || area.id}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="field">
              <span>العنوان</span>
              <input
                value={form.address}
                onChange={(event) => setForm({ ...form, address: event.target.value })}
              />
            </label>
            <div className="two-col">
              <label className="field">
                <span>الهاتف</span>
                <input
                  value={form.phone}
                  onChange={(event) => setForm({ ...form, phone: event.target.value })}
                />
              </label>
              <label className="field">
                <span>واتساب</span>
                <input
                  value={form.whatsapp}
                  onChange={(event) => setForm({ ...form, whatsapp: event.target.value })}
                />
              </label>
            </div>
            <label className="field">
              <span>الوصف</span>
              <textarea
                rows={3}
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
              />
            </label>
            <div className="actions-row">
              <button className="primary-button" disabled={isSaving} type="submit">
                {form.id ? "حفظ التعديل" : "إضافة متجر"}
              </button>
              {form.id ? (
                <button
                  className="secondary-button"
                  type="button"
                  onClick={() => setForm(emptyForm)}
                >
                  إلغاء التعديل
                </button>
              ) : null}
            </div>
          </form>
        </section>

        <section className="card">
          <h2>قائمة المتاجر</h2>
          {stores.length === 0 ? <p className="helper">لا توجد متاجر حاليا.</p> : null}
          {stores.map((store) => (
            <article className="wide-row list-row" key={store.id}>
              <div>
                <strong>{store.nameAr || "متجر بدون اسم"}</strong>
                <p className="muted">
                  {store.category?.nameAr || store.categoryId || "فئة غير محددة"}
                </p>
              </div>
              <span>{store.city?.nameAr || store.cityId || "مدينة غير محددة"}</span>
              <span>{store.area?.nameAr || store.areaId || "منطقة غير محددة"}</span>
              <span>{store.address || "عنوان غير متوفر"}</span>
              <Badge value={store.status === "active" ? "نشط" : "غير نشط"} />
              <div className="actions-row">
                <button
                  className="secondary-button compact-action"
                  type="button"
                  onClick={() => editStore(store)}
                >
                  تعديل
                </button>
                <button
                  className="danger-button compact-action"
                  type="button"
                  disabled={isSaving}
                  onClick={() => toggleStore(store)}
                >
                  {store.status === "active" ? "تعطيل" : "تفعيل"}
                </button>
              </div>
            </article>
          ))}
        </section>

        <section className="card controlled-placeholder">
          <h2>الفروع والموقع</h2>
          <p className="helper">
            إدارة فروع المتاجر من لوحة الإدارة مؤجلة إلى sprint منفصل. لا توجد
            أزرار وهمية أو بيانات غير مدعومة في هذا hotfix.
          </p>
        </section>
      </div>
    </AdminLayout>
  );
}

function validateStore(form: StoreForm): string[] {
  const reasons: string[] = [];
  if (!form.nameAr.trim()) reasons.push("اسم المتجر مطلوب.");
  if (!form.categoryId) reasons.push("الفئة مطلوبة.");
  if (!form.cityId) reasons.push("المدينة مطلوبة.");
  if (!form.areaId) reasons.push("المنطقة مطلوبة.");
  if (!form.address.trim()) reasons.push("العنوان مطلوب.");
  return reasons;
}
