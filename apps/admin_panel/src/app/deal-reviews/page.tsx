"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AdminLayout, Badge } from "@/components/AdminLayout";
import {
  AdminOfferReview,
  adminApi,
  ar,
  clearAdminSession,
  readAdminSession,
  resolveImageUrl,
} from "@/lib/api";

const fallback = "غير محدد";

type OfferGroup = {
  key: string;
  name: string;
  offers: AdminOfferReview[];
};

const rejectionTemplates = [
  "الصورة غير واضحة، يرجى رفع صورة أوضح للعرض.",
  "جودة الصورة ضعيفة، يرجى استخدام صورة أوضح وبحجم مناسب.",
  "يجب توضيح نوع التخفيض في عنوان أو وصف العرض.",
  "تفاصيل العرض غير كافية، يرجى إضافة وصف أوضح.",
  "تاريخ العرض غير واضح أو يحتاج إلى تعديل.",
  "السعر قبل أو بعد الخصم غير واضح.",
  "الشروط أو الملاحظات غير واضحة.",
  "التصنيف أو التصنيف الفرعي غير مناسب للعرض.",
  "العرض يبدو مكرراً أو قريباً من عرض آخر.",
  "يحتاج عنوان العرض إلى صياغة أوضح للمستخدم.",
];

export default function DealReviewsPage() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [offers, setOffers] = useState<AdminOfferReview[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [selectedDetail, setSelectedDetail] = useState<AdminOfferReview | null>(null);
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [reasonError, setReasonError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [actionId, setActionId] = useState("");
  const [openGroupKeys, setOpenGroupKeys] = useState<string[]>([]);
  const [isMobileRejectOpen, setIsMobileRejectOpen] = useState(false);
  const [mobileReviewOfferId, setMobileReviewOfferId] = useState("");

  const selectedOffer = useMemo(
    () => selectedDetail ?? offers.find((offer) => offer.id === selectedId) ?? offers[0] ?? null,
    [offers, selectedDetail, selectedId],
  );
  const offerGroups = useMemo(() => groupOffersByStore(offers), [offers]);

  const loadQueue = useCallback(
    async (activeToken: string) => {
      setError("");
      setMessage("");
      setIsLoading(true);
      try {
        const result = await adminApi.reviewQueue(activeToken);
        const items = result.items ?? [];
        setOffers(items);
        setSelectedDetail(null);
        setMobileReviewOfferId("");
        setOpenGroupKeys((current) => keepOpenGroups(current, groupOffersByStore(items)));
        setSelectedId((current) => {
          if (current && items.some((offer) => offer.id === current)) {
            return current;
          }
          return items[0]?.id ?? "";
        });
      } catch (caught) {
        handleAuthError(caught, router);
        setError(errorText(caught));
      } finally {
        setIsLoading(false);
      }
    },
    [router],
  );

  useEffect(() => {
    const session = readAdminSession();
    if (!session?.accessToken) {
      router.replace("/");
      return;
    }
    setToken(session.accessToken);
    void loadQueue(session.accessToken);
  }, [loadQueue, router]);

  useEffect(() => {
    if (offerGroups.length === 0) {
      setOpenGroupKeys([]);
      return;
    }
    setOpenGroupKeys((current) => (current.length > 0 ? current : [offerGroups[0].key]));
  }, [offerGroups]);

  useEffect(() => {
    if (!selectedId) {
      return;
    }
    const selectedGroup = offerGroups.find((group) =>
      group.offers.some((offer) => offer.id === selectedId),
    );
    if (!selectedGroup) {
      return;
    }
    setOpenGroupKeys((current) =>
      current.includes(selectedGroup.key) ? current : [...current, selectedGroup.key],
    );
  }, [offerGroups, selectedId]);

  useEffect(() => {
    if (!token || !selectedId) {
      setSelectedDetail(null);
      return;
    }

    let isCurrent = true;
    setIsDetailLoading(true);
    setReason("");
    setReasonError("");
    setIsMobileRejectOpen(false);
    adminApi
      .offerDetail(token, selectedId)
      .then((detail) => {
        if (isCurrent) {
          setSelectedDetail(detail);
        }
      })
      .catch((caught) => {
        handleAuthError(caught, router);
        if (isCurrent) {
          setError(errorText(caught));
        }
      })
      .finally(() => {
        if (isCurrent) {
          setIsDetailLoading(false);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [router, selectedId, token]);

  async function approve(offer: AdminOfferReview) {
    if (!token || offer.status !== "pending_review") {
      return;
    }
    if (!window.confirm("هل تريد اعتماد هذا العرض ونشره؟")) {
      return;
    }
    setActionId(`${offer.id}:approve`);
    setError("");
    try {
      await adminApi.approveOffer(token, offer.id);
      setMobileReviewOfferId("");
      // Reload first: loadQueue clears the message when it starts.
      await loadQueue(token);
      setMessage("تم اعتماد العرض وإزالته من قائمة المراجعة.");
    } catch (caught) {
      handleAuthError(caught, router);
      setError(errorText(caught));
    } finally {
      setActionId("");
      setIsMobileRejectOpen(false);
    }
  }

  async function reject(offer: AdminOfferReview) {
    if (!token || offer.status !== "pending_review") {
      return;
    }
    const cleanReason = reason.trim();
    if (!cleanReason) {
      setIsMobileRejectOpen(true);
      setReasonError("يرجى كتابة سبب الرفض.");
      return;
    }
    if (!window.confirm("هل تريد رفض هذا العرض وإرسال السبب للتاجر؟")) {
      return;
    }
    setActionId(`${offer.id}:reject`);
    setError("");
    setReasonError("");
    try {
      await adminApi.rejectOffer(token, offer.id, cleanReason);
      setMobileReviewOfferId("");
      // Reload first: loadQueue clears the message when it starts.
      await loadQueue(token);
      setMessage("تم رفض العرض وإرسال السبب للتاجر.");
    } catch (caught) {
      handleAuthError(caught, router);
      setError(errorText(caught));
    } finally {
      setActionId("");
      setIsMobileRejectOpen(false);
    }
  }

  function toggleGroup(key: string) {
    setOpenGroupKeys((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key],
    );
  }

  function selectOfferForReview(id: string) {
    setSelectedId(id);
    setMobileReviewOfferId(id);
  }

  function backToMobileList() {
    setMobileReviewOfferId("");
    setIsMobileRejectOpen(false);
    setReasonError("");
  }

  function beginRejectMode() {
    setIsMobileRejectOpen(true);
    if (!reason.trim()) {
      setReasonError("يرجى كتابة سبب الرفض.");
    }
  }

  function cancelRejectMode() {
    setIsMobileRejectOpen(false);
    setReasonError("");
  }

  function chooseRejectionReason(template: string) {
    if (!template) {
      return;
    }
    setReason(template);
    setReasonError("");
  }

  return (
    <AdminLayout title="مراجعة العروض" eyebrow="قائمة المراجعة">
      <div className="grid">
        <section className="card">
          <p className="helper review-helper">
            راجع العروض المرسلة من التجار قبل نشرها للمستخدمين.
          </p>
          {message ? <p className="success-message">{message}</p> : null}
          {error ? (
            <div className="error-panel">
              <p>{error}</p>
              {token ? (
                <button className="button small-button" type="button" onClick={() => loadQueue(token)}>
                  إعادة المحاولة
                </button>
              ) : null}
            </div>
          ) : null}
        </section>

        <section className="admin-review-layout">
          <div className={`review-list ${mobileReviewOfferId ? "mobile-review-hidden" : ""}`}>
            {isLoading ? <article className="card">جاري تحميل العروض...</article> : null}
            {!isLoading && offers.length === 0 && !error ? (
              <article className="card empty-state">
                لا توجد عروض بانتظار المراجعة حالياً.
              </article>
            ) : null}
            {!isLoading
              ? offerGroups.map((group) => (
                  <section className="review-store-group" key={group.key}>
                    <button
                      className="review-store-group-header"
                      type="button"
                      onClick={() => toggleGroup(group.key)}
                    >
                      <span className="group-chevron">
                        {openGroupKeys.includes(group.key) ? "-" : "+"}
                      </span>
                      <span>
                        <strong>{group.name}</strong>
                        <small>عروض بانتظار المراجعة من هذا المتجر</small>
                      </span>
                      <span className="mini-badge">{group.offers.length}</span>
                    </button>
                    {openGroupKeys.includes(group.key) ? (
                      <div className="review-store-group-body">
                        {group.offers.map((offer) => (
                          <OfferCard
                            isSelected={selectedOffer?.id === offer.id}
                            key={offer.id}
                            offer={offer}
                            onSelect={() => selectOfferForReview(offer.id)}
                          />
                        ))}
                      </div>
                    ) : null}
                  </section>
                ))
              : null}
          </div>

          <aside className={`card review-detail-panel ${mobileReviewOfferId ? "mobile-review-active" : ""}`}>
            {selectedOffer ? (
              <>
                <button
                  className="button mobile-back-button"
                  type="button"
                  onClick={backToMobileList}
                >
                  رجوع إلى القائمة
                </button>
                <div className="review-detail-scroll">
                <div className="review-detail-header">
                  <div>
                    <p className="eyebrow">تفاصيل العرض</p>
                    <h2>{safeText(selectedOffer.title)}</h2>
                  </div>
                  <Badge value={statusLabel(selectedOffer.status)} />
                </div>

                {isDetailLoading ? <p className="helper">جاري تحميل التفاصيل...</p> : null}
                <div className="review-summary-block">
                <OfferImage offer={selectedOffer} large />
                <div className="detail-info-grid">
                  <Info label="المتجر" value={selectedOffer.store?.nameAr} />
                  <Info label="النطاق" value={scopeLabel(selectedOffer)} />
                  <Info label="الفئة" value={nameOrSlug(selectedOffer.category)} />
                  <Info label="الفئة الفرعية" value={nameOrSlug(selectedOffer.subcategory)} />
                  <Info label="الخصم" value={discountLabel(selectedOffer)} />
                  <Info label="السعر قبل/بعد" value={priceLabel(selectedOffer)} />
                  <Info label="تاريخ البداية" value={selectedOffer.startDate} />
                  <Info label="تاريخ النهاية" value={selectedOffer.endDate} />
                  <Info label="أرسل في" value={dateLabel(selectedOffer.submittedAt)} />
                </div>
                </div>

                <div className="drawer-box">
                  <h3>الوصف</h3>
                  <p>{safeText(selectedOffer.description)}</p>
                </div>
                <div className="drawer-box">
                  <h3>الشروط والملاحظات</h3>
                  <p>{safeText(selectedOffer.terms)}</p>
                  {selectedOffer.availabilityNote ? <p>{selectedOffer.availabilityNote}</p> : null}
                </div>
                {selectedOffer.reviewNotes?.length ? (
                  <div className="drawer-box">
                    <h3>سجل الملاحظات</h3>
                    {selectedOffer.reviewNotes.map((note) => (
                      <p key={note.id ?? note.createdAt}>{safeText(note.reason ?? note.note)}</p>
                    ))}
                  </div>
                ) : null}
                </div>

                {selectedOffer.status === "pending_review" ? (
                  <div className="review-decision-box">
                    {isMobileRejectOpen ? (
                      <div className="reject-reason-panel">
                        <RejectionReasonSelect
                          onSelect={chooseRejectionReason}
                          selectedReason={reason}
                        />
                        <label className="field">
                          <span>سبب الرفض</span>
                          <textarea
                            rows={4}
                            value={reason}
                            onChange={(event) => {
                              setReason(event.target.value);
                              setReasonError("");
                            }}
                            placeholder="اكتب سبباً واضحاً يمكن للتاجر فهمه."
                          />
                        </label>
                        {reasonError ? <p className="error-message">{reasonError}</p> : null}
                      </div>
                    ) : null}
                    <div className="compact-actions review-actions">
                      <button
                        className="primary-button small-button"
                        disabled={Boolean(actionId)}
                        onClick={() => approve(selectedOffer)}
                        type="button"
                      >
                        {actionId === `${selectedOffer.id}:approve`
                          ? "جاري الاعتماد..."
                          : "اعتماد العرض"}
                      </button>
                      <button
                        className="danger-button small-button"
                        disabled={Boolean(actionId)}
                        onClick={() => {
                          if (!isMobileRejectOpen) {
                            beginRejectMode();
                            return;
                          }
                          void reject(selectedOffer);
                        }}
                        type="button"
                      >
                        {actionId === `${selectedOffer.id}:reject` ? "جاري الرفض..." : "رفض العرض"}
                      </button>
                      {isMobileRejectOpen ? (
                        <button
                          className="button small-button"
                          disabled={Boolean(actionId)}
                          onClick={cancelRejectMode}
                          type="button"
                        >
                          إلغاء الرفض
                        </button>
                      ) : null}
                    </div>
                  </div>
                ) : (
                  <p className="helper">لا يمكن اتخاذ قرار جديد لأن العرض لم يعد بانتظار المراجعة.</p>
                )}
              </>
            ) : (
              <p className="helper">اختر عرضاً من القائمة لعرض التفاصيل.</p>
            )}
          </aside>

          {mobileReviewOfferId && selectedOffer?.status === "pending_review" ? (
            <div className="mobile-review-action-bar">
              {isMobileRejectOpen ? (
                <>
                <RejectionReasonSelect
                  onSelect={chooseRejectionReason}
                  selectedReason={reason}
                />
                <label className="field">
                  <span>سبب الرفض</span>
                  <textarea
                    rows={3}
                    value={reason}
                    onChange={(event) => {
                      setReason(event.target.value);
                      setReasonError("");
                    }}
                    placeholder="اكتب سبباً واضحاً يمكن للتاجر فهمه."
                  />
                </label>
                <button
                  className="button small-button"
                  disabled={Boolean(actionId)}
                  onClick={cancelRejectMode}
                  type="button"
                >
                  إلغاء الرفض
                </button>
                </>
              ) : null}
              {reasonError ? <p className="error-message">{reasonError}</p> : null}
              <div className="mobile-review-actions">
                <button
                  className="primary-button"
                  disabled={Boolean(actionId)}
                  onClick={() => approve(selectedOffer)}
                  type="button"
                >
                  {actionId === `${selectedOffer.id}:approve`
                    ? "جاري الاعتماد..."
                    : "اعتماد العرض"}
                </button>
                <button
                  className="danger-button"
                  disabled={Boolean(actionId)}
                  onClick={() => {
                    if (!isMobileRejectOpen) {
                      beginRejectMode();
                      return;
                    }
                    void reject(selectedOffer);
                  }}
                  type="button"
                >
                  {actionId === `${selectedOffer.id}:reject` ? "جاري الرفض..." : "رفض العرض"}
                </button>
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </AdminLayout>
  );
}

function OfferCard({
  offer,
  isSelected,
  onSelect,
}: {
  offer: AdminOfferReview;
  isSelected: boolean;
  onSelect: () => void;
}) {
  return (
    <article className={`operation-card review-card ${isSelected ? "selected-review-card" : ""}`}>
      <button className="review-card-button" type="button" onClick={onSelect}>
        <OfferImage offer={offer} />
        <div className="review-card-content">
          <div className="review-card-heading">
            <h2>{safeText(offer.title)}</h2>
            <Badge value={statusLabel(offer.status)} />
          </div>
          <p className="meta-line">{safeText(offer.store?.nameAr)}</p>
          <div className="badge-row">
            <span className="mini-badge">{scopeLabel(offer)}</span>
            <span className="mini-badge">{nameOrSlug(offer.category)}</span>
            <span className="mini-badge">{discountLabel(offer)}</span>
            <span className="mini-badge">ينتهي: {safeText(offer.endDate)}</span>
          </div>
        </div>
      </button>
    </article>
  );
}

function OfferImage({ offer, large = false }: { offer: AdminOfferReview; large?: boolean }) {
  const imageUrl = resolveImageUrl(offer.imageUrl);
  return (
    <div className={large ? "review-image-large" : "review-image-thumb"}>
      {imageUrl ? <img alt={safeText(offer.title)} src={imageUrl} /> : <span>بدون صورة</span>}
    </div>
  );
}

function Info({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div className="info-chip">
      <span>{label}</span>
      <strong>{safeText(value)}</strong>
    </div>
  );
}

function RejectionReasonSelect({
  onSelect,
  selectedReason,
}: {
  onSelect: (reason: string) => void;
  selectedReason: string;
}) {
  const selectedTemplate = rejectionTemplates.includes(selectedReason) ? selectedReason : "";

  return (
    <label className="field rejection-reason-select">
      <span>سبب جاهز</span>
      <select
        value={selectedTemplate}
        onChange={(event) => onSelect(event.target.value)}
      >
        <option value="">اختر سبباً جاهزاً</option>
        {rejectionTemplates.map((template) => (
          <option key={template} value={template}>
            {template}
          </option>
        ))}
      </select>
      <small>يمكنك اختيار سبب جاهز أو كتابة سبب مخصص.</small>
    </label>
  );
}

function groupOffersByStore(offers: AdminOfferReview[]): OfferGroup[] {
  const groups = new Map<string, OfferGroup>();
  for (const offer of offers) {
    const storeId = offer.store?.id?.trim();
    const storeName = safeText(offer.store?.nameAr);
    const key = storeId || `store:${storeName}`;
    const existing = groups.get(key);
    if (existing) {
      existing.offers.push(offer);
    } else {
      groups.set(key, {
        key,
        name: storeName === fallback ? "متجر غير محدد" : storeName,
        offers: [offer],
      });
    }
  }
  return [...groups.values()];
}

function keepOpenGroups(current: string[], groups: OfferGroup[]): string[] {
  if (groups.length === 0) {
    return [];
  }
  const validKeys = new Set(groups.map((group) => group.key));
  const kept = current.filter((key) => validKeys.has(key));
  return kept.length > 0 ? kept : [groups[0].key];
}

function handleAuthError(caught: unknown, router: ReturnType<typeof useRouter>) {
  if (caught instanceof Error && caught.message === ar("unauthorized")) {
    clearAdminSession();
    router.replace("/");
  }
}

function errorText(caught: unknown): string {
  return caught instanceof Error ? caught.message : ar("networkError");
}

function safeText(value?: string | number | null): string {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }
  return String(value);
}

function nameOrSlug(value?: { nameAr?: string | null; slug?: string | null } | null): string {
  return safeText(value?.nameAr ?? value?.slug);
}

function scopeLabel(offer: AdminOfferReview): string {
  if (offer.branch?.name) {
    return offer.branch.name;
  }
  return offer.scope === "branch" ? "فرع غير محدد" : "على مستوى المتجر";
}

function discountLabel(offer: AdminOfferReview): string {
  if (offer.displayDiscountLabel) {
    return offer.displayDiscountLabel;
  }
  if (offer.discountValue !== undefined && offer.discountValue !== null) {
    return `${offer.discountValue} ${discountTypeLabel(offer.discountType)}`;
  }
  return fallback;
}

function discountTypeLabel(value?: string | null): string {
  const labels: Record<string, string> = {
    percentage: "%",
    fixed_amount: "د.ل",
    price_drop: "تخفيض سعر",
  };
  return value ? labels[value] ?? value : "";
}

function priceLabel(offer: AdminOfferReview): string {
  if (offer.priceBefore == null && offer.priceAfter == null) {
    return fallback;
  }
  return `${safeText(offer.priceBefore)} / ${safeText(offer.priceAfter)}`;
}

function statusLabel(value?: string | null): string {
  const labels: Record<string, string> = {
    draft: "مسودة",
    pending_review: "بانتظار المراجعة",
    active: "منشور",
    paused: "متوقف مؤقتاً",
    expired: "منتهي",
    rejected: "مرفوض",
  };
  return value ? labels[value] ?? value : fallback;
}

function dateLabel(value?: string | null): string {
  if (!value) {
    return fallback;
  }
  return value.slice(0, 10);
}
