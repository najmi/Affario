"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { MerchantLayout } from "@/components/MerchantLayout";
import {
  BranchPayload,
  IntakeReference,
  MerchantApiError,
  MerchantBranch,
  MerchantProfile,
  MerchantStore,
  ar,
  merchantApi,
  resolveImageUrl,
} from "@/lib/api";
import { clearMerchantSession, loadMerchantSession } from "@/lib/session";

const emptyBranchForm = {
  id: "",
  name: "",
  cityId: "",
  areaId: "",
  address: "",
  phone: "",
  whatsapp: "",
};

type BranchForm = typeof emptyBranchForm;
type BranchFilter = "all" | "active" | "inactive";

export default function StoreProfilePage() {
  const [profile, setProfile] = useState<MerchantProfile | null>(null);
  const [store, setStore] = useState<MerchantStore | null>(null);
  const [storeForm, setStoreForm] = useState({ nameAr: "", description: "", address: "", phone: "", whatsapp: "", openingHours: "" });
  const [isEditingStore, setIsEditingStore] = useState(false);
  const [isAddingBranch, setIsAddingBranch] = useState(false);
  const [storeErrors, setStoreErrors] = useState({ phone: "", whatsapp: "" });
  const [storeFeedback, setStoreFeedback] = useState({ success: "", error: "", sessionExpired: false });
  const [storeImageErrors, setStoreImageErrors] = useState({ logo: "", cover: "" });
  const [previews, setPreviews] = useState({ logo: "", cover: "" });
  const [branches, setBranches] = useState<MerchantBranch[]>([]);
  const [references, setReferences] = useState<IntakeReference>({
    categories: [],
    cities: [],
    areas: [],
  });
  const [form, setForm] = useState<BranchForm>(emptyBranchForm);
  const [branchFilter, setBranchFilter] = useState<BranchFilter>("all");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [branchFormError, setBranchFormError] = useState("");
  const [branchFieldErrors, setBranchFieldErrors] = useState({ phone: "", whatsapp: "" });
  const [branchSessionExpired, setBranchSessionExpired] = useState(false);
  const editingFormRef = useRef<HTMLFormElement | null>(null);

  useEffect(() => {
    void loadData();
  }, []);

  const cityAreas = useMemo(
    () => references.areas.filter((area) => form.cityId && area.cityId === form.cityId),
    [form.cityId, references.areas],
  );
  const cityHasAreaOptions = Boolean(form.cityId && cityAreas.length > 0);
  const phoneError = branchPhoneError(form.phone);
  const whatsappError = branchPhoneError(form.whatsapp);
  const categoryName = references.categories.find((category) => category.id === store?.categoryId)?.nameAr || "غير متوفر";
  const isOwner = profile?.role === "merchant_owner" || profile?.storeRole === "owner";
  const canEditStore = isOwner && isEditingStore;
  const orderedBranches = useMemo(() => sortBranchesForDisplay(branches), [branches]);
  const branchCounts = useMemo(
    () => ({
      all: orderedBranches.length,
      active: orderedBranches.filter((branch) => branch.status === "active").length,
      inactive: orderedBranches.filter((branch) => branch.status !== "active").length,
    }),
    [orderedBranches],
  );
  const visibleBranches = useMemo(() => {
    if (branchFilter === "all") return orderedBranches;
    return orderedBranches.filter((branch) =>
      branchFilter === "active" ? branch.status === "active" : branch.status !== "active",
    );
  }, [branchFilter, orderedBranches]);

  useEffect(() => {
    if (!form.id || !editingFormRef.current) return;
    editingFormRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    const firstField = editingFormRef.current.querySelector("input, select, textarea");
    if (firstField instanceof HTMLElement) {
      firstField.focus({ preventScroll: true });
    }
  }, [form.id]);

  useEffect(() => () => {
    for (const preview of Object.values(previews)) if (preview.startsWith("blob:")) URL.revokeObjectURL(preview);
  }, []);

  function clearStorePreviews() {
    setPreviews((current) => {
      for (const preview of Object.values(current)) {
        if (preview.startsWith("blob:")) URL.revokeObjectURL(preview);
      }
      return { logo: "", cover: "" };
    });
  }

  async function loadData() {
    setStoreFeedback({ success: "", error: "", sessionExpired: false });
    const session = loadMerchantSession();
    if (!session?.accessToken) {
      setError(ar("unauthorized"));
      return;
    }
    setIsLoading(true);
    setError("");
    try {
      const [loadedProfile, loadedStore, loadedBranches, loadedReferences] = await Promise.all([
        merchantApi.me(session.accessToken),
        merchantApi.store(session.accessToken),
        merchantApi.branches(session.accessToken),
        merchantApi.intakeReferences(),
      ]);
      setProfile(loadedProfile);
      setStore(loadedStore);
      clearStorePreviews();
      setStoreForm({ nameAr: loadedStore.nameAr ?? "", description: loadedStore.description ?? "", address: loadedStore.address ?? "", phone: loadedStore.phone ?? "", whatsapp: loadedStore.whatsapp ?? "", openingHours: loadedStore.openingHours ?? "" });
      setBranches(loadedBranches);
      setReferences(loadedReferences);
    } catch (caught) {
      handleError(caught);
    } finally {
      setIsLoading(false);
    }
  }

  async function saveStore(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isOwner) return;
    const errors = { phone: branchPhoneError(storeForm.phone), whatsapp: branchPhoneError(storeForm.whatsapp) };
    setStoreErrors(errors);
    if (errors.phone || errors.whatsapp) return;
    const session = loadMerchantSession();
    if (!session?.accessToken) return setStoreFeedback({ success: "", error: ar("unauthorized"), sessionExpired: true });
    try {
      const updatedStore = await merchantApi.updateStore(session.accessToken, { ...storeForm, phone: storeForm.phone.trim() || null, whatsapp: storeForm.whatsapp.trim() || null });
      setStore(updatedStore);
      setStoreImageErrors({ logo: "", cover: "" });
      setStoreFeedback({ success: "تم حفظ بيانات المتجر.", error: "", sessionExpired: false });
      setIsEditingStore(false);
    } catch (caught) { handleStoreError(caught); }
  }

  async function uploadStoreImage(file: File | undefined, purpose: "store_logo" | "store_cover") {
    if (!isOwner) return;
    setStoreFeedback({ success: "", error: "", sessionExpired: false });
    const session = loadMerchantSession();
    if (!file || !session?.accessToken) return;
    const key = purpose === "store_logo" ? "logo" : "cover";
    setStoreImageErrors((current) => ({ ...current, [key]: "" }));
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return setStoreImageErrors((current) => ({ ...current, [key]: "صيغة الصورة غير مدعومة. استخدم JPG أو PNG أو WEBP." }));
    if (file.size > 3 * 1024 * 1024) return setStoreImageErrors((current) => ({ ...current, [key]: "حجم الصورة كبير. يرجى اختيار صورة لا تتجاوز 3MB." }));
    setPreviews((current) => {
      if (current[key].startsWith("blob:")) URL.revokeObjectURL(current[key]);
      return { ...current, [key]: URL.createObjectURL(file) };
    });
    try {
      const media = await merchantApi.uploadStoreImage(session.accessToken, file, purpose);
      const updated = await merchantApi.updateStoreMedia(session.accessToken, purpose === "store_logo" ? { logoImageId: media.id } : { coverImageId: media.id });
      setStore(updated);
      clearStorePreviews();
      setStoreImageErrors((current) => ({ ...current, [key]: "" }));
      setStoreFeedback({ success: "تم حفظ الصورة.", error: "", sessionExpired: false });
    } catch (caught) {
      clearStorePreviews();
      handleStoreError(caught);
    }
  }

  function handleStoreError(caught: unknown) {
    if (caught instanceof MerchantApiError && caught.status === 401) {
      clearMerchantSession();
      setStoreFeedback({ success: "", error: ar("unauthorized"), sessionExpired: true });
      return;
    }
    setStoreFeedback({ success: "", error: caught instanceof MerchantApiError ? caught.message : "تعذر تنفيذ الإجراء، حاول لاحقاً.", sessionExpired: false });
  }

  async function saveBranch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isOwner) return;
    const session = loadMerchantSession();
    if (!session?.accessToken) {
      setBranchSessionExpired(true);
      setBranchFormError(ar("unauthorized"));
      return;
    }
    const reasons = validateBranch(form, cityHasAreaOptions);
    const fieldErrors = { phone: branchPhoneError(form.phone), whatsapp: branchPhoneError(form.whatsapp) };
    setBranchFieldErrors(fieldErrors);
    const nonFieldReasons = reasons.filter((reason) => reason !== fieldErrors.phone && reason !== fieldErrors.whatsapp);
    if (fieldErrors.phone || fieldErrors.whatsapp || nonFieldReasons.length > 0) {
      setBranchSessionExpired(false);
      setBranchFormError(nonFieldReasons.join(" "));
      return;
    }

    const payload: BranchPayload = {
      name: form.name.trim(),
      cityId: form.cityId || undefined,
      areaId: cityHasAreaOptions ? form.areaId || undefined : null,
      address: form.address.trim(),
      phone: form.phone.trim() || undefined,
      whatsapp: form.whatsapp.trim() || undefined,
    };

    setIsSaving(true);
    setError("");
    setBranchFormError("");
    setBranchSessionExpired(false);
    setSuccess("");
    try {
      if (form.id) {
        await merchantApi.updateBranch(session.accessToken, form.id, payload);
        setSuccess("تم تعديل الفرع.");
      } else {
        await merchantApi.createBranch(session.accessToken, payload);
        setSuccess("تمت إضافة الفرع.");
        setIsAddingBranch(false);
      }
      setForm(emptyBranchForm);
      await loadData();
    } catch (caught) {
      handleBranchFormError(caught);
    } finally {
      setIsSaving(false);
    }
  }

  function updateBranchContactField(field: "phone" | "whatsapp", value: string) {
    const fieldError = branchPhoneError(value);
    setForm((current) => ({ ...current, [field]: value }));
    setBranchFieldErrors((current) => ({ ...current, [field]: fieldError }));
  }

  async function deactivateBranch(branchId?: string) {
    if (!isOwner) return;
    if (!branchId) return;
    const confirmed = window.confirm("هل تريد إلغاء تفعيل هذا الفرع؟");
    if (!confirmed) return;
    const session = loadMerchantSession();
    if (!session?.accessToken) {
      setError(ar("unauthorized"));
      return;
    }
    setIsSaving(true);
    setError("");
    setSuccess("");
    try {
      await merchantApi.deactivateBranch(session.accessToken, branchId);
      setSuccess("تم إلغاء تفعيل الفرع بدون حذف البيانات.");
      await loadData();
    } catch (caught) {
      handleError(caught);
    } finally {
      setIsSaving(false);
    }
  }

  async function reactivateBranch(branchId?: string) {
    if (!isOwner) return;
    if (!branchId) return;
    const confirmed = window.confirm("هل تريد إعادة تفعيل هذا الفرع؟");
    if (!confirmed) return;
    const session = loadMerchantSession();
    if (!session?.accessToken) {
      setError(ar("unauthorized"));
      return;
    }
    setIsSaving(true);
    setError("");
    setSuccess("");
    try {
      await merchantApi.activateBranch(session.accessToken, branchId);
      setSuccess("تمت إعادة تفعيل الفرع.");
      await loadData();
    } catch (caught) {
      handleError(caught);
    } finally {
      setIsSaving(false);
    }
  }

  function editBranch(branch: MerchantBranch) {
    if (!isOwner) return;
    setForm({
      id: branch.id ?? "",
      name: branch.name ?? "",
      cityId: branch.cityId ?? "",
      areaId: branch.areaId ?? "",
      address: branch.address ?? "",
      phone: branch.phone ?? "",
      whatsapp: branch.whatsapp ?? "",
    });
    setBranchFormError("");
    setBranchSessionExpired(false);
  }

  function handleError(caught: unknown) {
    if (caught instanceof Error && caught.message === ar("unauthorized")) {
      clearMerchantSession();
      setError(ar("unauthorized"));
      return;
    }
    setError(caught instanceof MerchantApiError ? caught.message : "تعذر تنفيذ الإجراء، حاول لاحقاً.");
  }

  function handleBranchFormError(caught: unknown) {
    if (caught instanceof Error && caught.message === ar("unauthorized")) {
      clearMerchantSession();
      setBranchSessionExpired(true);
      setBranchFormError(ar("unauthorized"));
      return;
    }
    setBranchSessionExpired(false);
    if (caught instanceof MerchantApiError && (caught.status === 400 || caught.status === 409)) {
      const reasons = validateBranch(form, cityHasAreaOptions);
      setBranchFormError(reasons.length > 0 ? reasons.join(" ") : caught.message);
      return;
    }
    setBranchFormError(caught instanceof MerchantApiError ? caught.message : "تعذر تنفيذ الإجراء، حاول لاحقاً.");
  }

  return (
    <MerchantLayout title="بيانات المتجر والفروع" eyebrow="ملف المتجر">
      <div className="grid">
        <section className="card compact-summary">
          <div className="status-row">
            <div>
              <h2>{store?.nameAr || "المتجر"}</h2>
              <p className="helper">إدارة الفروع هنا مرتبطة بالمتجر المسجل للتاجر الحالي فقط.</p>
            </div>
            <Link className="secondary-button compact-action" href="/dashboard">
              العودة للرئيسية
            </Link>
          </div>
          {store ? (
            <div className="details-grid compact-details">
              <Detail label="العنوان" value={store.address} />
              <Detail label="الهاتف" value={store.phone || store.whatsapp} />
              <Detail label="عدد الفروع" value={String(branches.length)} />
            </div>
          ) : null}
        </section>

        {error ? (
          <p className="error-message">
            {error}{" "}
            <Link href="/" className="secondary-button compact-action">
              تسجيل الدخول من جديد
            </Link>
          </p>
        ) : null}
        {success ? <p className="success-note">{success}</p> : null}

        <section className="card">
          <h2>بيانات المتجر</h2>
          {!canEditStore ? <><div className="details-grid compact-details"><Detail label="الفئة" value={categoryName} /><Detail label="العنوان" value={store?.address} /><Detail label="الهاتف" value={store?.phone} /></div><div className="store-media-previews"><div><strong className="store-media-title">شعار المتجر</strong>{(previews.logo || resolveImageUrl(store?.logoImageUrl)) ? <img src={previews.logo || resolveImageUrl(store?.logoImageUrl) || ""} alt="شعار المتجر" className="upload-preview store-logo-preview" /> : <div className="image-empty-state">لا يوجد شعار محفوظ</div>}</div><div><strong className="store-media-title">صورة الغلاف</strong>{(previews.cover || resolveImageUrl(store?.coverImageUrl)) ? <img src={previews.cover || resolveImageUrl(store?.coverImageUrl) || ""} alt="غلاف المتجر" className="upload-preview store-cover-preview" /> : <div className="image-empty-state">لا توجد صورة غلاف محفوظة</div>}</div></div>{isOwner ? <button className="primary-button" type="button" onClick={() => { clearStorePreviews(); setStoreFeedback({ success: "", error: "", sessionExpired: false }); setStoreImageErrors({ logo: "", cover: "" }); setIsEditingStore(true); }}>تعديل بيانات المتجر</button> : null}</> :
          <form className="form-grid" onSubmit={saveStore} noValidate>
            <label className="field" htmlFor="store-name"><span>اسم المتجر</span><input id="store-name" name="nameAr" value={storeForm.nameAr} onChange={(event) => setStoreForm({ ...storeForm, nameAr: event.target.value })} /></label>
            <label className="field" htmlFor="store-description"><span>الوصف</span><textarea id="store-description" name="description" value={storeForm.description} onChange={(event) => setStoreForm({ ...storeForm, description: event.target.value })} /></label>
            <label className="field" htmlFor="store-address"><span>العنوان</span><input id="store-address" name="address" value={storeForm.address} onChange={(event) => setStoreForm({ ...storeForm, address: event.target.value })} /></label>
            <label className="field" htmlFor="store-phone"><span>الهاتف</span><input id="store-phone" name="phone" className="ltr-input" aria-invalid={Boolean(storeErrors.phone)} value={storeForm.phone} onChange={(event) => { const phone = event.target.value; setStoreForm({ ...storeForm, phone }); setStoreErrors({ ...storeErrors, phone: branchPhoneError(phone) }); }} />{storeErrors.phone ? <small className="error-message">{storeErrors.phone}</small> : null}</label>
            <label className="field" htmlFor="store-whatsapp"><span>واتساب</span><input id="store-whatsapp" name="whatsapp" className="ltr-input" aria-invalid={Boolean(storeErrors.whatsapp)} value={storeForm.whatsapp} onChange={(event) => { const whatsapp = event.target.value; setStoreForm({ ...storeForm, whatsapp }); setStoreErrors({ ...storeErrors, whatsapp: branchPhoneError(whatsapp) }); }} />{storeErrors.whatsapp ? <small className="error-message">{storeErrors.whatsapp}</small> : null}</label>
            <label className="field" htmlFor="store-hours"><span>ساعات العمل</span><input id="store-hours" name="openingHours" value={storeForm.openingHours} onChange={(event) => setStoreForm({ ...storeForm, openingHours: event.target.value })} /></label>
            <div className="store-upload-grid"><div className="field store-logo-upload"><span className="store-media-title">شعار المتجر</span>{(previews.logo || resolveImageUrl(store?.logoImageUrl)) ? <img src={previews.logo || resolveImageUrl(store?.logoImageUrl) || ""} alt="معاينة شعار المتجر" className="upload-preview store-logo-preview" /> : null}<input className="visually-hidden" id="store-logo" name="storeLogo" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => void uploadStoreImage(event.target.files?.[0], "store_logo")} /><label className="secondary-button compact-action upload-trigger" htmlFor="store-logo">اختيار شعار</label>{storeImageErrors.logo ? <small className="error-message">{storeImageErrors.logo}</small> : null}</div><div className="field store-cover-upload"><span className="store-media-title">صورة الغلاف</span>{(previews.cover || resolveImageUrl(store?.coverImageUrl)) ? <img src={previews.cover || resolveImageUrl(store?.coverImageUrl) || ""} alt="معاينة غلاف المتجر" className="upload-preview store-cover-preview" /> : null}<input className="visually-hidden" id="store-cover" name="storeCover" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => void uploadStoreImage(event.target.files?.[0], "store_cover")} /><label className="secondary-button compact-action upload-trigger" htmlFor="store-cover">اختيار صورة غلاف</label>{storeImageErrors.cover ? <small className="error-message">{storeImageErrors.cover}</small> : null}</div></div>
            <div className="actions-row"><button className="primary-button" type="submit">حفظ التعديلات</button><button className="secondary-button" type="button" onClick={() => { clearStorePreviews(); setStoreImageErrors({ logo: "", cover: "" }); setStoreFeedback({ success: "", error: "", sessionExpired: false }); setIsEditingStore(false); }}>إلغاء</button></div>
          </form>
          }
          {storeFeedback.success ? <p className="success-note">{storeFeedback.success}</p> : null}
          {storeFeedback.error ? <p className="error-message">{storeFeedback.error} {storeFeedback.sessionExpired ? <Link href="/login" className="secondary-button compact-action">تسجيل الدخول من جديد</Link> : null}</p> : null}
        </section>

        {isOwner && !form.id && isAddingBranch ? (
        <section className="card">
          <h2>إضافة فرع</h2>
          <form className="form-grid" onSubmit={saveBranch} noValidate>
            <div className="two-col">
              <label className="field">
                <span>اسم الفرع <small className="field-mark">مطلوب</small></span>
                <input
                  id="create-branch-name"
                  name="branchName"
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                />
              </label>
              <label className="field">
                <span>الهاتف <small className="field-mark optional">اختياري</small></span>
                <input id="branch-phone" name="phone"
                  className={`ltr-input ${branchFieldErrors.phone ? "input-error" : ""}`}
                  aria-invalid={Boolean(branchFieldErrors.phone)}
                  value={form.phone}
                  onChange={(event) => updateBranchContactField("phone", event.target.value)}
                />
                {branchFieldErrors.phone ? <small className="error-message">{branchFieldErrors.phone}</small> : null}
              </label>
            </div>
            <div className="two-col">
              <label className="field">
                <span>المدينة <small className="field-mark">مطلوب</small></span>
                <select
                  id="create-branch-city"
                  name="branchCity"
                  value={form.cityId}
                  onChange={(event) => setForm({ ...form, cityId: event.target.value, areaId: "" })}
                >
                  <option value="">اختر المدينة</option>
                  {references.cities.map((city) => (
                    <option key={city.id} value={city.id}>
                      {city.nameAr || city.id}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>المنطقة {cityHasAreaOptions ? <small className="field-mark">مطلوب</small> : null}</span>
                <select
                  id="create-branch-area"
                  name="branchArea"
                  value={form.areaId}
                  onChange={(event) => setForm({ ...form, areaId: event.target.value })}
                  disabled={!form.cityId || !cityHasAreaOptions}
                >
                  {!form.cityId ? <option value="">اختر المدينة أولاً</option> : null}
                  {form.cityId && !cityHasAreaOptions ? <option value="">غير محدد</option> : null}
                  {cityHasAreaOptions ? <option value="">اختر المنطقة</option> : null}
                  {cityAreas.map((area) => (
                    <option key={area.id} value={area.id}>
                      {area.nameAr || area.id}
                    </option>
                  ))}
                </select>
                {form.cityId && !cityHasAreaOptions ? (
                  <small className="helper">لا توجد مناطق مضافة لهذه المدينة حالياً. سيتم حفظ الفرع بدون منطقة محددة.</small>
                ) : null}
              </label>
            </div>
            <label className="field">
              <span>العنوان <small className="field-mark">مطلوب</small></span>
              <input
                id="create-branch-address"
                name="branchAddress"
                value={form.address}
                onChange={(event) => setForm({ ...form, address: event.target.value })}
              />
            </label>
            <label className="field">
              <span>واتساب <small className="field-mark optional">اختياري</small></span>
              <input id="branch-whatsapp" name="whatsapp"
                className={`ltr-input ${branchFieldErrors.whatsapp ? "input-error" : ""}`}
                aria-invalid={Boolean(branchFieldErrors.whatsapp)}
                value={form.whatsapp}
                onChange={(event) => updateBranchContactField("whatsapp", event.target.value)}
              />
              {branchFieldErrors.whatsapp ? <small className="error-message">{branchFieldErrors.whatsapp}</small> : null}
            </label>
            <div className="actions-row">
              <button className="primary-button" type="submit" disabled={isSaving || isLoading}>
                إضافة فرع
              </button>
              <button className="secondary-button" type="button" onClick={() => { setForm(emptyBranchForm); setIsAddingBranch(false); }}>إلغاء</button>
            </div>
            {branchFormError ? (
              <p className="error-message">
                {branchFormError}{" "}
                {branchSessionExpired ? (
                  <Link href="/" className="secondary-button compact-action">
                    تسجيل الدخول من جديد
                  </Link>
                ) : null}
              </p>
            ) : null}
          </form>
        </section>
        ) : null}

        <section className="card">
          <h2>الفروع</h2>
          {isOwner && !form.id ? <button className="primary-button compact-action" type="button" onClick={() => setIsAddingBranch(true)}>إضافة فرع جديد</button> : null}
          <p className="helper">مرتبة حسب الحالة، النشطة أولاً.</p>
          {isLoading ? <p className="helper">جاري تحميل البيانات...</p> : null}
          {!isLoading && orderedBranches.length === 0 ? <p className="helper">لا توجد فروع حالياً.</p> : null}
          <div className="branch-filter-row" role="group" aria-label="تصفية الفروع">
            {[
              { key: "all", label: "الكل", count: branchCounts.all },
              { key: "active", label: "نشطة", count: branchCounts.active },
              { key: "inactive", label: "غير نشطة", count: branchCounts.inactive },
            ].map((filter) => (
              <button
                className={`secondary-button filter-button branch-filter-${filter.key} ${branchFilter === filter.key ? "active-filter" : ""}`}
                type="button"
                key={filter.key}
                onClick={() => setBranchFilter(filter.key as BranchFilter)}
              >
                <span>{filter.label}</span>
                <span className="filter-count" aria-label={`عدد الفروع: ${filter.count}`}>
                  {filter.count}
                </span>
              </button>
            ))}
          </div>
          {!isLoading && orderedBranches.length > 0 && visibleBranches.length === 0 ? (
            <p className="helper">لا توجد فروع ضمن هذا الفلتر.</p>
          ) : null}
          <div className="attention-list branch-management-list">
            {visibleBranches.map((branch) => (
              <article
                className={`branch-card ${form.id === branch.id ? "editing-branch-card" : ""}`}
                key={branch.id || branch.name || branch.address}
              >
                <div className="branch-card-content">
                  <strong>{branch.name || "فرع بدون اسم"}</strong>
                  <p className="muted">{branch.address || "عنوان غير متوفر"}</p>
                  <p className="muted branch-contact">
                    {branch.phone || branch.whatsapp ? (
                      <span className="ltr-value" dir="ltr">{branch.phone || branch.whatsapp}</span>
                    ) : (
                      <span>لا يوجد رقم تواصل</span>
                    )}
                  </p>
                </div>
                <div className="actions-row branch-card-actions">
                  <span className={`badge ${branch.status === "active" ? "success" : "neutral"}`}>
                    {branch.status === "active" ? "نشط" : "غير نشط"}
                  </span>
                  {isOwner ? (
                    <>
                      <button
                        className="secondary-button compact-action"
                        type="button"
                        onClick={() => editBranch(branch)}
                      >
                        تعديل
                      </button>
                      {branch.status === "active" ? (
                        <button
                          className="danger-button compact-action"
                          type="button"
                          disabled={isSaving}
                          onClick={() => deactivateBranch(branch.id)}
                        >
                          إلغاء تفعيل
                        </button>
                      ) : (
                        <button
                          className="secondary-button compact-action"
                          type="button"
                          disabled={isSaving}
                          onClick={() => reactivateBranch(branch.id)}
                        >
                          إعادة تفعيل
                        </button>
                      )}
                    </>
                  ) : null}
                </div>
                {isOwner && form.id && form.id === branch.id ? (
                  <form
                    ref={editingFormRef}
                    className="form-grid inline-branch-form"
                    onSubmit={saveBranch}
                    noValidate
                  >
                    <div className="inline-edit-heading">
                      <h3>تعديل الفرع: {form.name || branch.name || "فرع"}</h3>
                      <span className="editing-state-badge">قيد التعديل</span>
                    </div>
                    <div className="two-col">
                      <label className="field">
                        <span>اسم الفرع <small className="field-mark">مطلوب</small></span>
                        <input
                          id="edit-branch-name"
                          name="branchName"
                          value={form.name}
                          onChange={(event) => setForm({ ...form, name: event.target.value })}
                        />
                      </label>
                      <label className="field">
                        <span>الهاتف <small className="field-mark optional">اختياري</small></span>
                        <input id="edit-branch-phone" name="phone"
                          className={`ltr-input ${branchFieldErrors.phone ? "input-error" : ""}`}
                          aria-invalid={Boolean(branchFieldErrors.phone)}
                          value={form.phone}
                          onChange={(event) => updateBranchContactField("phone", event.target.value)}
                        />
                        {branchFieldErrors.phone ? <small className="error-message">{branchFieldErrors.phone}</small> : null}
                      </label>
                    </div>
                    <div className="two-col">
                      <label className="field">
                        <span>المدينة <small className="field-mark">مطلوب</small></span>
                        <select
                          id="edit-branch-city"
                          name="branchCity"
                          value={form.cityId}
                          onChange={(event) => setForm({ ...form, cityId: event.target.value, areaId: "" })}
                        >
                          <option value="">اختر المدينة</option>
                          {references.cities.map((city) => (
                            <option key={city.id} value={city.id}>
                              {city.nameAr || city.id}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="field">
                        <span>المنطقة {cityHasAreaOptions ? <small className="field-mark">مطلوب</small> : null}</span>
                        <select
                          id="edit-branch-area"
                          name="branchArea"
                          value={form.areaId}
                          onChange={(event) => setForm({ ...form, areaId: event.target.value })}
                          disabled={!form.cityId || !cityHasAreaOptions}
                        >
                          {!form.cityId ? <option value="">اختر المدينة أولاً</option> : null}
                          {form.cityId && !cityHasAreaOptions ? <option value="">غير محدد</option> : null}
                          {cityHasAreaOptions ? <option value="">اختر المنطقة</option> : null}
                          {cityAreas.map((area) => (
                            <option key={area.id} value={area.id}>
                              {area.nameAr || area.id}
                            </option>
                          ))}
                        </select>
                        {form.cityId && !cityHasAreaOptions ? (
                          <small className="helper">لا توجد مناطق مضافة لهذه المدينة حالياً. سيتم حفظ الفرع بدون منطقة محددة.</small>
                        ) : null}
                      </label>
                    </div>
                    <label className="field">
                      <span>عنوان الفرع <small className="field-mark">مطلوب</small></span>
                      <input
                        id="edit-branch-address"
                        name="branchAddress"
                        value={form.address}
                        onChange={(event) => setForm({ ...form, address: event.target.value })}
                      />
                    </label>
                    <label className="field">
                      <span>واتساب <small className="field-mark optional">اختياري</small></span>
                      <input id="edit-branch-whatsapp" name="whatsapp"
                        className={`ltr-input ${branchFieldErrors.whatsapp ? "input-error" : ""}`}
                        aria-invalid={Boolean(branchFieldErrors.whatsapp)}
                        value={form.whatsapp}
                        onChange={(event) => updateBranchContactField("whatsapp", event.target.value)}
                      />
                      {branchFieldErrors.whatsapp ? <small className="error-message">{branchFieldErrors.whatsapp}</small> : null}
                    </label>
                    {branchFormError ? (
                      <p className="error-message">
                        {branchFormError}{" "}
                        {branchSessionExpired ? (
                          <Link href="/" className="secondary-button compact-action">
                            تسجيل الدخول من جديد
                          </Link>
                        ) : null}
                      </p>
                    ) : null}
                    <div className="actions-row">
                      <button className="primary-button compact-action" type="submit" disabled={isSaving || isLoading}>
                        حفظ التعديل
                      </button>
                      <button
                        className="secondary-button compact-action"
                        type="button"
                        onClick={() => {
                          setForm(emptyBranchForm);
                          setBranchFormError("");
                          setBranchSessionExpired(false);
                        }}
                      >
                        إلغاء التعديل
                      </button>
                    </div>
                  </form>
                ) : null}
              </article>
            ))}
          </div>
        </section>
      </div>
    </MerchantLayout>
  );
}

function Detail({ label, value }: { label: string; value?: string | null }) {
  const isContactValue = label.includes("الهاتف") || label.includes("واتساب") || label.includes("البريد");
  return (
    <div className="detail-item">
      <span className="muted">{label}</span>
      <strong className={isContactValue ? "ltr-value" : undefined}>{value?.trim() || "غير متوفر"}</strong>
    </div>
  );
}

function validateBranch(form: BranchForm, cityHasAreaOptions: boolean): string[] {
  const reasons: string[] = [];
  if (!form.name.trim()) reasons.push("اسم الفرع مطلوب.");
  if (!form.cityId) reasons.push("المدينة مطلوبة.");
  if (cityHasAreaOptions && !form.areaId) reasons.push("المنطقة مطلوبة.");
  if (!form.address.trim()) reasons.push("عنوان الفرع مطلوب.");
  const phoneError = branchPhoneError(form.phone);
  if (phoneError) reasons.push(phoneError);
  const whatsappError = branchPhoneError(form.whatsapp);
  if (whatsappError) reasons.push(whatsappError);
  return reasons;
}

function branchPhoneError(value: string): string {
  const phone = value.trim();
  if (!phone) return "";
  if (/[^0-9+]/.test(phone) || phone.includes("+") && !phone.startsWith("+")) return "رقم الهاتف يجب أن يحتوي على أرقام فقط.";
  if (phone.length > 13) return "رقم الهاتف أطول من الحد المسموح.";
  return /^(\+218|0)?9[1-6]\d{7}$/.test(phone) ? "" : "رقم الهاتف غير صالح.";
}

function sortBranchesForDisplay(branches: MerchantBranch[]): MerchantBranch[] {
  return [...branches].sort((first, second) => {
    if (first.status === "active" && second.status !== "active") return -1;
    if (first.status !== "active" && second.status === "active") return 1;
    return branchTime(second) - branchTime(first);
  });
}

function branchTime(branch: MerchantBranch): number {
  const value = branch.updatedAt || branch.createdAt;
  const timestamp = value ? new Date(value).getTime() : 0;
  return Number.isNaN(timestamp) ? 0 : timestamp;
}
