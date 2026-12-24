"use client";

import Link from "next/link";
import { type RefObject, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  MerchantApiError,
  MerchantBranch,
  IntakeReference,
  MerchantOffer,
  MerchantPerformance,
  MerchantProfile,
  MerchantStore,
  PauseReason,
  ar,
  merchantOfferStatusDisplay,
  merchantApi,
  pauseReasonOptions,
  resolveImageUrl,
} from "@/lib/api";
import { clearMerchantSession, loadMerchantSession } from "@/lib/session";
import { CustomerReports } from "@/components/CustomerReports";
import { VisitCounter } from "@/components/VisitCounter";
import { MerchantLayout } from "@/components/MerchantLayout";

type DashboardState = {
  profile: MerchantProfile | null;
  store: MerchantStore | null;
  branches: MerchantBranch[];
  offers: MerchantOffer[];
  references: IntakeReference;
  performance: MerchantPerformance | null;
};

type OfferFilter =
  | "all"
  | "draft"
  | "pending"
  | "rejected"
  | "scheduled"
  | "active"
  | "paused"
  | "expired";
type OfferSort = "updated_desc" | "created_desc" | "end_asc" | "end_desc";
type OfferGroupKey =
  | "draft"
  | "pending"
  | "rejected"
  | "scheduled"
  | "active"
  | "paused"
  | "expired"
  | "approved"
  | "other";

type OfferGroup = {
  key: OfferGroupKey;
  title: string;
  helper: string;
  offers: MerchantOffer[];
};

type ActionNeededItem = {
  key: "draft" | "rejected" | "active";
  label: string;
  detail: string;
};

type CopiedOfferDraft = {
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
  imageId: string;
  imageUrl: string;
  copyCreatedAt: string;
};

const emptyState: DashboardState = {
  profile: null,
  store: null,
  branches: [],
  offers: [],
  references: { categories: [], cities: [], areas: [] },
  performance: null,
};

const defaultOpenGroups: Record<OfferGroupKey, boolean> = {
  draft: true,
  pending: false,
  rejected: true,
  scheduled: false,
  active: false,
  paused: false,
  expired: false,
  approved: false,
  other: false,
};

export default function DashboardPage() {
  const router = useRouter();
  const [state, setState] = useState<DashboardState>(emptyState);
  const [activeFilter, setActiveFilter] = useState<OfferFilter>("all");
  const [offerSort, setOfferSort] = useState<OfferSort>("updated_desc");
  const [openGroups, setOpenGroups] =
    useState<Record<OfferGroupKey, boolean>>(defaultOpenGroups);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [listFeedback, setListFeedback] = useState("");
  const [confirmOfferId, setConfirmOfferId] = useState<string | null>(null);
  const [submittingOfferId, setSubmittingOfferId] = useState<string | null>(
    null,
  );
  const [deletingOfferId, setDeletingOfferId] = useState<string | null>(null);
  const [confirmPauseOfferId, setConfirmPauseOfferId] = useState<string | null>(
    null,
  );
  const [pauseReason, setPauseReason] = useState<PauseReason | null>(null);
  const [pausingOfferId, setPausingOfferId] = useState<string | null>(null);
  const [confirmReactivateOfferId, setConfirmReactivateOfferId] = useState<
    string | null
  >(null);
  const [reactivatingOfferId, setReactivatingOfferId] = useState<string | null>(
    null,
  );
  const [guardrailOfferId, setGuardrailOfferId] = useState<string | null>(null);
  const offersSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    void loadDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isOwner =
    state.profile?.role === "merchant_owner" ||
    state.profile?.storeRole === "owner";
  const offerCounts = useMemo(() => countOffers(state.offers), [state.offers]);
  const visibleOffers = useMemo(
    () => sortOffers(filterOffers(state.offers, activeFilter), offerSort),
    [activeFilter, offerSort, state.offers],
  );
  const offerGroups = useMemo(
    () => buildOfferGroups(visibleOffers, activeFilter),
    [activeFilter, visibleOffers],
  );
  const branchDetails = useMemo(
    () => branchDetailMap(state.branches),
    [state.branches],
  );
  const actionNeededItems = useMemo(
    () => buildActionNeededItems(state.offers),
    [state.offers],
  );

  useEffect(() => {
    setOpenGroups(defaultOpenStateForGroups(activeFilter, offerGroups));
  }, [activeFilter, offerGroups]);

  async function loadDashboard() {
    const session = loadMerchantSession();
    if (!session?.accessToken) {
      router.replace("/");
      return;
    }

    setIsLoading(true);
    setError("");
    setGuardrailOfferId(null);

    try {
      const [profile, store, branches, offers, references, performance] =
        await Promise.all([
          merchantApi.me(session.accessToken),
          merchantApi.store(session.accessToken),
          merchantApi.branches(session.accessToken),
          merchantApi.offers(session.accessToken),
          merchantApi.intakeReferences(),
          merchantApi.performance(session.accessToken).catch(() => null),
        ]);
      setState({ profile, store, branches, offers, references, performance });
    } catch (caught) {
      if (caught instanceof Error && caught.message === ar("unauthorized")) {
        clearMerchantSession();
        router.replace("/");
        return;
      }
      setError("تعذر تحميل البيانات، حاول لاحقاً");
    } finally {
      setIsLoading(false);
    }
  }

  async function submitOfferForReview(offerId: string) {
    const session = loadMerchantSession();
    if (!session?.accessToken) {
      router.replace("/");
      return;
    }

    setError("");
    setSuccess("");
    setGuardrailOfferId(null);
    setSubmittingOfferId(offerId);

    try {
      const updatedOffer = await merchantApi.submitOffer(
        session.accessToken,
        offerId,
      );
      setState((current) => ({
        ...current,
        offers: current.offers.map((offer) =>
          offer.id === offerId ? { ...offer, ...updatedOffer } : offer,
        ),
      }));
      setConfirmOfferId(null);
      setListFeedback(
        `تم إرسال عرض "${humanTextOrFallback(updatedOffer.title, "بدون عنوان")}" للمراجعة.`,
      );
    } catch (caught) {
      setError(submitErrorMessage(caught));
    } finally {
      setSubmittingOfferId(null);
    }
  }

  function toggleGroup(groupKey: OfferGroupKey) {
    setOpenGroups((current) => ({
      ...current,
      [groupKey]: !current[groupKey],
    }));
  }

  function handleAskSubmit(offerId: string) {
    const offer = state.offers.find((item) => item.id === offerId);
    if (offer?.status === "rejected") {
      setConfirmOfferId(null);
      setSuccess("");
      setGuardrailOfferId(offerId);
      setError(
        "لا يمكن إرسال العرض المرفوض مباشرة للمراجعة. يرجى تعديل العرض وحفظه كمسودة أولاً.",
      );
      return;
    }
    setError("");
    setGuardrailOfferId(null);
    setConfirmOfferId(offerId);
  }

  async function deleteDraftOffer(offerId: string) {
    const offer = state.offers.find((item) => item.id === offerId);
    if (!offer || !isDeletableOffer(offer)) {
      return;
    }
    const confirmed = window.confirm(
      "هل تريد حذف هذا العرض من قائمتك؟\nلن يظهر في قائمة العروض بعد الحذف.",
    );
    if (!confirmed) {
      return;
    }
    const session = loadMerchantSession();
    if (!session?.accessToken) {
      router.replace("/");
      return;
    }

    setError("");
    setSuccess("");
    setListFeedback("");
    setDeletingOfferId(offerId);
    try {
      await merchantApi.deleteDraftOffer(session.accessToken, offerId);
      setState((current) => ({
        ...current,
        offers: current.offers.filter((item) => item.id !== offerId),
      }));
      setListFeedback(
        `تم حذف عرض "${humanTextOrFallback(offer.title, "بدون عنوان")}" من قائمتك.`,
      );
      requestAnimationFrame(() => {
        offersSectionRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
    } catch (caught) {
      setError(
        caught instanceof MerchantApiError
          ? caught.message
          : "تعذر حذف العرض، حاول لاحقاً.",
      );
    } finally {
      setDeletingOfferId(null);
    }
  }

  function askPauseOffer(offerId: string) {
    setError("");
    setSuccess("");
    setListFeedback("");
    setPauseReason(null);
    setConfirmPauseOfferId(offerId);
  }

  async function pauseOffer(offerId: string, reason: PauseReason) {
    const session = loadMerchantSession();
    if (!session?.accessToken) {
      router.replace("/");
      return;
    }

    setError("");
    setSuccess("");
    setListFeedback("");
    setPausingOfferId(offerId);
    try {
      const updatedOffer = await merchantApi.pauseOffer(
        session.accessToken,
        offerId,
        reason,
      );
      setState((current) => ({
        ...current,
        offers: current.offers.map((offer) =>
          offer.id === offerId ? { ...offer, ...updatedOffer } : offer,
        ),
      }));
      setConfirmPauseOfferId(null);
      setPauseReason(null);
      setListFeedback(
        `تم إيقاف عرض "${humanTextOrFallback(updatedOffer.title, "بدون عنوان")}" مؤقتاً.`,
      );
    } catch (caught) {
      setError(
        caught instanceof MerchantApiError
          ? caught.message
          : "تعذر إيقاف العرض مؤقتاً، حاول لاحقاً.",
      );
    } finally {
      setPausingOfferId(null);
    }
  }

  function askReactivateOffer(offerId: string) {
    setError("");
    setSuccess("");
    setListFeedback("");
    setConfirmReactivateOfferId(offerId);
  }

  async function reactivateOffer(offerId: string) {
    const session = loadMerchantSession();
    if (!session?.accessToken) {
      router.replace("/");
      return;
    }

    setError("");
    setSuccess("");
    setListFeedback("");
    setReactivatingOfferId(offerId);
    try {
      const updatedOffer = await merchantApi.reactivateOffer(
        session.accessToken,
        offerId,
      );
      setState((current) => ({
        ...current,
        offers: current.offers.map((offer) =>
          offer.id === offerId ? { ...offer, ...updatedOffer } : offer,
        ),
      }));
      setConfirmReactivateOfferId(null);
      setListFeedback(
        `تمت إعادة تنشيط عرض "${humanTextOrFallback(updatedOffer.title, "بدون عنوان")}".`,
      );
    } catch (caught) {
      setError(
        caught instanceof MerchantApiError
          ? caught.message
          : "تعذر إعادة تنشيط العرض، حاول لاحقاً.",
      );
    } finally {
      setReactivatingOfferId(null);
    }
  }

  function copyExpiredOffer(offer: MerchantOffer) {
    copyExpiredOfferToLocalDraft(offer);
    router.push("/deals/new");
  }

  const storeName = humanTextOrFallback(
    state.store?.nameAr ?? state.profile?.store?.nameAr,
    "",
  );
  const dashboardTitle = storeName ? (
    <>
      <span className="dashboard-title-wide">لوحة إدارة متجر {storeName}</span>
      <span className="dashboard-title-narrow">لوحة إدارة المتجر</span>
      <span className="dashboard-store-name">{storeName}</span>
    </>
  ) : (
    "لوحة إدارة المتجر"
  );

  return (
    <MerchantLayout
      title={dashboardTitle}
      eyebrow="إدارة العروض اليومية في Affario"
    >
      {isLoading ? (
        <section className="card">
          <p className="helper">جاري تحميل البيانات...</p>
        </section>
      ) : error && state.offers.length === 0 ? (
        <section className="card">
          <p className="error-message">{error}</p>
          <button
            className="secondary-button"
            type="button"
            onClick={loadDashboard}
          >
            إعادة المحاولة
          </button>
        </section>
      ) : (
        <div className="grid">
          {error ? <p className="error-message">{error}</p> : null}
          {success ? <p className="success-note">{success}</p> : null}
          <QuickActions
            canMutate={isOwner}
            counts={offerCounts}
            activeFilter={activeFilter}
            offerSort={offerSort}
            onFilterChange={setActiveFilter}
            onSortChange={setOfferSort}
          />
          <ActionNeededSummary
            items={actionNeededItems}
            onSelect={(filter) => setActiveFilter(filter)}
          />
          <OffersList
            sectionRef={offersSectionRef}
            allOffersCount={state.offers.length}
            offerGroups={offerGroups}
            openGroups={openGroups}
            activeFilter={activeFilter}
            offerSort={offerSort}
            listFeedback={listFeedback}
            branchDetails={branchDetails}
            canMutate={isOwner}
            confirmOfferId={confirmOfferId}
            submittingOfferId={submittingOfferId}
            deletingOfferId={deletingOfferId}
            confirmPauseOfferId={confirmPauseOfferId}
            pauseReason={pauseReason}
            pausingOfferId={pausingOfferId}
            confirmReactivateOfferId={confirmReactivateOfferId}
            reactivatingOfferId={reactivatingOfferId}
            guardrailOfferId={guardrailOfferId}
            onToggleGroup={toggleGroup}
            onAskSubmit={handleAskSubmit}
            onCancelSubmit={() => setConfirmOfferId(null)}
            onConfirmSubmit={submitOfferForReview}
            onDeleteDraft={deleteDraftOffer}
            onAskPause={askPauseOffer}
            onCancelPause={() => {
              setConfirmPauseOfferId(null);
              setPauseReason(null);
            }}
            onConfirmPause={pauseOffer}
            onPauseReasonChange={setPauseReason}
            onAskReactivate={askReactivateOffer}
            onCancelReactivate={() => setConfirmReactivateOfferId(null)}
            onConfirmReactivate={reactivateOffer}
            onCopyExpired={copyExpiredOffer}
          />
          <StoreSummary profile={state.profile} store={state.store} />
          <CustomerReports />
          <VisitCounter />
          <StorePerformance performance={state.performance} />
          <BranchesList
            branches={state.branches}
            references={state.references}
          />
          <button
            className="back-to-top-button"
            type="button"
            title="العودة للأعلى"
            aria-label="العودة للأعلى"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          >
            ↑ العودة للأعلى
          </button>
        </div>
      )}
    </MerchantLayout>
  );
}

function QuickActions({
  canMutate,
  counts,
  activeFilter,
  offerSort,
  onFilterChange,
  onSortChange,
}: {
  canMutate: boolean;
  counts: Record<OfferFilter, number>;
  activeFilter: OfferFilter;
  offerSort: OfferSort;
  onFilterChange: (filter: OfferFilter) => void;
  onSortChange: (sort: OfferSort) => void;
}) {
  const filters: Array<{ key: OfferFilter; label: string; count: number }> = [
    { key: "all", label: "الكل", count: counts.all },
    { key: "draft", label: "مسودة", count: counts.draft },
    { key: "pending", label: "بانتظار المراجعة", count: counts.pending },
    { key: "rejected", label: "مرفوض", count: counts.rejected },
    { key: "scheduled", label: "مجدول للنشر", count: counts.scheduled },
    { key: "active", label: "نشط", count: counts.active },
    { key: "paused", label: "متوقف مؤقتاً", count: counts.paused },
    { key: "expired", label: "منتهي", count: counts.expired },
  ];

  return (
    <section className="card operational-card offers-toolbar-card">
      <div className="offers-toolbar-header">
        <div>
          <h2>إدارة العروض</h2>
          <p className="helper">
            اختر حالة لمراجعة العروض أو أضف عرضاً جديداً.
          </p>
        </div>
        {canMutate ? (
          <Link
            className="primary-link add-offer-action add-offer-primary-slot"
            href="/deals/new"
          >
            + إضافة عرض
          </Link>
        ) : null}
      </div>
      <div className="quick-action-layout filters-only-row">
        <div className="status-filter-row">
          {filters.map((filter) => (
            <button
              className={`secondary-button filter-button status-filter-${filter.key} ${activeFilter === filter.key ? "active-filter" : ""}`}
              type="button"
              key={filter.key}
              onClick={() => onFilterChange(filter.key)}
            >
              <span>{filter.label}</span>
              <span
                className="filter-count"
                aria-label={`عدد العروض: ${filter.count}`}
              >
                {filter.count}
              </span>
            </button>
          ))}
        </div>
        <label className="sort-control" htmlFor="offer-sort">
          <span>ترتيب العروض</span>
          <select
            id="offer-sort"
            name="offerSort"
            value={offerSort}
            onChange={(event) => onSortChange(event.target.value as OfferSort)}
          >
            <option value="updated_desc">آخر تعديل</option>
            <option value="created_desc">الأحدث إنشاءً</option>
            <option value="end_asc">تاريخ النهاية الأقرب</option>
            <option value="end_desc">تاريخ النهاية الأبعد</option>
          </select>
        </label>
      </div>
    </section>
  );
}

function ActionNeededSummary({
  items,
  onSelect,
}: {
  items: ActionNeededItem[];
  onSelect: (filter: ActionNeededItem["key"]) => void;
}) {
  if (items.length === 0) {
    return null;
  }

  return (
    <section
      className="card compact-summary action-needed-summary"
      aria-label="إجراءات تحتاج انتباهك"
    >
      <h2>إجراءات تحتاج انتباهك</h2>
      <div className="attention-list">
        {items.map((item) => (
          <article className="attention-item action-needed-item" key={item.key}>
            <div className="action-needed-content">
              <strong>{item.label}</strong>
              <p className="muted">{item.detail}</p>
            </div>
            <button
              className="secondary-button compact-action"
              type="button"
              onClick={() => onSelect(item.key)}
            >
              عرض العروض
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}

function OffersList({
  sectionRef,
  allOffersCount,
  offerGroups,
  openGroups,
  activeFilter,
  offerSort,
  listFeedback,
  branchDetails,
  canMutate,
  confirmOfferId,
  submittingOfferId,
  deletingOfferId,
  confirmPauseOfferId,
  pauseReason,
  pausingOfferId,
  confirmReactivateOfferId,
  reactivatingOfferId,
  guardrailOfferId,
  onToggleGroup,
  onAskSubmit,
  onCancelSubmit,
  onConfirmSubmit,
  onDeleteDraft,
  onAskPause,
  onCancelPause,
  onConfirmPause,
  onPauseReasonChange,
  onAskReactivate,
  onCancelReactivate,
  onConfirmReactivate,
  onCopyExpired,
}: {
  sectionRef: RefObject<HTMLElement | null>;
  allOffersCount: number;
  offerGroups: OfferGroup[];
  openGroups: Record<OfferGroupKey, boolean>;
  activeFilter: OfferFilter;
  offerSort: OfferSort;
  listFeedback: string;
  branchDetails: Map<string, { name: string; status: string | null | undefined }>;
  canMutate: boolean;
  confirmOfferId: string | null;
  submittingOfferId: string | null;
  deletingOfferId: string | null;
  confirmPauseOfferId: string | null;
  pauseReason: PauseReason | null;
  pausingOfferId: string | null;
  confirmReactivateOfferId: string | null;
  reactivatingOfferId: string | null;
  guardrailOfferId: string | null;
  onToggleGroup: (groupKey: OfferGroupKey) => void;
  onAskSubmit: (offerId: string) => void;
  onCancelSubmit: () => void;
  onConfirmSubmit: (offerId: string) => void;
  onDeleteDraft: (offerId: string) => void;
  onAskPause: (offerId: string) => void;
  onCancelPause: () => void;
  onConfirmPause: (offerId: string, reason: PauseReason) => void;
  onPauseReasonChange: (reason: PauseReason | null) => void;
  onAskReactivate: (offerId: string) => void;
  onCancelReactivate: () => void;
  onConfirmReactivate: (offerId: string) => void;
  onCopyExpired: (offer: MerchantOffer) => void;
}) {
  const visibleCount = offerGroups.reduce(
    (sum, group) => sum + group.offers.length,
    0,
  );

  return (
    <section className="card offers-board" id="offers-section" ref={sectionRef}>
      <div className="status-row section-heading">
        <div>
          <h2>{offerFilterTitle(activeFilter)}</h2>
          <p className="helper">
            {offerFilterHelper(activeFilter, visibleCount, allOffersCount)}{" "}
            الترتيب الحالي: {offerSortLabel(offerSort)}.
          </p>
        </div>
      </div>
      {listFeedback ? (
        <p className="success-note inline-list-feedback">{listFeedback}</p>
      ) : null}
      {visibleCount === 0 ? (
        <p className="helper">لا توجد عروض ضمن هذا الفلتر حالياً</p>
      ) : (
        <div className="offer-groups">
          {offerGroups.map((group) => {
            const isOpen = openGroups[group.key] ?? activeFilter !== "all";
            return (
              <section
                className={`offer-group offer-group-${group.key}`}
                key={group.key}
              >
                <button
                  className="offer-group-header"
                  type="button"
                  onClick={() => onToggleGroup(group.key)}
                  aria-expanded={isOpen}
                >
                  <span className="group-chevron" aria-hidden="true">
                    {isOpen ? "⌃" : "⌄"}
                  </span>
                  <span>
                    <strong>{group.title}</strong>
                    <small>{group.helper}</small>
                  </span>
                  <span className="badge neutral group-count-badge">
                    {group.offers.length}
                  </span>
                </button>
                {isOpen ? (
                  <div className="offers-stack rich-offers-stack">
                    {group.offers.map((offer, index) => (
                      <OfferCard
                        key={offer.id ?? offer.title ?? index}
                        offer={offer}
                        branchDetail={
                          offer.branchId
                            ? branchDetails.get(offer.branchId)
                            : undefined
                        }
                        canMutate={canMutate}
                        isConfirming={confirmOfferId === offer.id}
                        isSubmitting={submittingOfferId === offer.id}
                        isDeleting={deletingOfferId === offer.id}
                        isPauseConfirming={confirmPauseOfferId === offer.id}
                        pauseReason={pauseReason}
                        isPausing={pausingOfferId === offer.id}
                        isReactivateConfirming={
                          confirmReactivateOfferId === offer.id
                        }
                        isReactivating={reactivatingOfferId === offer.id}
                        guardrailMessage={
                          guardrailOfferId === offer.id
                            ? "لا يمكن إرسال العرض المرفوض مباشرة للمراجعة. يرجى تعديل العرض وحفظه كمسودة أولاً."
                            : ""
                        }
                        onAskSubmit={onAskSubmit}
                        onCancelSubmit={onCancelSubmit}
                        onConfirmSubmit={onConfirmSubmit}
                        onDeleteDraft={onDeleteDraft}
                        onAskPause={onAskPause}
                        onCancelPause={onCancelPause}
                        onConfirmPause={onConfirmPause}
                        onPauseReasonChange={onPauseReasonChange}
                        onAskReactivate={onAskReactivate}
                        onCancelReactivate={onCancelReactivate}
                        onConfirmReactivate={onConfirmReactivate}
                        onCopyExpired={onCopyExpired}
                      />
                    ))}
                  </div>
                ) : null}
              </section>
            );
          })}
        </div>
      )}
    </section>
  );
}

function OfferCard({
  offer,
  branchDetail,
  canMutate,
  isConfirming,
  isSubmitting,
  isDeleting,
  isPauseConfirming,
  pauseReason,
  isPausing,
  isReactivateConfirming,
  isReactivating,
  guardrailMessage,
  onAskSubmit,
  onCancelSubmit,
  onConfirmSubmit,
  onDeleteDraft,
  onAskPause,
  onCancelPause,
  onConfirmPause,
  onPauseReasonChange,
  onAskReactivate,
  onCancelReactivate,
  onConfirmReactivate,
  onCopyExpired,
}: {
  offer: MerchantOffer;
  branchDetail?: { name: string; status: string | null | undefined };
  canMutate: boolean;
  isConfirming: boolean;
  isSubmitting: boolean;
  isDeleting: boolean;
  isPauseConfirming: boolean;
  pauseReason: PauseReason | null;
  isPausing: boolean;
  isReactivateConfirming: boolean;
  isReactivating: boolean;
  guardrailMessage: string;
  onAskSubmit: (offerId: string) => void;
  onCancelSubmit: () => void;
  onConfirmSubmit: (offerId: string) => void;
  onDeleteDraft: (offerId: string) => void;
  onAskPause: (offerId: string) => void;
  onCancelPause: () => void;
  onConfirmPause: (offerId: string, reason: PauseReason) => void;
  onPauseReasonChange: (reason: PauseReason | null) => void;
  onAskReactivate: (offerId: string) => void;
  onCancelReactivate: () => void;
  onConfirmReactivate: (offerId: string) => void;
  onCopyExpired: (offer: MerchantOffer) => void;
}) {
  const imageUrl = resolveImageUrl(offer.imageUrl);
  const readiness = offerReadiness(offer);
  const statusDisplay = merchantOfferStatusDisplay(offer);
  const pausedHasChanges = offer.pausedHasChanges === true;
  const allowSubmit =
    canMutate &&
    (isSubmittableOffer(offer.status) || pausedHasChanges) &&
    Boolean(offer.id);
  const allowEdit =
    canMutate && isEditableOffer(offer.status) && Boolean(offer.id);
  const allowDelete = canMutate && isDeletableOffer(offer) && Boolean(offer.id);
  const allowCopyAsNew = canMutate && normalizeOfferStatus(offer) === "expired";
  const allowPause = canMutate && offer.status === "active" && Boolean(offer.id);
  const allowReactivate =
    canMutate &&
    isReactivatableOffer(offer) &&
    !pausedHasChanges &&
    offer.canReactivate === true &&
    Boolean(offer.id);
  const rejectionReason = rejectionReasonText(offer);
  const isRejected = offer.status === "rejected";
  const scopeText =
    offer.scope === "branch" || offer.branchId
      ? "على مستوى الفرع"
      : "على مستوى المتجر";
  const resolvedBranchName = humanTextOrFallback(
    offer.branch?.name || offer.branch?.address || branchDetail?.name,
    offer.branchId ? "فرع محدد" : "كل الفروع",
  );

  return (
    <article className="offer-card rich-offer-card">
      <div className="offer-thumb">
        {imageUrl ? (
          <img src={imageUrl} alt={offer.title || "صورة العرض"} />
        ) : (
          <span>بدون صورة</span>
        )}
      </div>
      <div className="offer-content">
        <div className="offer-card-main rich-offer-main">
          <div>
            <strong>
              {humanTextOrFallback(offer.title, "عرض بدون عنوان")}
            </strong>
            <p className="muted">{discountSummary(offer)}</p>
          </div>
          <OfferStatusBadge display={statusDisplay} />
        </div>

        {!isRejected ? (
          <div className="offer-meta-grid">
            <Meta label="الفئة" value={categorySummary(offer)} />
            <Meta label="النطاق" value={scopeText} />
            <Meta
              label="الفرع"
              value={
                offer.branchId
                  ? `${resolvedBranchName} · ${branchDetail?.status === "active" ? "نشط" : "غير نشط"}`
                  : resolvedBranchName
              }
            />
            <Meta
              label="التواريخ"
              value={dateRange(offer.startDate, offer.endDate)}
            />
          </div>
        ) : (
          <p className="muted compact-rejected-meta">
            {dateRange(offer.startDate, offer.endDate)}
          </p>
        )}

        {isEditableOffer(offer.status) ? (
          <div className="readiness-panel">
            <div className="readiness-heading">
              <span>{readiness.label}</span>
            </div>
            {readiness.requiredMissing.length > 0 ? (
              <p className="missing-line">
                ينقص: {readiness.requiredMissing.join("، ")}
              </p>
            ) : null}
            {readiness.recommendedMissing.length > 0 ? (
              <p className="recommended-line">
                اختياري: {readiness.recommendedMissing.join("، ")}
              </p>
            ) : null}
          </div>
        ) : null}

        {!isRejected ? <OfferStatusNotice display={statusDisplay} /> : null}

        {offer.status === "paused" &&
        !pausedHasChanges &&
        offer.canReactivate === false ? (
          <p className="error-message action-guardrail-message">
            {humanTextOrFallback(
              offer.reactivationBlockReason,
              "لا يمكن إعادة تنشيط العرض حالياً. راجع بيانات العرض ثم أرسله للمراجعة.",
            )}
          </p>
        ) : null}

        {isRejected ? (
          <RejectionNotice reason={rejectionReason} compact />
        ) : null}

        {guardrailMessage ? (
          <p className="error-message action-guardrail-message">
            {guardrailMessage}
          </p>
        ) : null}

        {isConfirming ? (
          <div className="confirm-box">
            <strong>هل تريد إرسال هذا العرض للمراجعة؟</strong>
            <p className="muted">
              بعد الإرسال قد لا تتمكن من تعديله حتى تتم مراجعته.
            </p>
            <div className="actions-row">
              <button
                className="secondary-button compact-action"
                type="button"
                onClick={onCancelSubmit}
              >
                إلغاء
              </button>
              <button
                className="primary-button compact-action"
                type="button"
                onClick={() => offer.id && onConfirmSubmit(offer.id)}
                disabled={isSubmitting}
              >
                {isSubmitting ? "جاري الإرسال..." : "إرسال للمراجعة"}
              </button>
            </div>
          </div>
        ) : null}

        {isPauseConfirming ? (
          <div className="confirm-box">
            <strong>هل تريد إيقاف هذا العرض مؤقتاً؟</strong>
            <p className="muted">
              سيختفي العرض من قوائم العروض والبحث أثناء فترة الإيقاف.
            </p>
            <p className="muted">
              سيظهر سبب الإيقاف للمستخدم إذا فتح هذا العرض مباشرة، أو كان قد شاهده أو حفظه سابقًا.
            </p>
            <label className="field-label" htmlFor={`pause-reason-${offer.id}`}>
              سبب الإيقاف المؤقت
            </label>
            <select
              id={`pause-reason-${offer.id}`}
              value={pauseReason ?? ""}
              onChange={(event) => {
                const selected = pauseReasonOptions.find(
                  (option) => option.value === event.target.value,
                );
                onPauseReasonChange(selected?.value ?? null);
              }}
              disabled={isPausing}
            >
              <option value="">اختر سبباً</option>
              {pauseReasonOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {pauseReason ? (
              <div className="readiness-panel">
                <strong>ما سيظهر للمستخدم</strong>
                <p className="muted">هذا العرض غير متاح حاليًا</p>
                <p className="muted">{pauseReasonPublicMessage(pauseReason)}</p>
              </div>
            ) : null}
            <div className="actions-row">
              <button
                className="secondary-button compact-action"
                type="button"
                onClick={onCancelPause}
                disabled={isPausing}
              >
                إلغاء
              </button>
              <button
                className="danger-button compact-action"
                type="button"
                onClick={() =>
                  offer.id &&
                  pauseReason &&
                  onConfirmPause(offer.id, pauseReason)
                }
                disabled={isPausing || pauseReason === null}
              >
                {isPausing ? "جارٍ الإيقاف..." : "إيقاف العرض مؤقتاً"}
              </button>
            </div>
          </div>
        ) : null}

        {isReactivateConfirming ? (
          <div className="confirm-box">
            <strong>هل تريد إعادة تنشيط هذا العرض؟</strong>
            <p className="muted">
              سيظهر العرض للمستخدمين فقط إذا كانت تواريخه وبيانات نشره ما زالت صالحة.
            </p>
            <div className="actions-row">
              <button
                className="secondary-button compact-action"
                type="button"
                onClick={onCancelReactivate}
                disabled={isReactivating}
              >
                إلغاء
              </button>
              <button
                className="primary-button compact-action"
                type="button"
                onClick={() => offer.id && onConfirmReactivate(offer.id)}
                disabled={isReactivating}
              >
                {isReactivating ? "جارٍ إعادة التنشيط..." : "إعادة تنشيط العرض"}
              </button>
            </div>
          </div>
        ) : null}

        <div className="offer-actions">
          {allowEdit && offer.id ? (
            <Link
              className="secondary-button compact-action"
              href={`/deals/${offer.id}/edit`}
            >
              تعديل العرض
            </Link>
          ) : null}
          {allowSubmit && !isConfirming ? (
            <button
              className="primary-button compact-action"
              type="button"
              onClick={() => offer.id && onAskSubmit(offer.id)}
            >
              إرسال للمراجعة
            </button>
          ) : null}
          {allowDelete && offer.id ? (
            <button
              className="danger-button compact-action"
              type="button"
              onClick={() => onDeleteDraft(offer.id as string)}
              disabled={isDeleting}
            >
              {isDeleting ? "جاري الحذف..." : "حذف"}
            </button>
          ) : null}
          {allowPause && !isPauseConfirming && offer.id ? (
            <button
              className="danger-button compact-action"
              type="button"
              onClick={() => onAskPause(offer.id as string)}
              disabled={isPausing}
            >
              إيقاف العرض مؤقتاً
            </button>
          ) : null}
          {allowReactivate && !isReactivateConfirming && offer.id ? (
            <button
              className="primary-button compact-action"
              type="button"
              onClick={() => onAskReactivate(offer.id as string)}
              disabled={isReactivating}
            >
              إعادة تنشيط العرض
            </button>
          ) : null}
          {allowCopyAsNew ? (
            <button
              className="secondary-button compact-action"
              type="button"
              onClick={() => onCopyExpired(offer)}
            >
              نسخ كعرض جديد
            </button>
          ) : null}
        </div>
      </div>
    </article>
  );
}

function mapExpiredOfferToDraftCopy(offer: MerchantOffer): CopiedOfferDraft {
  return {
    title: offer.title ?? "",
    description: offer.description ?? "",
    categoryId: offer.categoryId ?? "",
    subcategoryId: offer.subcategoryId ?? "",
    branchId: offer.branchId ?? "",
    discountType: isDiscountTypeValue(offer.discountType)
      ? offer.discountType
      : "",
    discountValue:
      offer.discountValue === null || offer.discountValue === undefined
        ? ""
        : String(offer.discountValue),
    displayDiscountLabel: offer.displayDiscountLabel ?? "",
    priceBefore:
      offer.priceBefore === null || offer.priceBefore === undefined
        ? ""
        : String(offer.priceBefore),
    priceAfter:
      offer.priceAfter === null || offer.priceAfter === undefined
        ? ""
        : String(offer.priceAfter),
    startDate: "",
    endDate: "",
    terms: offer.terms ?? "",
    availabilityNote: offer.availabilityNote ?? "",
    imageId: offer.imageId ?? "",
    imageUrl: offer.imageUrl ?? "",
    copyCreatedAt: new Date().toISOString(),
  };
}

function copyExpiredOfferToLocalDraft(offer: MerchantOffer) {
  try {
    window.localStorage.setItem(
      "affario_merchant_offer_copy",
      JSON.stringify(mapExpiredOfferToDraftCopy(offer)),
    );
  } catch {
    // Copy is a convenience path; the new form remains usable if storage is unavailable.
  }
}

function RejectionNotice({
  reason,
  compact = false,
}: {
  reason: string;
  compact?: boolean;
}) {
  return (
    <section className={`rejection-notice ${compact ? "compact" : ""}`}>
      <strong>سبب الرفض</strong>
      <p>{reason}</p>
      <small>يرجى تعديل العرض حسب الملاحظة ثم إرساله للمراجعة مرة أخرى.</small>
    </section>
  );
}

function OfferStatusBadge({
  display,
}: {
  display: ReturnType<typeof merchantOfferStatusDisplay>;
}) {
  return <span className={`badge ${display.tone}`}>{display.label}</span>;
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

function StoreSummary({
  profile,
  store,
}: {
  profile: MerchantProfile | null;
  store: MerchantStore | null;
}) {
  const resolvedStore = store ?? profile?.store ?? null;

  return (
    <section className="card compact-summary">
      <div className="status-row">
        <div>
          <h2>{humanTextOrFallback(resolvedStore?.nameAr, "بيانات المتجر")}</h2>
          <p className="helper">
            {humanTextOrFallback(profile?.name || profile?.email, "ملف التاجر")}
          </p>
        </div>
        <LocalStatusBadge
          status={resolvedStore?.status ?? profile?.status ?? ""}
        />
      </div>

      <div className="details-grid compact-details">
        <Detail label="دور المستخدم" value={statusLabel(profile?.role)} />
        <Detail label="الهاتف" value={resolvedStore?.phone || profile?.phone} />
        <Detail
          label="عدد الفروع"
          value={formatCount(resolvedStore?.branchCount)}
        />
      </div>
    </section>
  );
}

function BranchesList({
  branches,
  references,
}: {
  branches: MerchantBranch[];
  references: IntakeReference;
}) {
  const orderedBranches = sortBranchesForDisplay(branches);
  const activeBranches = orderedBranches.filter(
    (branch) => branch.status === "active",
  );
  const inactiveCount = orderedBranches.length - activeBranches.length;
  const cityName = (id?: string | null) =>
    references.cities.find((city) => city.id === id)?.nameAr || "غير محدد";
  const areaName = (id?: string | null) =>
    id
      ? references.areas.find((area) => area.id === id)?.nameAr || "غير محدد"
      : "غير محدد";
  return (
    <section className="card">
      <h2>الفروع</h2>
      <p className="helper">الفروع النشطة أولاً، مرتبة حسب آخر تعديل.</p>
      {activeBranches.length === 0 ? (
        <p className="helper">لا توجد فروع حالياً</p>
      ) : (
        <div className="attention-list dashboard-branch-list">
          {activeBranches.map((branch, index) => (
            <article
              className="branch-card"
              key={branch.id ?? branch.name ?? index}
            >
              <div>
                <strong>
                  {humanTextOrFallback(branch.name, "فرع بدون اسم")}
                </strong>
                <p className="muted">
                  {cityName(branch.cityId)} · {areaName(branch.areaId)}
                </p>
                <p className="muted">{humanTextOrFallback(branch.address)}</p>
                {branch.phone || branch.whatsapp ? (
                  <p className="muted ltr-value">
                    {branch.phone || branch.whatsapp}
                  </p>
                ) : null}
              </div>
              <LocalStatusBadge status="active" />
            </article>
          ))}
        </div>
      )}
      {inactiveCount > 0 ? (
        <div className="status-row compact-summary">
          <p className="helper">
            لديك {inactiveCount} فروع غير نشطة. يمكنك تنظيمها أو إعادة تفعيلها
            من صفحة بيانات المتجر.
          </p>
          <Link
            className="secondary-button compact-action"
            href="/store-profile"
          >
            إدارة الفروع
          </Link>
        </div>
      ) : null}
    </section>
  );
}

function StorePerformance({
  performance,
}: {
  performance: MerchantPerformance | null;
}) {
  return (
    <section className="card compact-summary">
      <div className="status-row">
        <div>
          <h2>أداء المتجر</h2>
          <p className="helper">إجمالي التفاعلات الناجحة مع صفحات التفاصيل.</p>
        </div>
        <Link href="/analytics" className="secondary-button">
          التقرير الكامل
        </Link>
      </div>
      {performance ? (
        <div className="details-grid compact-details">
          <Detail
            label="فتح العروض"
            value={formatCount(performance.offerDetailsOpens)}
          />
          <Detail
            label="فتح المتجر"
            value={formatCount(performance.storeDetailsOpens)}
          />
          <Detail
            label="طلبات الاتجاه"
            value={formatCount(performance.directionsClicks)}
          />
        </div>
      ) : (
        <p className="helper">لا تتوفر مؤشرات الأداء حالياً.</p>
      )}
    </section>
  );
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

function Detail({ label, value }: { label: string; value?: string | null }) {
  const isContactValue =
    label.includes("الهاتف") ||
    label.includes("واتساب") ||
    label.includes("البريد");
  return (
    <div className="detail-item">
      <span className="muted">{label}</span>
      <strong className={isContactValue ? "ltr-value" : undefined}>
        {humanTextOrFallback(value)}
      </strong>
    </div>
  );
}

function isDiscountTypeValue(
  value?: string | null,
): value is Exclude<CopiedOfferDraft["discountType"], ""> {
  return (
    value === "percentage" || value === "fixed_amount" || value === "price_drop"
  );
}

function Meta({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="offer-meta-item">
      <span>{label}</span>
      <strong>{humanTextOrFallback(value)}</strong>
    </div>
  );
}

function LocalStatusBadge({ status }: { status: string }) {
  const tone =
    status === "active" || status === "approved"
      ? "success"
      : status === "rejected"
        ? "danger"
        : ["pending_review", "pending", "draft"].includes(status)
          ? "warning"
          : "neutral";

  return <span className={`badge ${tone}`}>{statusLabel(status)}</span>;
}

function statusLabel(status?: string | null): string {
  const labels: Record<string, string> = {
    active: "نشط",
    approved: "معتمد",
    inactive: "غير نشط",
    draft: "مسودة",
    pending: "بانتظار المراجعة",
    pending_review: "بانتظار المراجعة",
    paused: "متوقف",
    expired: "منتهي",
    rejected: "مرفوض",
    merchant_owner: "مالك المتجر",
    merchant_staff: "موظف متجر",
    owner: "مالك المتجر",
    staff: "موظف متجر",
  };
  return status ? (labels[status] ?? status) : "غير محدد";
}

function isEditableOffer(status?: string | null): boolean {
  return (
    status === "draft" ||
    status === "rejected" ||
    status === "needs_edit" ||
    status === "paused"
  );
}

function isSubmittableOffer(status?: string | null): boolean {
  return status === "draft" || status === "needs_edit";
}


function rejectionReasonText(offer: MerchantOffer): string {
  return humanTextOrFallback(
    offer.merchantVisibleReviewNote || offer.rejectionReason,
    "لم يتم تسجيل سبب الرفض.",
  );
}

function countOffers(offers: MerchantOffer[]) {
  return offers.reduce(
    (counts, offer) => {
      counts.all += 1;
      const key = offerDisplayGroupKey(offer);
      if (key === "draft") counts.draft += 1;
      if (key === "pending") counts.pending += 1;
      if (key === "rejected") counts.rejected += 1;
      if (key === "scheduled") counts.scheduled += 1;
      if (key === "active") counts.active += 1;
      if (key === "paused") counts.paused += 1;
      if (key === "expired") counts.expired += 1;
      return counts;
    },
    {
      all: 0,
      draft: 0,
      pending: 0,
      rejected: 0,
      scheduled: 0,
      active: 0,
      paused: 0,
      expired: 0,
    },
  );
}

function buildActionNeededItems(offers: MerchantOffer[]): ActionNeededItem[] {
  const drafts = offers.filter(
    (offer) => offerDisplayGroupKey(offer) === "draft",
  ).length;
  const rejected = offers.filter(
    (offer) => offerDisplayGroupKey(offer) === "rejected",
  ).length;
  const endingSoon = offers.filter(isActiveOfferEndingSoon).length;
  const items: ActionNeededItem[] = [];

  if (drafts > 0) {
    items.push({
      key: "draft",
      label: `${drafts} ${drafts === 1 ? "مسودة بانتظار الإرسال" : "مسودات بانتظار الإرسال"}`,
      detail: "راجع البيانات المطلوبة ثم أرسل العرض للمراجعة.",
    });
  }
  if (rejected > 0) {
    items.push({
      key: "rejected",
      label: `${rejected} ${rejected === 1 ? "عرض مرفوض يحتاج تعديلاً" : "عروض مرفوضة تحتاج تعديلاً"}`,
      detail: "راجع ملاحظة Affario وعدل العرض قبل إعادة إرساله.",
    });
  }
  if (endingSoon > 0) {
    items.push({
      key: "active",
      label: `${endingSoon} ${endingSoon === 1 ? "عرض نشط ينتهي قريباً" : "عروض نشطة تنتهي قريباً"}`,
      detail: "راجع تواريخ الانتهاء الحالية للعروض النشطة.",
    });
  }
  return items;
}

function isActiveOfferEndingSoon(offer: MerchantOffer): boolean {
  if (offerDisplayGroupKey(offer) !== "active") return false;
  const endDate = parseOfferDate(offer.endDate, true);
  if (!endDate) return false;
  const now = new Date();
  const daysUntilEnd = Math.floor(
    (endDate.getTime() - now.getTime()) / (24 * 60 * 60 * 1000),
  );
  return daysUntilEnd >= 0 && daysUntilEnd <= 2;
}

function isReactivatableOffer(offer: MerchantOffer): boolean {
  if (offer.status !== "paused") return false;
  const startDate = parseOfferDate(offer.startDate);
  const endDate = parseOfferDate(offer.endDate, true);
  const now = new Date();
  return Boolean(
    startDate &&
      endDate &&
      startDate.getTime() <= now.getTime() &&
      endDate.getTime() >= now.getTime(),
  );
}

function filterOffers(
  offers: MerchantOffer[],
  filter: OfferFilter,
): MerchantOffer[] {
  if (filter === "all") return offers;
  return offers.filter((offer) =>
    filterMatchesDisplayGroup(offerDisplayGroupKey(offer), filter),
  );
}

function sortOffers(offers: MerchantOffer[], sort: OfferSort): MerchantOffer[] {
  return [...offers].sort((first, second) => {
    if (sort === "created_desc") {
      return timeValue(second.createdAt) - timeValue(first.createdAt);
    }
    if (sort === "end_asc") {
      return (
        timeValue(first.endDate, Number.MAX_SAFE_INTEGER) -
        timeValue(second.endDate, Number.MAX_SAFE_INTEGER)
      );
    }
    if (sort === "end_desc") {
      return timeValue(second.endDate) - timeValue(first.endDate);
    }
    return (
      timeValue(second.updatedAt || second.createdAt) -
      timeValue(first.updatedAt || first.createdAt)
    );
  });
}

function offerSortLabel(sort: OfferSort): string {
  const labels: Record<OfferSort, string> = {
    updated_desc: "آخر تعديل",
    created_desc: "الأحدث إنشاءً",
    end_asc: "تاريخ النهاية الأقرب",
    end_desc: "تاريخ النهاية الأبعد",
  };
  return labels[sort];
}

function timeValue(value?: string | null, fallback = 0): number {
  if (!value) return fallback;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed.getTime();
}

function buildOfferGroups(
  offers: MerchantOffer[],
  filter: OfferFilter,
): OfferGroup[] {
  const groups = groupDefinitions(filter).map((definition) => ({
    ...definition,
    offers: offers.filter(
      (offer) => offerDisplayGroupKey(offer) === definition.key,
    ),
  }));
  return groups.filter((group) => group.offers.length > 0);
}

function groupDefinitions(
  filter: OfferFilter,
): Array<Omit<OfferGroup, "offers">> {
  const definitions: Array<Omit<OfferGroup, "offers">> = [
    { key: "draft", title: "المسودات", helper: "عروض قابلة للتعديل والإرسال" },
    {
      key: "pending",
      title: "بانتظار المراجعة",
      helper: "عروض أرسلت إلى Affario",
    },
    {
      key: "rejected",
      title: "المرفوضة",
      helper: "عروض يمكن تعديلها أو حذفها",
    },
    {
      key: "scheduled",
      title: "مجدولة للنشر",
      helper: "عروض معتمدة ستظهر عند تاريخ البداية",
    },
    { key: "active", title: "النشطة", helper: "عروض ظاهرة حالياً للمستخدمين" },
    {
      key: "paused",
      title: "المتوقفة مؤقتاً",
      helper: "عروض أوقفها المتجر مؤقتاً ولا تظهر للمستخدمين",
    },
    { key: "expired", title: "المنتهية", helper: "عروض خرجت من فترة العرض" },
    {
      key: "approved",
      title: "المعتمدة",
      helper: "عروض معتمدة بدون حالة نشر واضحة",
    },
    {
      key: "other",
      title: "عروض أخرى",
      helper: "حالات غير مصنفة ضمن المجموعات الأساسية",
    },
  ];

  if (filter === "all") return definitions;
  const key = filterToGroupKey(filter);
  return definitions.filter((definition) => definition.key === key);
}

function filterToGroupKey(filter: OfferFilter): OfferGroupKey {
  if (filter === "draft") return "draft";
  if (filter === "pending") return "pending";
  if (filter === "rejected") return "rejected";
  if (filter === "scheduled") return "scheduled";
  if (filter === "active") return "active";
  if (filter === "paused") return "paused";
  if (filter === "expired") return "expired";
  return "other";
}

function offerDisplayGroupKey(offer: MerchantOffer): OfferGroupKey {
  const status = normalizeOfferStatus(offer);
  if (status === "expired") return "expired";
  if (status === "draft" || status === "needs_edit") return "draft";
  if (status === "pending_review" || status === "pending") return "pending";
  if (status === "rejected") return "rejected";
  if (status === "approved" || status === "scheduled") return "scheduled";
  if (status === "active" || status === "published") return "active";
  if (status === "paused") return "paused";
  return "other";
}

function normalizeOfferStatus(offer: MerchantOffer): string {
  const status = (offer.status || "").toLowerCase();
  const endDate = parseOfferDate(offer.endDate, true);
  const startDate = parseOfferDate(offer.startDate);
  const now = new Date();
  if (
    ["draft", "needs_edit", "pending_review", "pending", "rejected"].includes(
      status,
    )
  )
    return status;
  if (
    status === "expired" ||
    ((status === "active" || status === "published") &&
      endDate &&
      endDate.getTime() < now.getTime())
  )
    return "expired";
  if (
    (status === "active" || status === "published") &&
    startDate &&
    startDate.getTime() > now.getTime()
  )
    return "scheduled";
  if (status === "approved") return "approved";
  if (status === "active" || status === "published") return status;
  return status || "other";
}

function parseOfferDate(
  value?: string | null,
  endOfDayDate = false,
): Date | null {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  if (endOfDayDate && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    parsed.setHours(23, 59, 59, 999);
  }
  return parsed;
}

function filterMatchesDisplayGroup(
  groupKey: OfferGroupKey,
  filter: OfferFilter,
): boolean {
  return groupKey === filter;
}

function offerFilterTitle(filter: OfferFilter): string {
  const titles: Record<OfferFilter, string> = {
    all: "كل العروض",
    draft: "العروض المسودة",
    pending: "بانتظار المراجعة",
    rejected: "العروض المرفوضة",
    scheduled: "العروض المجدولة للنشر",
    active: "العروض النشطة",
    paused: "العروض المتوقفة مؤقتاً",
    expired: "العروض المنتهية",
  };
  return titles[filter];
}

function offerFilterHelper(
  filter: OfferFilter,
  visibleCount: number,
  allCount: number,
): string {
  if (filter === "all") {
    return `تظهر ${visibleCount} من ${allCount} عروض.`;
  }
  return `تظهر ${visibleCount} عروض ضمن هذا الفلتر.`;
}

function offerReadiness(offer: MerchantOffer) {
  const requiredMissing: string[] = [];
  const recommendedMissing: string[] = [];
  const discountValue = Number(offer.discountValue);

  if (!offer.title?.trim()) requiredMissing.push("عنوان العرض");
  if (offer.discountType === "price_drop") {
    const before = Number(offer.priceBefore);
    const after = Number(offer.priceAfter);
    if (
      offer.priceBefore === null ||
      offer.priceBefore === undefined ||
      !Number.isFinite(before)
    ) {
      requiredMissing.push("السعر قبل الخصم");
    }
    if (
      offer.priceAfter === null ||
      offer.priceAfter === undefined ||
      !Number.isFinite(after)
    ) {
      requiredMissing.push("السعر بعد الخصم");
    }
    if (Number.isFinite(before) && Number.isFinite(after) && after >= before) {
      requiredMissing.push("السعر بعد الخصم أقل من السعر قبل الخصم");
    }
  } else if (
    offer.discountValue === null ||
    offer.discountValue === undefined ||
    !Number.isFinite(discountValue)
  ) {
    requiredMissing.push("قيمة الخصم");
  } else if (
    offer.discountType === "percentage" &&
    (discountValue < 1 || discountValue > 90)
  ) {
    requiredMissing.push("نسبة خصم بين 1 و 90");
  } else if (offer.discountType === "fixed_amount" && discountValue < 1) {
    requiredMissing.push("قيمة الخصم أكبر من صفر");
  }
  if (!offer.startDate) requiredMissing.push("تاريخ البداية");
  if (!offer.endDate) requiredMissing.push("تاريخ النهاية");
  if (
    offer.startDate &&
    offer.endDate &&
    new Date(offer.endDate) < new Date(offer.startDate)
  ) {
    requiredMissing.push("ترتيب التواريخ");
  }
  if (offer.endDate && endOfDay(offer.endDate).getTime() < Date.now()) {
    requiredMissing.push("تاريخ نهاية جديد");
  }
  if (!offer.categoryId) requiredMissing.push("ربط العرض بالمتجر");

  if (!offer.description?.trim()) recommendedMissing.push("وصف العرض");
  if (!offer.terms?.trim()) recommendedMissing.push("الشروط");
  if (!offer.imageUrl && !offer.imageId) recommendedMissing.push("صورة العرض");
  if (!offer.availabilityNote?.trim()) recommendedMissing.push("ملاحظة التوفر");

  const label =
    requiredMissing.length > 0
      ? "مسودة - ينقصها بيانات مطلوبة"
      : "مسودة - جاهزة للإرسال";
  return { label, requiredMissing, recommendedMissing };
}

function isDeletableOffer(offer: MerchantOffer): boolean {
  const status = normalizeOfferStatus(offer);
  return status === "draft" || status === "rejected" || status === "expired";
}

function endOfDay(value: string): Date {
  const date = new Date(value);
  date.setHours(23, 59, 59, 999);
  return date;
}

function defaultOpenStateForGroups(
  filter: OfferFilter,
  groups: OfferGroup[],
): Record<OfferGroupKey, boolean> {
  const openState = { ...defaultOpenGroups };

  if (filter !== "all") {
    const groupKey = filterToGroupKey(filter);
    return {
      ...openState,
      [groupKey]: true,
    };
  }

  const nonEmptyKeys = groups.map((group) => group.key);
  if (nonEmptyKeys.includes("paused")) {
    openState.paused = true;
  }
  if (
    !nonEmptyKeys.includes("draft") &&
    !nonEmptyKeys.includes("rejected") &&
    nonEmptyKeys[0]
  ) {
    openState[nonEmptyKeys[0]] = true;
  }

  return openState;
}

function branchDetailMap(
  branches: MerchantBranch[],
): Map<string, { name: string; status: string | null | undefined }> {
  return new Map(
    branches
      .filter((branch): branch is MerchantBranch & { id: string } =>
        Boolean(branch.id),
      )
      .map((branch) => [
        branch.id,
        {
          name: humanTextOrFallback(branch.name || branch.address, "فرع محدد"),
          status: branch.status,
        },
      ]),
  );
}

function pauseReasonPublicMessage(reason: PauseReason): string {
  switch (reason) {
    case "OUT_OF_STOCK":
      return "نفدت الكمية مؤقتًا، وقد يعود العرض لاحقًا.";
    case "TEMPORARILY_UNAVAILABLE":
      return "هذا العرض غير متاح مؤقتًا.";
    case "UPDATING_OFFER":
      return "قد تتغير تفاصيل هذا العرض أو يعود لاحقًا.";
    case "BACK_SOON":
      return "سيعود هذا العرض قريبًا.";
    case "PAUSED_BY_STORE":
      return "تم إيقاف هذا العرض مؤقتًا من قبل المتجر.";
  }
}

function categorySummary(offer: MerchantOffer): string {
  const nestedCategory = nestedName(offer, "category");
  const nestedSubcategory = nestedName(offer, "subcategory");
  if (nestedCategory && nestedSubcategory) {
    return `${nestedCategory} / ${nestedSubcategory}`;
  }
  if (nestedCategory) return nestedCategory;
  if (nestedSubcategory) return nestedSubcategory;
  if (offer.subcategoryId) return "فئة فرعية محددة";
  if (offer.categoryId) return "فئة محددة";
  return "غير محدد";
}

function nestedName(
  offer: MerchantOffer,
  key: "category" | "subcategory",
): string {
  const value = (
    offer as MerchantOffer & {
      category?: { nameAr?: string | null; slug?: string | null } | null;
      subcategory?: { nameAr?: string | null; slug?: string | null } | null;
    }
  )[key];
  return humanTextOrFallback(value?.nameAr || value?.slug, "");
}

function discountSummary(offer: MerchantOffer): string {
  if (offer.discountType === "price_drop") {
    if (
      offer.priceBefore !== null &&
      offer.priceBefore !== undefined &&
      offer.priceAfter !== null &&
      offer.priceAfter !== undefined
    ) {
      return `من ${offer.priceBefore} إلى ${offer.priceAfter}`;
    }
    if (offer.priceBefore === null || offer.priceBefore === undefined)
      return "ينقص: السعر قبل الخصم";
    return "ينقص: السعر بعد الخصم";
  }
  if (offer.discountType === "percentage") {
    if (offer.displayDiscountLabel) return offer.displayDiscountLabel;
    return offer.discountValue === null || offer.discountValue === undefined
      ? "ينقص: نسبة الخصم"
      : `نسبة الخصم ${offer.discountValue}%`;
  }
  if (offer.discountType === "fixed_amount") {
    return offer.discountValue === null || offer.discountValue === undefined
      ? "ينقص: قيمة الخصم"
      : `قيمة الخصم ${offer.discountValue}`;
  }
  if (offer.displayDiscountLabel) return offer.displayDiscountLabel;
  if (offer.discountValue === null || offer.discountValue === undefined)
    return "خصم غير محدد";
  return String(offer.discountValue);
}

function compactHuman(values: Array<string | null | undefined>): string {
  const text = values
    .map((value) => humanTextOrFallback(value, ""))
    .filter(Boolean)
    .join(" - ");
  return text || "غير متوفر";
}

function humanTextOrFallback(
  value?: string | null,
  fallback = "غير متوفر",
): string {
  const text = value?.trim();
  if (!text || isUuidLike(text)) {
    return fallback;
  }
  return text;
}

function isUuidLike(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

function dateRange(start?: string | null, end?: string | null): string {
  if (!start && !end) {
    return "";
  }
  const startText = shortDate(start);
  const endText = shortDate(end);
  if (startText && endText) {
    return `${startText} - ${endText}`;
  }
  return startText || endText;
}

function shortDate(value?: string | null): string {
  if (!value) {
    return "";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return humanTextOrFallback(value, "");
  }
  return new Intl.DateTimeFormat("ar-LY", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

function formatCount(value?: number | null): string {
  return typeof value === "number" ? String(value) : "";
}

function submitErrorMessage(caught: unknown): string {
  if (caught instanceof MerchantApiError) {
    return caught.message;
  }
  return "تعذر إرسال العرض للمراجعة، حاول لاحقاً";
}
