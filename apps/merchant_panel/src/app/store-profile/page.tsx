"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { MerchantLayout } from "@/components/MerchantLayout";
import {
  BranchPayload,
  IntakeReference,
  MerchantApiError,
  MerchantBranch,
  MerchantStore,
  ar,
  merchantApi,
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
  const [store, setStore] = useState<MerchantStore | null>(null);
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

  async function loadData() {
    const session = loadMerchantSession();
    if (!session?.accessToken) {
      setError(ar("unauthorized"));
      return;
    }
    setIsLoading(true);
    setError("");
    try {
      const [loadedStore, loadedBranches, loadedReferences] = await Promise.all([
        merchantApi.store(session.accessToken),
        merchantApi.branches(session.accessToken),
        merchantApi.intakeReferences(),
      ]);
      setStore(loadedStore);
      setBranches(loadedBranches);
      setReferences(loadedReferences);
    } catch (caught) {
      handleError(caught);
    } finally {
      setIsLoading(false);
    }
  }

  async function saveBranch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const session = loadMerchantSession();
    if (!session?.accessToken) {
      setBranchSessionExpired(true);
      setBranchFormError(ar("unauthorized"));
      return;
    }
    const reasons = validateBranch(form, cityHasAreaOptions);
    if (reasons.length > 0) {
      setBranchSessionExpired(false);
      setBranchFormError(reasons.join(" "));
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
      }
      setForm(emptyBranchForm);
      await loadData();
    } catch (caught) {
      handleBranchFormError(caught);
    } finally {
      setIsSaving(false);
    }
  }

  async function deactivateBranch(branchId?: string) {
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

        {!form.id ? (
        <section className="card">
          <h2>إضافة فرع</h2>
          <form className="form-grid" onSubmit={saveBranch} noValidate>
            <div className="two-col">
              <label className="field">
                <span>اسم الفرع <small className="field-mark">مطلوب</small></span>
                <input
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                />
              </label>
              <label className="field">
                <span>الهاتف <small className="field-mark optional">اختياري</small></span>
                <input
                  className="ltr-input"
                  value={form.phone}
                  onChange={(event) => setForm({ ...form, phone: event.target.value })}
                />
              </label>
            </div>
            <div className="two-col">
              <label className="field">
                <span>المدينة <small className="field-mark">مطلوب</small></span>
                <select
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
                value={form.address}
                onChange={(event) => setForm({ ...form, address: event.target.value })}
              />
            </label>
            <label className="field">
              <span>واتساب <small className="field-mark optional">اختياري</small></span>
              <input
                className="ltr-input"
                value={form.whatsapp}
                onChange={(event) => setForm({ ...form, whatsapp: event.target.value })}
              />
            </label>
            <div className="actions-row">
              <button className="primary-button" type="submit" disabled={isSaving || isLoading}>
                إضافة فرع
              </button>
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
                </div>
                {form.id && form.id === branch.id ? (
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
                          value={form.name}
                          onChange={(event) => setForm({ ...form, name: event.target.value })}
                        />
                      </label>
                      <label className="field">
                        <span>الهاتف <small className="field-mark optional">اختياري</small></span>
                        <input
                          className="ltr-input"
                          value={form.phone}
                          onChange={(event) => setForm({ ...form, phone: event.target.value })}
                        />
                      </label>
                    </div>
                    <div className="two-col">
                      <label className="field">
                        <span>المدينة <small className="field-mark">مطلوب</small></span>
                        <select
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
                        value={form.address}
                        onChange={(event) => setForm({ ...form, address: event.target.value })}
                      />
                    </label>
                    <label className="field">
                      <span>واتساب <small className="field-mark optional">اختياري</small></span>
                      <input
                        className="ltr-input"
                        value={form.whatsapp}
                        onChange={(event) => setForm({ ...form, whatsapp: event.target.value })}
                      />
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
  return reasons;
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
