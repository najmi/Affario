"use client";

import type { FormEvent } from "react";
import { useEffect, useMemo, useState } from "react";
import { AdminLayout, Badge } from "@/components/AdminLayout";
import {
  adminApi,
  clearAdminSession,
  OpsOffer,
  OpsReference,
  OpsStore,
  OpsSubmission,
  readAdminSession,
  resolveImageUrl,
} from "@/lib/api";

const emptyStore = {
  id: "",
  nameAr: "",
  categoryId: "",
  cityId: "",
  areaId: "",
  address: "",
  description: "",
  phone: "",
  whatsapp: "",
  status: "active",
};

const emptyOffer = {
  id: "",
  storeId: "",
  title: "",
  discountPercent: 10,
  description: "",
  startDate: new Date().toISOString().slice(0, 10),
  endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  conditions: "",
  imageUrl: "",
  status: "active",
};

export default function PilotOpsPage() {
  const [token, setToken] = useState("");
  const [activeTab, setActiveTab] = useState<"stores" | "offers" | "submissions">("stores");
  const [metrics, setMetrics] = useState({ stores: 0, activeOffers: 0, pendingSubmissions: 0 });
  const [references, setReferences] = useState<OpsReference>({ categories: [], cities: [], areas: [] });
  const [stores, setStores] = useState<OpsStore[]>([]);
  const [offers, setOffers] = useState<OpsOffer[]>([]);
  const [submissions, setSubmissions] = useState<OpsSubmission[]>([]);
  const [storeForm, setStoreForm] = useState(emptyStore);
  const [offerForm, setOfferForm] = useState(emptyOffer);
  const [offerImageFile, setOfferImageFile] = useState<File | null>(null);
  const [submissionNote, setSubmissionNote] = useState("");
  const [publicNote, setPublicNote] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const session = readAdminSession();
    if (!session?.accessToken) {
      setError("يرجى تسجيل الدخول للإدارة أولاً");
      setIsLoading(false);
      return;
    }
    setToken(session.accessToken);
    void loadAll(session.accessToken);
  }, []);

  const cityAreas = useMemo(
    () => references.areas.filter((area) => !storeForm.cityId || area.cityId === storeForm.cityId),
    [references.areas, storeForm.cityId],
  );

  async function loadAll(accessToken = token) {
    if (!accessToken) return;
    setIsLoading(true);
    setError("");
    try {
      const [dashboard, refs, storeRows, offerRows, submissionRows] = await Promise.all([
        adminApi.opsDashboard(accessToken),
        adminApi.opsReferences(accessToken),
        adminApi.opsStores(accessToken),
        adminApi.opsOffers(accessToken),
        adminApi.opsSubmissions(accessToken),
      ]);
      setMetrics(dashboard);
      setReferences(refs);
      setStores(storeRows);
      setOffers(offerRows);
      setSubmissions(submissionRows);
      setStoreForm((current) => ({
        ...current,
        categoryId: current.categoryId || refs.categories[0]?.id || "",
        cityId: current.cityId || refs.cities[0]?.id || "",
        areaId: current.areaId || refs.areas[0]?.id || "",
      }));
      setOfferForm((current) => ({
        ...current,
        storeId: current.storeId || storeRows[0]?.id || "",
      }));
    } catch {
      setError("تعذر تحميل بيانات عمليات التجربة");
    } finally {
      setIsLoading(false);
    }
  }

  async function submitStore(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    const validation = validateOpsStore(storeForm);
    if (validation.length) {
      setError(validation.join("، "));
      return;
    }
    try {
      const payload = {
        nameAr: storeForm.nameAr,
        categoryId: storeForm.categoryId,
        cityId: storeForm.cityId,
        areaId: storeForm.areaId,
        address: storeForm.address,
        description: storeForm.description,
        phone: storeForm.phone,
        whatsapp: storeForm.whatsapp,
        status: storeForm.status,
      };
      if (storeForm.id) {
        await adminApi.updateOpsStore(token, storeForm.id, payload);
      } else {
        await adminApi.createOpsStore(token, payload);
      }
      setMessage("تم حفظ المتجر");
      setStoreForm({ ...emptyStore, categoryId: references.categories[0]?.id || "", cityId: references.cities[0]?.id || "", areaId: references.areas[0]?.id || "" });
      await loadAll();
    } catch {
      setError("تعذر حفظ المتجر، تحقق من الحقول المطلوبة");
    }
  }

  async function submitOffer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    const validation = validateOpsOffer(offerForm, offerImageFile);
    if (validation.length) {
      setError(validation.join("، "));
      return;
    }
    try {
      const image = offerImageFile ? await adminApi.uploadOfferImage(token, offerImageFile) : null;
      const payload = {
        storeId: offerForm.storeId,
        title: offerForm.title,
        discountPercent: Number(offerForm.discountPercent),
        description: offerForm.description,
        startDate: offerForm.startDate,
        endDate: offerForm.endDate,
        conditions: offerForm.conditions,
        imageId: image?.id,
        status: offerForm.status,
      };
      if (offerForm.id) {
        await adminApi.updateOpsOffer(token, offerForm.id, payload);
      } else {
        await adminApi.createOpsOffer(token, payload);
      }
      setMessage("تم حفظ العرض");
      setOfferForm({ ...emptyOffer, storeId: stores[0]?.id || "" });
      setOfferImageFile(null);
      await loadAll();
    } catch {
      setError("تعذر حفظ العرض، تحقق من المتجر والتاريخ والخصم");
    }
  }

  async function updateSubmission(submission: OpsSubmission, status: string) {
    setMessage("");
    setError("");
    try {
      await adminApi.updateOpsSubmission(token, submission.type, submission.id, {
        status,
        internalNotes: submissionNote,
        publicNote,
      });
      setSubmissionNote("");
      setPublicNote("");
      setMessage("تم تحديث حالة الطلب");
      await loadAll();
    } catch {
      setError("تعذر تحديث الطلب");
    }
  }

  function editStore(store: OpsStore) {
    setActiveTab("stores");
    setStoreForm({
      id: store.id,
      nameAr: store.nameAr || "",
      categoryId: store.categoryId || "",
      cityId: store.cityId || "",
      areaId: store.areaId || "",
      address: store.address || "",
      description: store.description || "",
      phone: store.phone || "",
      whatsapp: store.whatsapp || "",
      status: store.status || "active",
    });
  }

  function editOffer(offer: OpsOffer) {
    setActiveTab("offers");
    setOfferForm({
      id: offer.id,
      storeId: offer.storeId || "",
      title: offer.title || "",
      discountPercent: Number(offer.discountValue || 10),
      description: offer.description || "",
      startDate: offer.startDate?.slice(0, 10) || emptyOffer.startDate,
      endDate: offer.endDate?.slice(0, 10) || emptyOffer.endDate,
      conditions: offer.terms || "",
      imageUrl: "",
      status: offer.status === "paused" ? "paused" : offer.status === "draft" ? "draft" : "active",
    });
  }

  return (
    <AdminLayout title="عمليات التجربة" eyebrow="Pilot Ops Console">
      <div className="grid ops-page">
        <section className="metrics-grid">
          <article className="card metric"><span className="muted">المتاجر</span><strong>{metrics.stores}</strong></article>
          <article className="card metric"><span className="muted">العروض النشطة</span><strong>{metrics.activeOffers}</strong></article>
          <article className="card metric"><span className="muted">طلبات بانتظار المراجعة</span><strong>{metrics.pendingSubmissions}</strong></article>
        </section>

        <div className="tabs">
          <button className="button" onClick={() => setActiveTab("stores")}>المتاجر</button>
          <button className="button" onClick={() => setActiveTab("offers")}>العروض</button>
          <button className="button" onClick={() => setActiveTab("submissions")}>طلبات التجار</button>
          <button className="button" onClick={() => loadAll()}>تحديث</button>
          <button className="button" onClick={() => { clearAdminSession(); window.location.href = "/"; }}>خروج</button>
        </div>

        {message ? <p className="success-message">{message}</p> : null}
        {error ? <p className="error-message">{error}</p> : null}
        {isLoading ? <p className="card">جاري تحميل البيانات...</p> : null}

        {activeTab === "stores" ? (
          <section className="two-col">
            <form className="card form-grid" onSubmit={submitStore}>
              <h2>{storeForm.id ? "تعديل متجر" : "إضافة متجر"}</h2>
              <Field label="اسم المتجر" value={storeForm.nameAr} onChange={(value) => setStoreForm({ ...storeForm, nameAr: value })} required />
              <Select label="الفئة" value={storeForm.categoryId} onChange={(value) => setStoreForm({ ...storeForm, categoryId: value })} options={references.categories.map((item) => [item.id, item.nameAr || item.id])} />
              <Select label="المدينة" value={storeForm.cityId} onChange={(value) => setStoreForm({ ...storeForm, cityId: value, areaId: "" })} options={references.cities.map((item) => [item.id, item.nameAr || item.id])} />
              <Select label="المنطقة" value={storeForm.areaId} onChange={(value) => setStoreForm({ ...storeForm, areaId: value })} options={cityAreas.map((item) => [item.id, item.nameAr || item.id])} />
              <Field label="العنوان" value={storeForm.address} onChange={(value) => setStoreForm({ ...storeForm, address: value })} />
              <Field label="الوصف" value={storeForm.description} onChange={(value) => setStoreForm({ ...storeForm, description: value })} textarea />
              <Field label="الهاتف" value={storeForm.phone} onChange={(value) => setStoreForm({ ...storeForm, phone: value })} />
              <Field label="واتساب" value={storeForm.whatsapp} onChange={(value) => setStoreForm({ ...storeForm, whatsapp: value })} />
              <Select label="الحالة" value={storeForm.status} onChange={(value) => setStoreForm({ ...storeForm, status: value })} options={[["active", "نشط"], ["inactive", "غير نشط"]]} />
              <button className="primary-button">حفظ المتجر</button>
            </form>
            <div className="card mini-list">
              <h2>قائمة المتاجر</h2>
              {stores.map((store) => (
                <button className="ops-row" key={store.id} onClick={() => editStore(store)}>
                  <strong>{store.nameAr || "متجر بدون اسم"}</strong>
                  <span>{store.category?.nameAr || "فئة غير محددة"}</span>
                  <span>{store.area?.nameAr || "منطقة غير محددة"}</span>
                  <Badge value={store.status === "active" ? "نشط" : "غير نشط"} />
                </button>
              ))}
            </div>
          </section>
        ) : null}

        {activeTab === "offers" ? (
          <section className="two-col">
            <form className="card form-grid" onSubmit={submitOffer}>
              <h2>{offerForm.id ? "تعديل عرض" : "إضافة عرض"}</h2>
              <Select label="المتجر" value={offerForm.storeId} onChange={(value) => setOfferForm({ ...offerForm, storeId: value })} options={stores.map((store) => [store.id, store.nameAr || store.id])} />
              <Field label="عنوان العرض" value={offerForm.title} onChange={(value) => setOfferForm({ ...offerForm, title: value })} required />
              <Field label="نسبة الخصم" type="number" value={String(offerForm.discountPercent)} onChange={(value) => setOfferForm({ ...offerForm, discountPercent: Number(value) })} required />
              <Field label="الوصف" value={offerForm.description} onChange={(value) => setOfferForm({ ...offerForm, description: value })} textarea />
              <Field label="تاريخ البداية" type="date" value={offerForm.startDate} onChange={(value) => setOfferForm({ ...offerForm, startDate: value })} required />
              <Field label="تاريخ النهاية" type="date" value={offerForm.endDate} onChange={(value) => setOfferForm({ ...offerForm, endDate: value })} required />
              <Field label="الشروط" value={offerForm.conditions} onChange={(value) => setOfferForm({ ...offerForm, conditions: value })} textarea />
              <label className="field">
                <span>صورة العرض</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => setOfferImageFile(event.target.files?.[0] ?? null)}
                />
              </label>
              <Select label="الحالة" value={offerForm.status} onChange={(value) => setOfferForm({ ...offerForm, status: value })} options={[["draft", "مسودة"], ["active", "منشور"], ["paused", "موقوف"]]} />
              <button className="primary-button">حفظ العرض</button>
            </form>
            <div className="card mini-list">
              <h2>قائمة العروض</h2>
              {offers.map((offer) => (
                <button className="ops-row" key={offer.id} onClick={() => editOffer(offer)}>
                  <strong>{offer.title || "عرض بدون عنوان"}</strong>
                  <span>{offer.store?.nameAr || "متجر غير محدد"}</span>
                  <span>{offer.displayDiscountLabel || `${offer.discountValue || 0}%`}</span>
                  <Badge value={offer.status === "active" ? "منشور" : offer.status === "paused" ? "موقوف" : "مسودة"} />
                </button>
              ))}
            </div>
          </section>
        ) : null}

        {activeTab === "submissions" ? (
          <section className="card mini-list">
            <h2>طلبات التجار</h2>
            <label className="field">
              <span>ملاحظة داخلية</span>
              <textarea value={submissionNote} onChange={(event) => setSubmissionNote(event.target.value)} />
            </label>
            <label className="field">
              <span>ملاحظة تظهر للتاجر</span>
              <textarea value={publicNote} onChange={(event) => setPublicNote(event.target.value)} />
            </label>
            {submissions.map((submission) => (
              <article className="ops-submission" key={`${submission.type}-${submission.id}`}>
                <div>
                  <strong>{submission.title || "طلب بدون عنوان"}</strong>
                  <p className="muted">{submission.type === "store" ? "طلب متجر" : "طلب عرض"} - {submission.contact || "بدون رقم"}</p>
                  {submission.startDate || submission.endDate ? (
                    <p className="muted">من {shortDate(submission.startDate)} إلى {shortDate(submission.endDate)}</p>
                  ) : null}
                  {submission.imageUrl ? (
                    <a href={resolveImageUrl(submission.imageUrl) || submission.imageUrl} target="_blank" rel="noreferrer">
                      معاينة صورة العرض
                    </a>
                  ) : null}
                  {submission.publicNote ? <p>{submission.publicNote}</p> : null}
                  <Badge value={submission.status || "pending_review"} />
                </div>
                <div className="actions">
                  {["needs_edit", "approved", "rejected", "published"].map((status) => (
                    <button className="button" key={status} onClick={() => updateSubmission(submission, status)}>
                      {statusLabel(status)}
                    </button>
                  ))}
                </div>
              </article>
            ))}
          </section>
        ) : null}
      </div>
    </AdminLayout>
  );
}

function Field({ label, value, onChange, textarea = false, type = "text", required = false }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  textarea?: boolean;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {textarea ? (
        <textarea value={value} onChange={(event) => onChange(event.target.value)} required={required} />
      ) : (
        <input type={type} value={value} onChange={(event) => onChange(event.target.value)} required={required} />
      )}
    </label>
  );
}

function Select({ label, value, onChange, options }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<[string, string]>;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} required>
        <option value="">اختر</option>
        {options.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select>
    </label>
  );
}

function statusLabel(status: string) {
  const labels: Record<string, string> = {
    pending_review: "بانتظار المراجعة",
    needs_edit: "يحتاج تعديل",
    approved: "معتمد",
    rejected: "مرفوض",
    published: "منشور",
  };
  return labels[status] || status;
}

function shortDate(value?: string | null) {
  return value ? value.slice(0, 10) : "غير محدد";
}

function validateOpsStore(form: typeof emptyStore) {
  const errors: string[] = [];
  if (!form.nameAr.trim()) errors.push("اسم المتجر مطلوب");
  if (!form.categoryId) errors.push("الفئة مطلوبة");
  if (!form.cityId) errors.push("المدينة مطلوبة");
  if (!form.areaId) errors.push("المنطقة مطلوبة");
  return errors;
}

function validateOpsOffer(form: typeof emptyOffer, image: File | null) {
  const errors: string[] = [];
  if (!form.storeId) errors.push("المتجر مطلوب");
  if (!form.title.trim()) errors.push("عنوان العرض مطلوب");
  if (!form.discountPercent) errors.push("نسبة الخصم مطلوبة");
  if (Number(form.discountPercent) < 1 || Number(form.discountPercent) > 90) {
    errors.push("نسبة الخصم يجب أن تكون بين 1 و 90");
  }
  if (!form.startDate) errors.push("تاريخ بداية العرض مطلوب");
  if (!form.endDate) errors.push("تاريخ نهاية العرض مطلوب");
  if (form.startDate && form.endDate && form.endDate < form.startDate) {
    errors.push("تاريخ نهاية العرض يجب ألا يكون قبل تاريخ البداية");
  }
  if (image && !["image/jpeg", "image/png", "image/webp"].includes(image.type)) {
    errors.push("الصورة يجب أن تكون ملف صورة صالح");
  }
  if (image && image.size > 3 * 1024 * 1024) {
    errors.push("حجم الصورة أكبر من الحد المسموح");
  }
  return errors;
}
