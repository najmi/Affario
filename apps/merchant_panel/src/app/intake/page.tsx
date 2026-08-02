"use client";

import type { FormEvent } from "react";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  IntakeReference,
  MerchantPilotSubmission,
  merchantApi,
  resolveImageUrl,
} from "@/lib/api";
import { loadMerchantSession } from "@/lib/session";

const emptyStore = {
  storeName: "",
  categoryId: "",
  cityId: "",
  areaId: "",
  address: "",
  contactName: "",
  contactPhone: "",
  whatsapp: "",
  notes: "",
};

const emptyOffer = {
  storeName: "",
  contactName: "",
  contactPhone: "",
  whatsapp: "",
  offerTitle: "",
  discountPercent: 10,
  description: "",
  startDate: new Date().toISOString().slice(0, 10),
  endDate: "",
  conditions: "",
};

export default function MerchantIntakePage() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [references, setReferences] = useState<IntakeReference>({ categories: [], cities: [], areas: [] });
  const [submissions, setSubmissions] = useState<MerchantPilotSubmission[]>([]);
  const [storeForm, setStoreForm] = useState(emptyStore);
  const [offerForm, setOfferForm] = useState(emptyOffer);
  const [offerImageFile, setOfferImageFile] = useState<File | null>(null);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    async function loadOwnerIntake() {
      const session = loadMerchantSession();
      if (!session?.accessToken) {
        router.replace("/");
        return;
      }
      try {
        const profile = await merchantApi.me(session.accessToken);
        const isOwner = profile.role === "merchant_owner" || profile.storeRole === "owner";
        if (!isOwner) {
          router.replace("/dashboard");
          return;
        }
        setIsAuthorized(true);
        setToken(session.accessToken);
        await loadInitial(session.accessToken);
      } catch {
        router.replace("/");
      }
    }
    void loadOwnerIntake();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  const storeAreas = useMemo(
    () => references.areas.filter((area) => !storeForm.cityId || area.cityId === storeForm.cityId),
    [references.areas, storeForm.cityId],
  );

  async function loadInitial(accessToken = token) {
    setErrors([]);
    try {
      const [refs, rows] = await Promise.all([
        merchantApi.intakeReferences(),
        merchantApi.merchantSubmissions(accessToken),
      ]);
      setReferences(refs);
      setSubmissions(rows);
      setStoreForm((current) => ({
        ...current,
        categoryId: current.categoryId || refs.categories[0]?.id || "",
        cityId: current.cityId || refs.cities[0]?.id || "",
        areaId: current.areaId || refs.areas[0]?.id || "",
      }));
    } catch {
      setErrors(["تعذر تحميل بيانات التاجر، حاول لاحقاً"]);
    }
  }

  async function submitStore(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    const validation = validateStore(storeForm);
    if (validation.length) {
      setErrors(validation);
      return;
    }
    setErrors([]);
    try {
      const response = await merchantApi.submitMerchantStoreIntake(token, storeForm);
      setStoreForm({ ...emptyStore, categoryId: references.categories[0]?.id || "", cityId: references.cities[0]?.id || "", areaId: references.areas[0]?.id || "" });
      setMessage(response.message || "تم إرسال البيانات للمراجعة من فريق Affario");
      await loadInitial();
    } catch {
      setErrors(["تعذر إرسال بيانات المتجر، تحقق من الحقول وحاول مرة أخرى"]);
    }
  }

  async function submitOffer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    const validation = validateOffer(offerForm, offerImageFile);
    if (validation.length) {
      setErrors(validation);
      return;
    }
    setErrors([]);
    try {
      const image = offerImageFile ? await merchantApi.uploadOfferImage(token, offerImageFile) : null;
      const response = await merchantApi.submitMerchantOfferIntake(token, {
        ...offerForm,
        discountPercent: Number(offerForm.discountPercent),
        imageId: image?.id,
      });
      setOfferForm(emptyOffer);
      setOfferImageFile(null);
      setMessage(response.message || "تم إرسال البيانات للمراجعة من فريق Affario");
      await loadInitial();
    } catch {
      setErrors(["تعذر إرسال بيانات العرض، تحقق من الحقول وحاول مرة أخرى"]);
    }
  }

  if (!isAuthorized) {
    return <main className="login-page intake-page" aria-busy="true" />;
  }

  return (
    <main className="login-page intake-page">
      <section className="login-card intake-card">
        <div className="brand-row">
          <span className="brand-mark">A</span>
          <div>
            <strong>Affario</strong>
            <p className="muted">لوحة إدخال بيانات التجار</p>
          </div>
        </div>
        <h1>إرسال بيانات متجر أو عرض</h1>
        <p className="helper">الطلبات لا تُنشر مباشرة. سيقوم فريق Affario بمراجعتها قبل الظهور في التطبيق.</p>
        {message ? <p className="success-message">{message}</p> : null}
        {errors.length ? (
          <div className="error-message">
            {errors.map((error) => <p key={error}>{error}</p>)}
          </div>
        ) : null}

        <section className="form-section">
          <h2>حالة طلباتي</h2>
          {submissions.length ? submissions.map((submission) => (
            <article className="submission-row" key={`${submission.type}-${submission.id}`}>
              <strong>{submission.title || "طلب بدون عنوان"}</strong>
              <span>{submission.type === "store" ? "متجر" : "عرض"} - {statusLabel(submission.status)}</span>
              {submission.publicNote ? <p>{submission.publicNote}</p> : null}
              {submission.imageUrl ? (
                <a href={resolveImageUrl(submission.imageUrl) || submission.imageUrl} target="_blank" rel="noreferrer">
                  صورة العرض المرسلة
                </a>
              ) : null}
            </article>
          )) : <p className="muted">لا توجد طلبات مرسلة حالياً</p>}
        </section>

        <div className="intake-grid">
          <form className="form-grid form-section" onSubmit={submitStore}>
            <h2>بيانات المتجر</h2>
            <Field id="intake-store-name" name="storeName" label="اسم المتجر" value={storeForm.storeName} onChange={(value) => setStoreForm({ ...storeForm, storeName: value })} />
            <Select id="intake-store-category" name="categoryId" label="الفئة" value={storeForm.categoryId} onChange={(value) => setStoreForm({ ...storeForm, categoryId: value })} options={references.categories.map((item) => [item.id, item.nameAr || item.id])} />
            <Select id="intake-store-city" name="cityId" label="المدينة" value={storeForm.cityId} onChange={(value) => setStoreForm({ ...storeForm, cityId: value, areaId: "" })} options={references.cities.map((item) => [item.id, item.nameAr || item.id])} />
            <Select id="intake-store-area" name="areaId" label="المنطقة" value={storeForm.areaId} onChange={(value) => setStoreForm({ ...storeForm, areaId: value })} options={storeAreas.map((item) => [item.id, item.nameAr || item.id])} />
            <Field id="intake-store-address" name="storeAddress" label="العنوان" value={storeForm.address} onChange={(value) => setStoreForm({ ...storeForm, address: value })} />
            <Field id="intake-store-contact-name" name="contactName" label="اسم التواصل" value={storeForm.contactName} onChange={(value) => setStoreForm({ ...storeForm, contactName: value })} />
            <Field id="intake-store-contact-phone" name="contactPhone" label="الهاتف" value={storeForm.contactPhone} onChange={(value) => setStoreForm({ ...storeForm, contactPhone: value })} />
            <Field id="intake-store-whatsapp" name="whatsapp" label="واتساب" value={storeForm.whatsapp} onChange={(value) => setStoreForm({ ...storeForm, whatsapp: value })} />
            <Field id="intake-store-notes" name="notes" label="ملاحظات" value={storeForm.notes} onChange={(value) => setStoreForm({ ...storeForm, notes: value })} textarea />
            <button className="primary-button">إرسال بيانات المتجر</button>
          </form>

          <form className="form-grid form-section" onSubmit={submitOffer}>
            <h2>بيانات العرض</h2>
            <Field id="intake-offer-store-name" name="storeName" label="اسم المتجر" value={offerForm.storeName} onChange={(value) => setOfferForm({ ...offerForm, storeName: value })} />
            <Field id="intake-offer-title" name="offerTitleAr" label="عنوان العرض" value={offerForm.offerTitle} onChange={(value) => setOfferForm({ ...offerForm, offerTitle: value })} />
            <Field id="intake-offer-discount-percent" name="discountPercent" label="نسبة الخصم" type="number" value={String(offerForm.discountPercent)} onChange={(value) => setOfferForm({ ...offerForm, discountPercent: Number(value) })} />
            <Field id="intake-offer-description" name="description" label="وصف مختصر" value={offerForm.description} onChange={(value) => setOfferForm({ ...offerForm, description: value })} textarea />
            <Field id="intake-offer-start-date" name="startDate" label="تاريخ بداية العرض" type="date" value={offerForm.startDate} onChange={(value) => setOfferForm({ ...offerForm, startDate: value })} />
            <Field id="intake-offer-end-date" name="endDate" label="تاريخ نهاية العرض" type="date" value={offerForm.endDate} onChange={(value) => setOfferForm({ ...offerForm, endDate: value })} />
            <label className="field">
              <span>صورة العرض</span>
              <input
                id="intake-offer-image"
                name="offerImage"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => setOfferImageFile(event.target.files?.[0] ?? null)}
              />
            </label>
            <Field id="intake-offer-conditions" name="conditions" label="الشروط" value={offerForm.conditions} onChange={(value) => setOfferForm({ ...offerForm, conditions: value })} textarea />
            <Field id="intake-offer-contact-name" name="contactName" label="اسم التواصل" value={offerForm.contactName} onChange={(value) => setOfferForm({ ...offerForm, contactName: value })} />
            <Field id="intake-offer-contact-phone" name="contactPhone" label="الهاتف أو واتساب" value={offerForm.contactPhone} onChange={(value) => setOfferForm({ ...offerForm, contactPhone: value })} />
            <button className="primary-button">إرسال بيانات العرض</button>
          </form>
        </div>
      </section>
    </main>
  );
}

function validateStore(form: typeof emptyStore) {
  const errors: string[] = [];
  if (!form.storeName.trim()) errors.push("اسم المتجر مطلوب");
  if (!form.categoryId) errors.push("الفئة مطلوبة");
  if (!form.cityId) errors.push("المدينة مطلوبة");
  if (!form.areaId) errors.push("المنطقة مطلوبة");
  if (!form.address.trim()) errors.push("العنوان مطلوب");
  if (!form.contactName.trim()) errors.push("اسم التواصل مطلوب");
  if (!form.contactPhone.trim()) errors.push("رقم الهاتف أو واتساب مطلوب");
  return errors;
}

function validateOffer(form: typeof emptyOffer, image: File | null) {
  const errors: string[] = [];
  if (!form.storeName.trim()) errors.push("اسم المتجر مطلوب");
  if (!form.offerTitle.trim()) errors.push("عنوان العرض مطلوب");
  if (!form.discountPercent) errors.push("نسبة الخصم مطلوبة");
  if (Number(form.discountPercent) < 1 || Number(form.discountPercent) > 90) {
    errors.push("نسبة الخصم يجب أن تكون بين 1 و 90");
  }
  if (!form.startDate) errors.push("تاريخ بداية العرض مطلوب");
  if (!form.endDate) errors.push("تاريخ نهاية العرض مطلوب");
  if (form.startDate && form.endDate && form.endDate < form.startDate) {
    errors.push("تاريخ نهاية العرض يجب ألا يكون قبل تاريخ البداية");
  }
  if (!form.contactPhone.trim()) errors.push("رقم الهاتف أو واتساب مطلوب");
  if (image && !["image/jpeg", "image/png", "image/webp"].includes(image.type)) {
    errors.push("الصورة يجب أن تكون ملف صورة صالح");
  }
  if (image && image.size > 3 * 1024 * 1024) {
    errors.push("حجم الصورة أكبر من الحد المسموح");
  }
  return errors;
}

function Field({ id, name, label, value, onChange, textarea = false, type = "text" }: {
  id: string;
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  textarea?: boolean;
  type?: string;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {textarea ? (
        <textarea id={id} name={name} value={value} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <input id={id} name={name} type={type} value={value} onChange={(event) => onChange(event.target.value)} onWheel={type === "number" ? preventNumberWheel : undefined} />
      )}
    </label>
  );
}

function Select({ id, name, label, value, onChange, options }: {
  id: string;
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<[string, string]>;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <select id={id} name={name} value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">اختر</option>
        {options.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select>
    </label>
  );
}

function preventNumberWheel(event: React.WheelEvent<HTMLInputElement>) {
  event.currentTarget.blur();
}

function statusLabel(status?: string | null) {
  const labels: Record<string, string> = {
    pending_review: "قيد المراجعة",
    needs_edit: "يحتاج تعديل",
    approved: "تمت الموافقة",
    rejected: "مرفوض",
    published: "تم النشر",
    paused: "متوقف مؤقتاً",
    draft: "مسودة",
  };
  return status ? labels[status] || status : "غير محدد";
}
