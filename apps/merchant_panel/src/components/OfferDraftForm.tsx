"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Category,
  MerchantApiError,
  MerchantBranch,
  MerchantOffer,
  MerchantProfile,
  MerchantStore,
  OfferPayload,
  Subcategory,
  ar,
  merchantOfferStatusDisplay,
  merchantApi,
  resolveImageUrl,
} from "@/lib/api";
import { clearMerchantSession, loadMerchantSession } from "@/lib/session";
import { MerchantLayout } from "@/components/MerchantLayout";

type FormState = {
  title: string;
  description: string;
  categoryId: string;
  subcategoryId: string;
  branchId: string;
  discountType: "" | "percentage" | "fixed_amount" | "price_drop";
  discountValue: string;
  displayDiscountLabel: string;
  priceBefore: string;
  priceAfter: string;
  startDate: string;
  endDate: string;
  terms: string;
  availabilityNote: string;
};

const emptyForm: FormState = {
  title: "",
  description: "",
  categoryId: "",
  subcategoryId: "",
  branchId: "",
  discountType: "",
  discountValue: "",
  displayDiscountLabel: "",
  priceBefore: "",
  priceAfter: "",
  startDate: "",
  endDate: "",
  terms: "",
  availabilityNote: "",
};

const maxImageSizeBytes = 3 * 1024 * 1024;
const allowedImageTypes = ["image/jpeg", "image/png", "image/webp"];
const imageTooLargeMessage =
  "حجم الصورة كبير. يرجى اختيار صورة لا تتجاوز 3MB.";
const unsupportedImageTypeMessage =
  "صيغة الصورة غير مدعومة. الصيغ المسموحة: JPG, PNG, WEBP.";
const expiredEndDateMessage =
  "هذا العرض منتهي. حدّث تاريخ النهاية إلى تاريخ اليوم أو تاريخ لاحق قبل إرساله للمراجعة.";
const startDateBeforeTodayMessage =
  "لا يمكن أن يكون تاريخ بداية العرض قبل تاريخ اليوم.";
const endDateBeforeTodayMessage =
  "لا يمكن أن يكون تاريخ نهاية العرض قبل تاريخ اليوم.";
const endDateBeforeStartMessage =
  "يجب أن يكون تاريخ نهاية العرض مساويًا لتاريخ البداية أو بعده.";

export function OfferDraftForm({ offerId }: { offerId?: string }) {
  const router = useRouter();
  const isEdit = Boolean(offerId);
  const [profile, setProfile] = useState<MerchantProfile | null>(null);
  const [store, setStore] = useState<MerchantStore | null>(null);
  const [loadedOffer, setLoadedOffer] = useState<MerchantOffer | null>(null);
  const [initialForm, setInitialForm] = useState<FormState | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [branches, setBranches] = useState<MerchantBranch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [selectedImagePreview, setSelectedImagePreview] = useState<string | null>(null);
  const [copiedImage, setCopiedImage] = useState<{ imageId?: string; imageUrl?: string } | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [imageChangedSinceLoad, setImageChangedSinceLoad] = useState(false);
  const [imageMessage, setImageMessage] = useState("");
  const [imageError, setImageError] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showSubmitNextAction, setShowSubmitNextAction] = useState(false);
  const [isSubmittingForReview, setIsSubmittingForReview] = useState(false);
  const [postSubmitSuccess, setPostSubmitSuccess] = useState(false);
  const [actionReasons, setActionReasons] = useState<string[]>([]);
  const persistedOfferIdRef = useRef<string | undefined>(offerId);
  const mutationInFlightRef = useRef(false);

  const storeCategoryId = store?.categoryId || profile?.store?.categoryId || "";
  const hasStoreCategory = Boolean(storeCategoryId);
  const categoryMismatch =
    Boolean(loadedOffer?.categoryId && storeCategoryId) &&
    loadedOffer?.categoryId !== storeCategoryId;
  const effectiveCategoryId = hasStoreCategory && !categoryMismatch
    ? storeCategoryId
    : form.categoryId;
  const mainCategory = categories.find((category) => category.id === effectiveCategoryId);

  useEffect(() => {
    persistedOfferIdRef.current = offerId;
    void loadInitialData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offerId]);

  useEffect(() => {
    return () => {
      if (selectedImagePreview) {
        URL.revokeObjectURL(selectedImagePreview);
      }
    };
  }, [selectedImagePreview]);

  useEffect(() => {
    if (!effectiveCategoryId) {
      setSubcategories([]);
      return;
    }
    void loadSubcategories(effectiveCategoryId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveCategoryId]);

  const isOwner = profile?.role === "merchant_owner" || profile?.storeRole === "owner";
  const isLockedOffer = isEdit && !isEditableOffer(loadedOffer?.status);
  const isReadOnly = !isOwner || isLockedOffer || categoryMismatch;
  const isPausedOffer = loadedOffer?.status === "paused";
  const isPendingReviewOffer = loadedOffer?.status === "pending_review";
  const isPausedOfferEdited =
    isPausedOffer && loadedOffer?.pausedHasChanges === true;
  const hasMeaningfulChange = hasMeaningfulOfferChange(
    initialForm,
    form,
    imageChangedSinceLoad,
  );
  const offerStatusDisplay = loadedOffer ? merchantOfferStatusDisplay(loadedOffer) : null;
  const rejectionReason = loadedOffer?.status === "rejected" ? rejectionReasonText(loadedOffer) : "";
  const canPickImage = !isReadOnly && !isSaving && !isUploadingImage;
  const savedImageUrl = resolveImageUrl(loadedOffer?.imageUrl) || resolveImageUrl(copiedImage?.imageUrl);
  const imagePreviewUrl = selectedImagePreview || savedImageUrl;
  const hasUnsavedSelectedImage = Boolean(selectedImageFile && selectedImagePreview);
  const imageStateText = isUploadingImage
    ? "جاري حفظ الصورة..."
    : hasUnsavedSelectedImage
      ? "صورة مختارة وسيتم حفظها مع العرض"
      : savedImageUrl
        ? "صورة محفوظة للعرض"
        : "لا توجد صورة محفوظة حالياً";
  const todayInput = todayDateInput();
  const hasPersistedOffer = Boolean(persistedOfferIdRef.current);
  const historicalStartDateIsUnchanged =
    hasPersistedOffer &&
    Boolean(initialForm?.startDate) &&
    initialForm!.startDate < todayInput &&
    form.startDate === initialForm!.startDate;
  const historicalEndDateIsUnchanged =
    hasPersistedOffer &&
    Boolean(initialForm?.endDate) &&
    initialForm!.endDate < todayInput &&
    form.endDate === initialForm!.endDate;
  const startDateMin = historicalStartDateIsUnchanged ? undefined : todayInput;
  const endDateMin = historicalEndDateIsUnchanged
    ? undefined
    : form.startDate && form.startDate > todayInput
      ? form.startDate
      : todayInput;
  // A locked offer gets its own status panel below, so no second red notice.
  const readOnlyMessage = !isOwner
    ? "ليس لديك صلاحية تعديل العروض"
    : isLockedOffer
      ? ""
      : categoryMismatch
        ? "تصنيف هذا العرض لا يطابق فئة المتجر."
        : "";
  const canSave = useMemo(
    () =>
      !isReadOnly &&
      !isSaving &&
      (!isPausedOffer || hasMeaningfulChange),
    [hasMeaningfulChange, isPausedOffer, isReadOnly, isSaving],
  );
  const reviewReadiness = useMemo(
    () => offerReviewReadiness(form, effectiveCategoryId, Boolean(store?.id || profile?.store?.id)),
    [effectiveCategoryId, form, profile?.store?.id, store?.id],
  );

  async function loadInitialData() {
    const session = loadMerchantSession();
    if (!session?.accessToken) {
      router.replace("/");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const [loadedProfile, loadedStore, loadedCategories, loadedBranches, offer] =
        await Promise.all([
          merchantApi.me(session.accessToken),
          merchantApi.store(session.accessToken),
          merchantApi.categories(),
          merchantApi.branches(session.accessToken),
          offerId ? merchantApi.offer(session.accessToken, offerId) : Promise.resolve(null),
        ]);

      const resolvedStoreCategoryId =
        loadedStore.categoryId || loadedProfile.store?.categoryId || "";

      setProfile(loadedProfile);
      setStore(loadedStore);
      setCategories(loadedCategories);
      setBranches(loadedBranches);
      setLoadedOffer(offer);
      persistedOfferIdRef.current = offer?.id ?? offerId;
      setImageError("");
      setImageMessage("");

      if (offer) {
        const loadedForm = offerToForm(offer, resolvedStoreCategoryId);
        setForm(loadedForm);
        setInitialForm(loadedForm);
      } else {
        const copiedForm = loadCopiedOfferDraft();
        setCopiedImage(copiedForm?.imageId || copiedForm?.imageUrl
          ? { imageId: copiedForm.imageId, imageUrl: copiedForm.imageUrl }
          : null);
        if (copiedForm?.imageUrl && !copiedForm.imageId) {
          setImageError("لم يتم نسخ الصورة، يرجى اختيار صورة جديدة.");
        } else if (copiedForm?.imageId) {
          setImageMessage("تم تجهيز صورة العرض القديمة للنسخ عند حفظ المسودة.");
        }
        const newForm = copiedForm
          ? { ...emptyForm, ...copiedForm, categoryId: copiedForm.categoryId || resolvedStoreCategoryId, startDate: "", endDate: "" }
          : { ...emptyForm, categoryId: resolvedStoreCategoryId };
        setForm(newForm);
        setInitialForm(newForm);
      }
      setImageChangedSinceLoad(false);
    } catch (caught) {
      handleLoadError(caught);
    } finally {
      setIsLoading(false);
    }
  }

  async function loadSubcategories(categoryId: string) {
    try {
      const loaded = await merchantApi.subcategories(categoryId);
      setSubcategories(loaded);
    } catch {
      setSubcategories([]);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mutationInFlightRef.current) return;
    setError("");
    setSuccess("");
    setActionReasons([]);
    setShowSubmitNextAction(false);
    setPostSubmitSuccess(false);

    if (isReadOnly) {
      setActionReasons([readOnlyMessage || "هذا العرض غير قابل للتعديل حالياً."]);
      return;
    }
    if (isPausedOffer && !hasMeaningfulChange) {
      setActionReasons(["عدّل بيانات العرض أولاً قبل حفظه."]);
      return;
    }
    const validationMessage = validateForm(
      form,
      effectiveCategoryId,
      initialForm,
      hasPersistedOffer,
    );
    if (validationMessage) {
      setActionReasons([validationMessage]);
      setError(validationMessage);
      return;
    }

    const session = loadMerchantSession();
    if (!session?.accessToken) {
      preserveDraftLocally(form);
      setActionReasons([ar("unauthorized")]);
      return;
    }

    mutationInFlightRef.current = true;
    setIsSaving(true);
    try {
      const savedOffer = await saveDraft(session.accessToken);
      clearCopiedOfferDraft();
      setLoadedOffer(savedOffer);
      const savedForm = offerToForm(savedOffer, storeCategoryId);
      setInitialForm(savedForm);
      setForm(savedForm);
      setImageChangedSinceLoad(false);
      setSuccess(
        isPausedOffer
          ? "تم حفظ تعديلات العرض المتوقف مؤقتاً. أرسله للمراجعة لتطبيق التعديلات."
          : "تم حفظ العرض كمسودة. يمكنك إرساله للمراجعة عند اكتمال البيانات المطلوبة.",
      );
      setShowSubmitNextAction(
        savedOffer.status === "draft" ||
          savedOffer.status === "needs_edit" ||
          savedOffer.status === "paused",
      );
      router.refresh();
    } catch (caught) {
      handleActionError(caught);
    } finally {
      setIsSaving(false);
      mutationInFlightRef.current = false;
    }
  }

  async function handleSubmitForReviewFromForm() {
    if (mutationInFlightRef.current) return;
    setError("");
    setSuccess("");
    setActionReasons([]);
    setPostSubmitSuccess(false);

    if (isReadOnly) {
      setActionReasons([readOnlyMessage || "لا يمكن تعديل العرض بعد إرساله للمراجعة أو نشره."]);
      return;
    }
    if (
      isPausedOffer &&
      !isPausedOfferEdited &&
      !hasMeaningfulChange
    ) {
      setActionReasons(["عدّل العرض واحفظ التغييرات أولاً قبل إرساله للمراجعة."]);
      return;
    }

    const validationMessage = validateForm(
      form,
      effectiveCategoryId,
      initialForm,
      hasPersistedOffer,
    );
    if (validationMessage) {
      setActionReasons([validationMessage]);
      setError(validationMessage);
      return;
    }

    const readiness = offerReviewReadiness(form, effectiveCategoryId, Boolean(store?.id || profile?.store?.id));
    if (readiness.requiredMissing.length > 0) {
      setActionReasons(readiness.requiredMissing);
      return;
    }

    const session = loadMerchantSession();
    if (!session?.accessToken) {
      preserveDraftLocally(form);
      setActionReasons([ar("unauthorized")]);
      return;
    }

    mutationInFlightRef.current = true;
    setIsSubmittingForReview(true);
    try {
      const savedOffer = await saveDraft(session.accessToken);
      if (!savedOffer.id) {
        setActionReasons(["تعذر تحديد العرض بعد الحفظ. حاول مرة أخرى."]);
        return;
      }
      const updatedOffer = await merchantApi.submitOffer(session.accessToken, savedOffer.id);
      setLoadedOffer(updatedOffer);
      setShowSubmitNextAction(false);
      setPostSubmitSuccess(true);
      setSuccess("تم إرسال العرض للمراجعة بنجاح.");
      if (!offerId) {
        router.push(`/deals/${savedOffer.id}/edit`);
      }
      router.refresh();
    } catch (caught) {
      handleActionError(caught);
    } finally {
      setIsSubmittingForReview(false);
      mutationInFlightRef.current = false;
    }
  }

  async function saveDraft(token: string): Promise<MerchantOffer> {
    const payload = formToPayload(form, effectiveCategoryId);
    const persistedOfferId = persistedOfferIdRef.current;
    const savedOffer = persistedOfferId
      ? await merchantApi.updateOffer(token, persistedOfferId, payload)
      : await merchantApi.createOffer(token, payload);
    if (savedOffer.id) {
      persistedOfferIdRef.current = savedOffer.id;
    }
    clearCopiedOfferDraft();

    if (selectedImageFile && savedOffer.id) {
      try {
        setIsUploadingImage(true);
        const media = await merchantApi.uploadOfferImage(token, selectedImageFile);
        const updatedOffer = await merchantApi.attachOfferImage(token, savedOffer.id, media.id);
        clearSelectedImagePreview();
        setCopiedImage(null);
        return updatedOffer;
      } finally {
        setIsUploadingImage(false);
      }
    }
    if (!selectedImageFile && copiedImage?.imageId && savedOffer.id) {
      try {
        const updatedOffer = await merchantApi.attachOfferImage(token, savedOffer.id, copiedImage.imageId);
        setCopiedImage(null);
        return updatedOffer;
      } catch {
        setCopiedImage(null);
        setImageError("تعذر نسخ صورة العرض القديمة تلقائياً. تم حفظ بيانات العرض ويمكنك اختيار صورة جديدة.");
      }
    }
    return savedOffer;
  }

  async function submitCurrentDraftForReview() {
    const targetOfferId = offerId || loadedOffer?.id;
    if (!targetOfferId || !isEditableOffer(loadedOffer?.status)) {
      return;
    }
    const readiness = offerReviewReadiness(form, effectiveCategoryId, Boolean(store?.id || profile?.store?.id));
    if (readiness.requiredMissing.length > 0) {
      setActionReasons(readiness.requiredMissing);
      return;
    }
    const session = loadMerchantSession();
    if (!session?.accessToken) {
      preserveDraftLocally(form);
      setActionReasons([ar("unauthorized")]);
      return;
    }

    setError("");
    setSuccess("");
    setActionReasons([]);
    setIsSubmittingForReview(true);
    try {
      const updatedOffer = await merchantApi.submitOffer(session.accessToken, targetOfferId);
      setLoadedOffer(updatedOffer);
      setShowSubmitNextAction(false);
      setPostSubmitSuccess(true);
      setSuccess("تم إرسال العرض للمراجعة بنجاح.");
      router.refresh();
    } catch (caught) {
      handleActionError(caught);
    } finally {
      setIsSubmittingForReview(false);
    }
  }

  function clearSelectedImagePreview() {
    if (selectedImagePreview) {
      URL.revokeObjectURL(selectedImagePreview);
    }
    setSelectedImageFile(null);
    setSelectedImagePreview(null);
  }

  function handleImageSelection(file: File | null) {
    setImageError("");
    setImageMessage("");
    setSelectedImageFile(null);
    if (selectedImagePreview) {
      URL.revokeObjectURL(selectedImagePreview);
      setSelectedImagePreview(null);
    }
    if (!file) {
      return;
    }
    if (!allowedImageTypes.includes(file.type)) {
      setImageError(unsupportedImageTypeMessage);
      return;
    }
    if (file.size > maxImageSizeBytes) {
      setImageError(imageTooLargeMessage);
      return;
    }
    setSelectedImageFile(file);
    setSelectedImagePreview(URL.createObjectURL(file));
  }

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    if (isReadOnly) {
      return;
    }
    setForm((current) => ({
      ...current,
      [key]: value,
      ...(key === "categoryId" && value !== current.categoryId ? { subcategoryId: "" } : {}),
    }));
  }

  return (
    <MerchantLayout
      title={
        isPausedOffer
          ? "تعديل العرض المتوقف مؤقتًا"
          : isEdit
            ? "تعديل بيانات العرض"
            : "إضافة عرض جديد"
      }
      eyebrow={
        isPausedOffer
          ? "عرض متوقف مؤقتًا"
          : isPendingReviewOffer
            ? "عرض قيد المراجعة"
            : isLockedOffer
              ? "عرض للتاجر"
              : "مسودة عرض للتاجر"
      }
    >
      {isLoading ? (
        <section className="card">
          <p className="helper">جاري تحميل البيانات...</p>
        </section>
      ) : (
        <form className="card form-grid" onSubmit={handleSubmit} noValidate>
          {isLockedOffer ? null : (
            <div className="compact-form-intro">
              <p className="helper">
                {isPausedOffer
                  ? "احفظ التعديلات ثم أرسل العرض للمراجعة لتطبيقها قبل إعادة نشره."
                  : "يمكنك حفظ العرض كمسودة أو إرساله للمراجعة عند اكتمال البيانات."}
              </p>
            </div>
          )}

          {offerStatusDisplay ? (
            <OfferStatusNotice display={offerStatusDisplay} />
          ) : null}

          {loadedOffer?.status === "rejected" ? (
            <RejectionNotice reason={rejectionReason} />
          ) : null}

          {readOnlyMessage ? <p className="error-message">{readOnlyMessage}</p> : null}
          {isLockedOffer ? (
            <section className="post-submit-panel action-feedback-panel">
              <div>
                {isPendingReviewOffer ? (
                  <>
                    <strong>هذا العرض قيد المراجعة وغير قابل للتعديل حالياً.</strong>
                    <p className="helper">سيتم إشعارك بعد مراجعة فريق Affario.</p>
                  </>
                ) : (
                  <strong>هذا العرض غير قابل للتعديل في حالته الحالية.</strong>
                )}
              </div>
              <div className="actions-row">
                <button
                  className="primary-button compact-action"
                  type="button"
                  onClick={() => router.push("/dashboard")}
                >
                  العودة إلى قائمة العروض
                </button>
                <button
                  className="secondary-button compact-action"
                  type="button"
                  onClick={() => router.push("/dashboard")}
                >
                  العودة للرئيسية
                </button>
              </div>
            </section>
          ) : null}
          {!hasStoreCategory ? (
            <p className="error-message">
              لم يتم تحديد فئة المتجر، يرجى اختيار التصنيف بعناية.
            </p>
          ) : null}
          {error ? <p className="error-message">{error}</p> : null}
          {success ? <p className="success-note">{success}</p> : null}

          <section className="upload-box offer-image-box">
            <div className="upload-placeholder">
              <div className="offer-image-preview-pane">
                <h3>صورة العرض</h3>
                {imagePreviewUrl ? (
                  <img className="upload-preview" src={imagePreviewUrl} alt="صورة العرض" />
                ) : (
                  <div className="image-empty-state">لا توجد صورة محفوظة حالياً</div>
                )}
                {isOwner ? (
                  <label className={`secondary-button file-pick-button ${!canPickImage ? "disabled-button" : ""}`}>
                    اختيار الصورة
                    <input
                      id="offer-image"
                      name="offerImage"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={!canPickImage}
                      onChange={(event) => handleImageSelection(event.target.files?.[0] ?? null)}
                    />
                  </label>
                ) : null}
                <div className={`image-state-note ${hasUnsavedSelectedImage ? "warning" : savedImageUrl ? "saved" : ""}`}>
                  <strong>{imageStateText}</strong>
                </div>
              </div>
              <div className="offer-image-help-pane">
                <p className="helper">أضف صورة واضحة للعرض.</p>
                <p className="helper">الصيغ المدعومة: JPG, PNG, WEBP.</p>
                <p className="helper">الحد الأقصى للصورة 3MB.</p>
                <p className="helper">
                  الصورة موصى بها وليست شرطاً لحفظ {isPausedOffer ? "التعديلات" : "المسودة"}.
                </p>
                {isReadOnly && isEdit ? (
                  <p className="helper">لا يمكن تغيير صورة العرض في الحالة الحالية.</p>
                ) : null}
              </div>
              {imageMessage ? <p className="success-note">{imageMessage}</p> : null}
              {imageError ? <p className="error-message">{imageError}</p> : null}
            </div>
          </section>

          <section className="form-section">
            <div className="form-section-header">
              <h3>بيانات العرض الأساسية</h3>
            </div>
          <label className="field">
            <span>عنوان العرض <small className="field-mark">مطلوب</small></span>
            <input
              id="offer-title"
              name="offerTitleAr"
              value={form.title}
              onChange={(event) => update("title", event.target.value)}
              maxLength={120}
              disabled={isReadOnly}
            />
          </label>

          <label className="field">
            <span>وصف العرض <small className="field-mark optional">اختياري</small></span>
            <textarea
              id="offer-description"
              name="description"
              value={form.description}
              onChange={(event) => update("description", event.target.value)}
              maxLength={500}
              rows={3}
              disabled={isReadOnly}
            />
          </label>

          <div className="two-col">
            <label className="field">
              <span>التصنيف الرئيسي</span>
              {hasStoreCategory ? (
                <input
                  id="offer-category"
                  name="categoryId"
                  value={mainCategory?.nameAr || mainCategory?.slug || storeCategoryId}
                  disabled
                  readOnly
                />
              ) : (
                <select
                  id="offer-category"
                  name="categoryId"
                  value={form.categoryId}
                  onChange={(event) => update("categoryId", event.target.value)}
                  disabled={isReadOnly}
                >
                  <option value="">اختر التصنيف</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.nameAr || category.slug || "تصنيف"}
                    </option>
                  ))}
                </select>
              )}
              {hasStoreCategory && !categoryMismatch ? (
                <small className="muted">يتم تحديد التصنيف الرئيسي حسب فئة المتجر.</small>
              ) : null}
              {categories.length === 0 ? (
                <small className="muted">لا توجد تصنيفات حالياً</small>
              ) : null}
            </label>

            <label className="field">
              <span>التصنيف الفرعي <small className="field-mark optional">اختياري</small></span>
              <select
                id="offer-subcategory"
                name="subcategoryId"
                value={form.subcategoryId}
                onChange={(event) => update("subcategoryId", event.target.value)}
                disabled={isReadOnly || !effectiveCategoryId || subcategories.length === 0}
              >
                <option value="">بدون تصنيف فرعي</option>
                {subcategories.map((subcategory) => (
                  <option key={subcategory.id} value={subcategory.id}>
                    {subcategory.nameAr || subcategory.slug || "تصنيف فرعي"}
                  </option>
                ))}
              </select>
            </label>
          </div>

          </section>

          <section className="form-section">
            <div className="form-section-header">
              <h3>نطاق وتاريخ العرض</h3>
            </div>
          <label className="field">
            <span>الفروع <small className="field-mark optional">اختياري</small></span>
            <select
              id="offer-branch"
              name="branchId"
              value={form.branchId}
              onChange={(event) => update("branchId", event.target.value)}
              disabled={isReadOnly}
            >
              <option value="">جميع فروع المتجر</option>
              {branches.map((branch) => (
                <option key={branch.id ?? branch.name} value={branch.id}>
                  {branch.name || branch.address || "فرع"}
                </option>
              ))}
            </select>
          </label>

          <div className="two-col">
            <label className="field">
              <span>تاريخ البداية <small className="field-mark">مطلوب</small></span>
              <input
                id="offer-start-date"
                name="startDate"
                type="date"
                min={startDateMin}
                value={form.startDate}
                onChange={(event) => update("startDate", event.target.value)}
                required
                disabled={isReadOnly}
              />
            </label>

            <label className="field">
              <span>تاريخ النهاية <small className="field-mark">مطلوب</small></span>
              <input
                id="offer-end-date"
                name="endDate"
                type="date"
                min={endDateMin}
                value={form.endDate}
                onChange={(event) => update("endDate", event.target.value)}
                required
                disabled={isReadOnly}
              />
            </label>
          </div>

          </section>

          <section className="form-section">
            <div className="form-section-header">
              <h3>تفاصيل الخصم</h3>
            </div>
          <div className="two-col discount-row">
            <label className="field">
              <span>نوع الخصم <small className="field-mark">مطلوب</small></span>
              <select
                id="offer-discount-type"
                name="discountType"
                value={form.discountType}
                onChange={(event) =>
                  update("discountType", event.target.value as FormState["discountType"])
                }
                disabled={isReadOnly}
              >
                <option value="">بدون نوع محدد</option>
                <option value="percentage">نسبة الخصم</option>
                <option value="fixed_amount">قيمة الخصم</option>
                <option value="price_drop">تخفيض سعر</option>
              </select>
            </label>

            {form.discountType === "percentage" || form.discountType === "fixed_amount" ? (
              <label className="field">
                <span>{form.discountType === "percentage" ? "نسبة الخصم" : "قيمة الخصم"} <small className="field-mark">مطلوب</small></span>
                <input
                  id="offer-discount-value"
                  name="discountValue"
                  className="ltr-input"
                  type="number"
                  min="1"
                  max={form.discountType === "percentage" ? "90" : undefined}
                  step="0.01"
                  value={form.discountValue}
                  onChange={(event) => update("discountValue", event.target.value)}
                  onWheel={preventNumberWheel}
                  disabled={isReadOnly}
                />
              </label>
            ) : null}
          </div>

          {form.discountType === "percentage" ? (
            <label className="field">
              <span>نص الخصم الظاهر <small className="field-mark optional">اختياري</small></span>
              <input
                id="offer-display-discount-label"
                name="displayDiscountLabel"
                value={form.displayDiscountLabel}
                onChange={(event) => update("displayDiscountLabel", event.target.value)}
                maxLength={80}
                placeholder="مثال: خصم 20%"
                disabled={isReadOnly}
              />
            </label>
          ) : null}

          {form.discountType === "price_drop" ? (
          <div className="two-col discount-row">
            <label className="field">
              <span>السعر قبل الخصم <small className="field-mark">مطلوب</small></span>
              <input
                id="offer-price-before"
                name="originalPrice"
                className="ltr-input"
                type="number"
                min="0"
                step="0.01"
                value={form.priceBefore}
                onChange={(event) => update("priceBefore", event.target.value)}
                onWheel={preventNumberWheel}
                disabled={isReadOnly}
              />
            </label>

            <label className="field">
              <span>السعر بعد الخصم <small className="field-mark">مطلوب</small></span>
              <input
                id="offer-price-after"
                name="discountedPrice"
                className="ltr-input"
                type="number"
                min="0"
                step="0.01"
                value={form.priceAfter}
                onChange={(event) => update("priceAfter", event.target.value)}
                onWheel={preventNumberWheel}
                disabled={isReadOnly}
              />
            </label>
          </div>
          ) : null}

          </section>

          <section className="form-section">
            <div className="form-section-header">
              <h3>الشروط والملاحظات</h3>
            </div>

          <label className="field">
            <span>الشروط أو الملاحظات <small className="field-mark optional">اختياري</small></span>
            <textarea
              id="offer-terms"
              name="terms"
              value={form.terms}
              onChange={(event) => update("terms", event.target.value)}
              maxLength={700}
              rows={3}
              disabled={isReadOnly}
            />
          </label>

          <label className="field">
            <span>ملاحظة التوفر <small className="field-mark optional">اختياري</small></span>
            <input
              id="offer-availability-note"
              name="availabilityNote"
              value={form.availabilityNote}
              onChange={(event) => update("availabilityNote", event.target.value)}
              maxLength={300}
              disabled={isReadOnly}
            />
          </label>

          </section>

          {actionReasons.length > 0 ? (
            <InlineReasons reasons={actionReasons} showLogin={actionReasons.includes(ar("unauthorized"))} />
          ) : null}
          {reviewReadiness.recommendedMissing.length > 0 && !isReadOnly ? (
            <section className="recommended-panel">
              <strong>اختياري</strong>
              <ul>
                {reviewReadiness.recommendedMissing.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            </section>
          ) : null}
          {postSubmitSuccess ? (
            <section className="post-submit-panel action-feedback-panel">
              <div>
                <strong>تم إرسال العرض للمراجعة بنجاح.</strong>
                <p className="helper">سيتم قفل العرض حتى يصدر قرار الإدارة.</p>
              </div>
              <button
                className="primary-button"
                type="button"
                onClick={() => router.push("/dashboard")}
              >
                العودة إلى قائمة العروض
              </button>
            </section>
          ) : null}
          {showSubmitNextAction && !postSubmitSuccess ? (
            <section className="next-action-panel">
              <div>
                <strong>
                  {isPausedOffer
                    ? "تم حفظ تعديلات العرض المتوقف مؤقتًا"
                    : "تم حفظ العرض كمسودة"}
                </strong>
                <p className="helper">
                  {isPausedOffer
                    ? "أرسل العرض للمراجعة لتطبيق التعديلات قبل إعادة نشره."
                    : "يمكنك إرساله للمراجعة الآن أو تركه كمسودة والعودة لاحقاً."}
                </p>
              </div>
            </section>
          ) : null}

          <div className="actions-row">
            {!isReadOnly ? (
              <button className="primary-button" type="submit" disabled={!canSave || isSaving}>
                {isSaving
                  ? "جاري الحفظ..."
                  : isPausedOffer
                    ? "حفظ التعديلات"
                    : loadedOffer?.id
                      ? "حفظ التعديلات"
                      : "حفظ المسودة"}
              </button>
            ) : null}
            {!isReadOnly && !postSubmitSuccess ? (
              <button
                className="primary-button"
                type="button"
                onClick={handleSubmitForReviewFromForm}
                disabled={isSaving || isSubmittingForReview}
              >
                {isSubmittingForReview ? "جاري الإرسال..." : "إرسال للمراجعة"}
              </button>
            ) : null}
            <button
              className="secondary-button"
              type="button"
              onClick={() => router.push("/dashboard")}
            >
              رجوع
            </button>
          </div>
        </form>
      )}
    </MerchantLayout>
  );

  function handleLoadError(caught: unknown) {
    if (caught instanceof Error && caught.message === ar("unauthorized")) {
      clearMerchantSession();
      setError(ar("unauthorized"));
      return;
    }
    setError(errorMessage(caught));
  }

  function handleActionError(caught: unknown) {
    if (caught instanceof Error && caught.message === ar("unauthorized")) {
      clearMerchantSession();
      preserveDraftLocally(form);
      setActionReasons([ar("unauthorized")]);
      return;
    }
    const message = errorMessage(caught);
    setActionReasons([message]);
    setError(message);
  }
}

function isEditableOffer(status?: string | null): boolean {
  return (
    !status ||
    status === "draft" ||
    status === "rejected" ||
    status === "needs_edit" ||
    status === "paused"
  );
}

function InlineReasons({ reasons, showLogin }: { reasons: string[]; showLogin: boolean }) {
  return (
    <section className="inline-reasons" aria-live="polite">
      <strong>لا يمكن إرسال العرض الآن للأسباب التالية:</strong>
      <ul>
        {reasons.map((reason) => (
          <li key={reason}>{reason}</li>
        ))}
      </ul>
      {showLogin ? (
        <a className="primary-link compact-action" href="/">
          تسجيل الدخول من جديد
        </a>
      ) : null}
    </section>
  );
}

function offerReviewReadiness(
  form: FormState,
  categoryId: string,
  hasStoreReference: boolean,
): { requiredMissing: string[]; recommendedMissing: string[] } {
  const requiredMissing: string[] = [];
  const recommendedMissing: string[] = [];
  const discountValue = Number(form.discountValue);

  if (!form.title.trim()) {
    requiredMissing.push("عنوان العرض مطلوب.");
  }
  if (form.discountType === "percentage" || form.discountType === "fixed_amount") {
    if (!form.discountValue.trim()) {
      requiredMissing.push(form.discountType === "percentage" ? "نسبة الخصم مطلوبة." : "قيمة الخصم مطلوبة.");
    } else if (!Number.isFinite(discountValue) || discountValue < 1 || (form.discountType === "percentage" && discountValue > 90)) {
      requiredMissing.push(form.discountType === "percentage" ? "نسبة الخصم يجب أن تكون بين 1 و 90." : "قيمة الخصم يجب أن تكون أكبر من صفر.");
    }
  }
  if (form.discountType === "price_drop") {
    const priceBefore = Number(form.priceBefore);
    const priceAfter = Number(form.priceAfter);
    if (!form.priceBefore.trim() || !form.priceAfter.trim()) {
      requiredMissing.push("السعر قبل وبعد الخصم مطلوبان.");
    } else if (!Number.isFinite(priceBefore) || !Number.isFinite(priceAfter) || priceAfter >= priceBefore) {
      requiredMissing.push("السعر بعد الخصم يجب أن يكون أقل من السعر قبل الخصم.");
    }
  }
  if (!form.startDate) {
    requiredMissing.push("تاريخ بداية العرض مطلوب.");
  }
  if (!form.endDate) {
    requiredMissing.push("تاريخ نهاية العرض مطلوب.");
  }
  if (form.startDate && form.endDate && new Date(form.endDate) < new Date(form.startDate)) {
    requiredMissing.push("تاريخ نهاية العرض يجب ألا يكون قبل تاريخ البداية.");
  }
  if (form.endDate && endOfDay(form.endDate).getTime() < Date.now()) {
    requiredMissing.push(expiredEndDateMessage);
  }
  if (!hasStoreReference || !categoryId) {
    requiredMissing.push("يجب اختيار المتجر أو ربط العرض بمتجر.");
  }

  if (!form.description.trim()) {
    recommendedMissing.push("اختياري: أضف وصفاً موجزاً ليساعد المستخدم على فهم العرض.");
  }
  if (!form.terms.trim()) {
    recommendedMissing.push("اختياري: أضف الشروط إن وجدت.");
  }
  if (!form.availabilityNote.trim()) {
    recommendedMissing.push("اختياري: أضف ملاحظة توفر إذا كان العرض محدوداً.");
  }

  return { requiredMissing, recommendedMissing };
}

function endOfDay(value: string): Date {
  const date = new Date(value);
  date.setHours(23, 59, 59, 999);
  return date;
}

function todayDateInput(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function loadCopiedOfferDraft(): (Partial<FormState> & { imageId?: string; imageUrl?: string }) | null {
  try {
    const raw = window.localStorage.getItem("affario_merchant_offer_copy");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<FormState> & {
      imageId?: string;
      imageUrl?: string;
      copyCreatedAt?: string;
    };
    if (parsed.copyCreatedAt) {
      const copiedAt = new Date(parsed.copyCreatedAt).getTime();
      const copyAgeMs = Date.now() - copiedAt;
      if (Number.isFinite(copyAgeMs) && copyAgeMs > 1000 * 60 * 30) {
        clearCopiedOfferDraft();
        return null;
      }
    }
    return parsed;
  } catch {
    return null;
  }
}

function clearCopiedOfferDraft() {
  try {
    window.localStorage.removeItem("affario_merchant_offer_copy");
  } catch {
    // Best-effort cleanup only.
  }
}

function preserveDraftLocally(form: FormState) {
  try {
    window.localStorage.setItem(
      "affario_merchant_unsaved_offer_draft",
      JSON.stringify({ form, savedAt: new Date().toISOString() }),
    );
  } catch {
    // Best-effort recovery only.
  }
}

function RejectionNotice({ reason }: { reason: string }) {
  return (
    <section className="rejection-notice">
      <strong>سبب رفض العرض</strong>
      <p>{reason}</p>
      <small>عدّل البيانات المطلوبة ثم أرسل العرض للمراجعة مرة أخرى.</small>
    </section>
  );
}

function OfferStatusNotice({
  display,
}: {
  display: ReturnType<typeof merchantOfferStatusDisplay>;
}) {
  return (
    <section className={`offer-status-notice ${display.tone}`}>
      <strong>{display.label}</strong>
      <p>{display.helper}</p>
    </section>
  );
}

function rejectionReasonText(offer: MerchantOffer): string {
  return offer.merchantVisibleReviewNote?.trim() ||
    offer.rejectionReason?.trim() ||
    "لم يتم تسجيل سبب الرفض.";
}

function hasMeaningfulOfferChange(
  initialForm: FormState | null,
  currentForm: FormState,
  imageChanged: boolean,
): boolean {
  if (imageChanged) return true;
  if (!initialForm) return true;
  return JSON.stringify(normalizeFormForCompare(initialForm)) !== JSON.stringify(normalizeFormForCompare(currentForm));
}

function normalizeFormForCompare(form: FormState): FormState {
  return {
    title: form.title.trim(),
    description: form.description.trim(),
    categoryId: form.categoryId.trim(),
    subcategoryId: form.subcategoryId.trim(),
    branchId: form.branchId.trim(),
    discountType: form.discountType,
    discountValue: form.discountValue.trim(),
    displayDiscountLabel: form.displayDiscountLabel.trim(),
    priceBefore: form.priceBefore.trim(),
    priceAfter: form.priceAfter.trim(),
    startDate: form.startDate.trim(),
    endDate: form.endDate.trim(),
    terms: form.terms.trim(),
    availabilityNote: form.availabilityNote.trim(),
  };
}

function preventNumberWheel(event: React.WheelEvent<HTMLInputElement>) {
  event.currentTarget.blur();
}

function offerToForm(offer: MerchantOffer, storeCategoryId: string): FormState {
  const offerCategoryId = offer.categoryId ?? "";
  const shouldUseStoreCategory = storeCategoryId && (!offerCategoryId || offerCategoryId === storeCategoryId);
  return {
    title: offer.title ?? "",
    description: offer.description ?? "",
    categoryId: shouldUseStoreCategory ? storeCategoryId : offerCategoryId,
    subcategoryId: offer.subcategoryId ?? "",
    branchId: offer.branchId ?? "",
    discountType: isDiscountType(offer.discountType) ? offer.discountType : "",
    discountValue: numberToInput(offer.discountValue),
    displayDiscountLabel: offer.displayDiscountLabel ?? "",
    priceBefore: numberToInput(offer.priceBefore),
    priceAfter: numberToInput(offer.priceAfter),
    startDate: dateInput(offer.startDate),
    endDate: dateInput(offer.endDate),
    terms: offer.terms ?? "",
    availabilityNote: offer.availabilityNote ?? "",
  };
}

function formToPayload(form: FormState, categoryId: string): OfferPayload {
  const payload: OfferPayload = {
    title: form.title.trim(),
    categoryId,
    startDate: form.startDate,
    endDate: form.endDate,
    scope: form.branchId ? "branch" : "store",
    branchId: form.branchId || null,
  };

  setString(payload, "description", form.description);
  setString(payload, "subcategoryId", form.subcategoryId);
  setString(payload, "terms", form.terms);
  setString(payload, "availabilityNote", form.availabilityNote);

  payload.discountType = form.discountType || undefined;
  if (form.discountType === "percentage") {
    setNumber(payload, "discountValue", form.discountValue);
    payload.displayDiscountLabel = form.displayDiscountLabel.trim() || null;
    payload.priceBefore = null;
    payload.priceAfter = null;
  }
  if (form.discountType === "fixed_amount") {
    setNumber(payload, "discountValue", form.discountValue);
    payload.displayDiscountLabel = null;
    payload.priceBefore = null;
    payload.priceAfter = null;
  }
  if (form.discountType === "price_drop") {
    payload.discountValue = null;
    payload.displayDiscountLabel = null;
    setNumber(payload, "priceBefore", form.priceBefore);
    setNumber(payload, "priceAfter", form.priceAfter);
  }

  return payload;
}

function validateForm(
  form: FormState,
  categoryId: string,
  initialForm: FormState | null,
  hasPersistedOffer: boolean,
): string {
  if (!form.title.trim()) {
    return "عنوان العرض مطلوب.";
  }
  if (!categoryId) {
    return "يجب ربط العرض بمتجر.";
  }
  if (!form.startDate || !form.endDate) {
    return !form.startDate ? "تاريخ بداية العرض مطلوب." : "تاريخ نهاية العرض مطلوب.";
  }
  const today = todayDateInput();
  const startDateChanged =
    !hasPersistedOffer || form.startDate !== initialForm?.startDate;
  const endDateChanged = !hasPersistedOffer || form.endDate !== initialForm?.endDate;
  if (startDateChanged && form.startDate < today) {
    return startDateBeforeTodayMessage;
  }
  if (endDateChanged && form.endDate < today) {
    return endDateBeforeTodayMessage;
  }
  if (form.endDate < form.startDate) {
    return endDateBeforeStartMessage;
  }
  if (!form.discountType) {
    return "نوع الخصم مطلوب.";
  }
  if (form.discountType === "percentage") {
    const value = Number(form.discountValue);
    if (!form.discountValue.trim() || !Number.isFinite(value) || value < 1 || value > 90) {
      return !form.discountValue.trim() ? "نسبة الخصم مطلوبة." : "نسبة الخصم يجب أن تكون بين 1 و 90.";
    }
  }
  if (form.discountType === "fixed_amount") {
    const value = Number(form.discountValue);
    if (!form.discountValue.trim() || !Number.isFinite(value) || value < 1) {
      return !form.discountValue.trim() ? "قيمة الخصم مطلوبة." : "قيمة الخصم يجب أن تكون أكبر من صفر.";
    }
  }
  if (form.discountType === "price_drop") {
    const before = Number(form.priceBefore);
    const after = Number(form.priceAfter);
    if (!form.priceBefore.trim() || !form.priceAfter.trim()) {
      return "السعر قبل الخصم والسعر بعد الخصم مطلوبان.";
    }
    if (!Number.isFinite(before) || !Number.isFinite(after) || after >= before) {
      return "السعر بعد الخصم يجب أن يكون أقل من السعر قبل الخصم.";
    }
  }
  return "";
}

function setString<T extends object, K extends keyof T>(target: T, key: K, value: string) {
  const text = value.trim();
  if (text) {
    target[key] = text as T[K];
  }
}

function setNumber<T extends object, K extends keyof T>(target: T, key: K, value: string) {
  if (value.trim()) {
    target[key] = Number(value) as T[K];
  }
}

function numberToInput(value?: number | null): string {
  return value === null || value === undefined ? "" : String(value);
}

function dateInput(value?: string | null): string {
  return value ? value.slice(0, 10) : "";
}

function isDiscountType(value?: string | null): value is FormState["discountType"] {
  return value === "percentage" || value === "fixed_amount" || value === "price_drop";
}

function errorMessage(caught: unknown): string {
  if (caught instanceof MerchantApiError) {
    return caught.message;
  }
  return "تعذر حفظ العرض، حاول لاحقاً";
}
