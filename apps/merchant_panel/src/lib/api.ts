"use client";

export const apiBaseUrl =
  process.env.NEXT_PUBLIC_AFFARIO_API_BASE_URL ||
  process.env.AFFARIO_API_BASE_URL ||
  "http://localhost:3000";

/**
 * Tokens live in httpOnly cookies managed by /api/session and /api/proxy
 * (see lib/server/backend-session.ts). The browser only keeps this marker to
 * know a session exists; it is not a credential.
 */
export const COOKIE_SESSION = "cookie-session";
const PANEL_HEADERS = { "x-affario-panel": "1" } as const;

type ApiEnvelope<T> = {
  success?: boolean;
  data?: T;
  requestId?: string;
  message?: string;
  error?: { message?: string };
};

export class MerchantApiError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
    public readonly requestId?: string,
  ) {
    super(message);
    this.name = "MerchantApiError";
  }
}

export type AuthTokens = {
  accessToken: string;
  refreshToken?: string;
};

export type MerchantProfile = {
  id?: string;
  email?: string | null;
  phone?: string | null;
  name?: string | null;
  status?: string | null;
  role?: string | null;
  storeRole?: string | null;
  permissions?: string[];
  store?: MerchantStore | null;
};

export type MerchantStore = {
  id?: string;
  nameAr?: string | null;
  normalizedName?: string | null;
  categoryId?: string | null;
  description?: string | null;
  cityId?: string | null;
  areaId?: string | null;
  address?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  openingHours?: string | null;
  status?: string | null;
  isFeatured?: boolean | null;
  branchCount?: number | null;
  logoImageId?: string | null;
  coverImageId?: string | null;
  logoImageUrl?: string | null;
  logoThumbnailUrl?: string | null;
  coverImageUrl?: string | null;
  coverCardImageUrl?: string | null;
};

export type StoreProfilePayload = Pick<
  MerchantStore,
  "nameAr" | "description" | "address" | "phone" | "whatsapp" | "openingHours"
>;

export type MerchantBranch = {
  id?: string;
  name?: string | null;
  cityId?: string | null;
  areaId?: string | null;
  address?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  openingHours?: string | null;
  status?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
};

export type BranchPayload = {
  name: string;
  cityId?: string;
  areaId?: string | null;
  address: string;
  phone?: string;
  whatsapp?: string;
  latitude?: number;
  longitude?: number;
};

export type MerchantOffer = {
  id?: string;
  title?: string | null;
  description?: string | null;
  status?: string | null;
  categoryId?: string | null;
  subcategoryId?: string | null;
  branchId?: string | null;
  scope?: string | null;
  discountType?: string | null;
  discountValue?: number | null;
  displayDiscountLabel?: string | null;
  priceBefore?: number | null;
  priceAfter?: number | null;
  startDate?: string | null;
  endDate?: string | null;
  terms?: string | null;
  availabilityNote?: string | null;
  pauseReason?: string | null;
  pausedAt?: string | null;
  pausedHasChanges?: boolean | null;
  canReactivate?: boolean | null;
  reactivationBlockReason?: string | null;
  rejectionReason?: string | null;
  merchantVisibleReviewNote?: string | null;
  imageId?: string | null;
  imageUrl?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  category?: { nameAr?: string | null; slug?: string | null } | null;
  subcategory?: { nameAr?: string | null; slug?: string | null } | null;
  branch?: { name?: string | null; address?: string | null } | null;
};

export const pauseReasonOptions = [
  { value: "OUT_OF_STOCK", label: "نفدت الكمية مؤقتاً" },
  { value: "TEMPORARILY_UNAVAILABLE", label: "غير متاح مؤقتاً" },
  { value: "UPDATING_OFFER", label: "يتم تحديث العرض" },
  { value: "BACK_SOON", label: "سيعود العرض قريباً" },
  { value: "PAUSED_BY_STORE", label: "إيقاف مؤقت من المتجر" },
] as const;

export type PauseReason = (typeof pauseReasonOptions)[number]["value"];

export type MerchantOfferStatusDisplay = {
  label: string;
  tone: "success" | "warning" | "danger" | "neutral";
  helper: string;
};

export type MerchantPerformance = {
  offerDetailsOpens: number;
  storeDetailsOpens: number;
  directionsClicks: number;
};

export type ReportMetrics = {
  impressions: number;
  offerOpens: number;
  storeOpens: number;
  directions: number;
  whatsapp: number;
  calls: number;
  shares: number;
  saves: number;
  newFollowers: number;
  reportedVisits: number;
};

export type ReportOffer = {
  id: string;
  title: string;
  status: string;
  startDate: string;
  endDate: string;
  impressions: number;
  opens: number;
  directions: number;
  contacts: number;
  saves: number;
};

export type ReportPeriodDays = 7 | 30 | 90;

export type MerchantReport = {
  period: { days: ReportPeriodDays; from: string; to: string };
  current: ReportMetrics;
  previous: ReportMetrics;
  followersTotal: number;
  offers: ReportOffer[];
  bestOfferId: string | null;
  activity: { byWeekday: number[]; byHour: number[] };
  category: {
    name: string;
    storesCompared: number;
    averageOpens: number;
    averageDirections: number;
    yourOpens: number;
    yourDirections: number;
  } | null;
  unmetSearches: Array<{ query: string; count: number }>;
};

export type MerchantOfferReport = {
  offerId: string;
  offerTitle: string;
  total: number;
  byReason: Record<string, number>;
  latestNote: string | null;
};

export type VisitCount = { todayCount: number; undone?: boolean };

export function merchantOfferStatusDisplay(
  offer: MerchantOffer,
): MerchantOfferStatusDisplay {
  const status = offer.status ?? "";
  if (status === "draft") {
    return {
      label: "مسودة",
      tone: "warning",
      helper:
        "يمكنك تعديل العرض وحفظه كمسودة أو إرساله للمراجعة عند اكتمال البيانات المطلوبة.",
    };
  }
  if (status === "pending_review" || status === "pending") {
    return {
      label: "قيد المراجعة",
      tone: "warning",
      helper: "لا يمكن تعديل العرض أثناء المراجعة.",
    };
  }
  if (status === "needs_edit") {
    return {
      label: "يحتاج تعديل",
      tone: "warning",
      helper: "راجع ملاحظة Affario، ثم عدل العرض وأرسله للمراجعة مرة أخرى.",
    };
  }
  if (status === "rejected") {
    return {
      label: "مرفوض",
      tone: "danger",
      helper: "راجع ملاحظة Affario ثم عدل العرض أو انسخه كعرض جديد.",
    };
  }
  if (status === "paused") {
    return {
      label: "متوقف مؤقتاً",
      tone: "neutral",
      helper: "تم إيقاف هذا العرض مؤقتاً ولن يظهر للمستخدمين.",
    };
  }
  if (status === "expired") {
    return expiredOfferDisplay();
  }
  if (status === "approved" || status === "active" || status === "published") {
    return approvedOfferDisplay(offer);
  }
  return {
    label: "تمت الموافقة",
    tone: "neutral",
    helper: "تمت الموافقة على العرض من Affario.",
  };
}

function approvedOfferDisplay(
  offer: MerchantOffer,
): MerchantOfferStatusDisplay {
  const now = new Date();
  const startDate = parseOfferDate(offer.startDate);
  const endDate = parseOfferDate(offer.endDate, true);

  if (endDate && endDate.getTime() < now.getTime()) {
    return expiredOfferDisplay();
  }
  if (startDate && startDate.getTime() > now.getTime()) {
    return {
      label: "تمت الموافقة",
      tone: "warning",
      helper: "تمت الموافقة على العرض وسيظهر للمستخدمين عند تاريخ البداية.",
    };
  }
  if (
    startDate &&
    endDate &&
    startDate.getTime() <= now.getTime() &&
    endDate.getTime() >= now.getTime()
  ) {
    return {
      label: "تم النشر",
      tone: "success",
      helper: "العرض منشور حالياً للمستخدمين ضمن فترة العرض.",
    };
  }
  return {
    label: "تمت الموافقة",
    tone: "success",
    helper: "تمت الموافقة على العرض من Affario.",
  };
}

function expiredOfferDisplay(): MerchantOfferStatusDisplay {
  return {
    label: "منتهي",
    tone: "neutral",
    helper:
      "انتهى هذا العرض. يمكنك نسخه كعرض جديد وتحديث التواريخ ثم إرساله للمراجعة.",
  };
}

function parseOfferDate(value?: string | null, endOfDay = false): Date | null {
  if (!value) {
    return null;
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  if (endOfDay && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    parsed.setHours(23, 59, 59, 999);
  }
  return parsed;
}

export type MediaUploadResponse = {
  id: string;
  purpose?: string | null;
  mimeType?: string | null;
  sizeBytes?: number | null;
  imageUrl?: string | null;
  createdAt?: string | null;
};

export type Category = {
  id: string;
  nameAr?: string | null;
  slug?: string | null;
  icon?: string | null;
  sortOrder?: number | null;
  isActive?: boolean | null;
};

export type IntakeReference = {
  categories: Category[];
  cities: Array<{ id: string; nameAr?: string | null }>;
  areas: Array<{ id: string; cityId?: string | null; nameAr?: string | null }>;
};

export type MerchantPilotSubmission = {
  id: string;
  type: "store" | "offer";
  title?: string | null;
  status?: string | null;
  publicNote?: string | null;
  imageUrl?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
};

export type Subcategory = {
  id: string;
  categoryId: string;
  nameAr?: string | null;
  slug?: string | null;
  sortOrder?: number | null;
  isActive?: boolean | null;
};

export type OfferPayload = {
  title: string;
  description?: string;
  categoryId: string;
  subcategoryId?: string;
  branchId?: string | null;
  scope?: "store" | "branch";
  discountType?: "percentage" | "fixed_amount" | "price_drop";
  discountValue?: number | null;
  displayDiscountLabel?: string | null;
  priceBefore?: number | null;
  priceAfter?: number | null;
  startDate: string;
  endDate: string;
  terms?: string;
  availabilityNote?: string;
};

async function request<T>(
  path: string,
  options: RequestInit & { token?: string } = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  headers.set("x-affario-panel", "1");
  // `token` is ignored: the proxy attaches the real token from the cookie.
  const { token: _token, ...init } = options;

  let response: Response;
  try {
    response = await fetch(`/api/proxy${path}`, {
      ...init,
      headers,
      credentials: "same-origin",
    });
  } catch {
    throw new MerchantApiError(ar("networkError"));
  }

  const envelope = (await readEnvelope<T>(response)) as ApiEnvelope<T>;
  if (!response.ok || envelope.success === false) {
    const message =
      response.status === 401
        ? ar("unauthorized")
        : response.status === 403
          ? ar("forbidden")
          : envelope.error?.message || envelope.message
            ? String(envelope.error?.message || envelope.message)
            : response.status === 400 || response.status === 409
              ? ar("invalidStatus")
              : ar("networkError");

    throw new MerchantApiError(message, response.status, envelope.requestId);
  }

  return envelope.data as T;
}

async function readEnvelope<T>(response: Response): Promise<ApiEnvelope<T>> {
  try {
    return (await response.json()) as ApiEnvelope<T>;
  } catch {
    return {};
  }
}

async function uploadRequest<T>(
  path: string,
  body: FormData,
  token: string,
): Promise<T> {
  void token; // the proxy attaches the real token from the cookie
  const headers = new Headers(PANEL_HEADERS);

  let response: Response;
  try {
    response = await fetch(`/api/proxy${path}`, {
      method: "POST",
      headers,
      body,
      credentials: "same-origin",
    });
  } catch {
    throw new MerchantApiError(ar("networkError"));
  }

  const envelope = (await readEnvelope<T>(response)) as ApiEnvelope<T>;
  if (!response.ok || envelope.success === false) {
    const message =
      response.status === 401
        ? ar("unauthorized")
        : response.status === 403
          ? ar("forbidden")
          : envelope.error?.message || envelope.message
            ? String(envelope.error?.message || envelope.message)
            : response.status === 400 || response.status === 409
              ? ar("invalidStatus")
              : ar("networkError");

    throw new MerchantApiError(message, response.status, envelope.requestId);
  }

  return envelope.data as T;
}

export const merchantApi = {
  async login(identifier: string, password: string): Promise<AuthTokens> {
    let response: Response;
    try {
      response = await fetch("/api/session", {
        method: "POST",
        headers: { ...PANEL_HEADERS, "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ identifier, password }),
      });
    } catch {
      throw new MerchantApiError(ar("networkError"));
    }
    if (!response.ok) {
      const envelope = await readEnvelope<unknown>(response);
      throw new MerchantApiError(
        response.status === 401 ? ar("unauthorized") : ar("networkError"),
        response.status,
        envelope.requestId,
      );
    }
    return { accessToken: COOKIE_SESSION };
  },

  me(token: string) {
    return request<MerchantProfile>("/merchant/me", { token });
  },

  store(token: string) {
    return request<MerchantStore>("/merchant/store", { token });
  },

  performance(token: string) {
    return request<MerchantPerformance>("/merchant/performance", { token });
  },

  report(token: string, days: ReportPeriodDays) {
    return request<MerchantReport>(`/merchant/report?days=${days}`, { token });
  },

  offerReports(token: string) {
    return request<MerchantOfferReport[]>("/merchant/offer-reports", { token });
  },

  todayVisits(token: string) {
    return request<VisitCount>("/merchant/visits/today", { token });
  },

  recordVisit(token: string, offerId?: string) {
    return request<VisitCount>("/merchant/visits", {
      method: "POST",
      token,
      body: JSON.stringify(offerId ? { offerId } : {}),
    });
  },

  undoVisit(token: string) {
    return request<VisitCount>("/merchant/visits/undo", { method: "POST", token });
  },

  branches(token: string) {
    return request<MerchantBranch[]>("/merchant/branches", { token });
  },

  createBranch(token: string, payload: BranchPayload) {
    return request<MerchantBranch>("/merchant/branches", {
      method: "POST",
      token,
      body: JSON.stringify(payload),
    });
  },

  updateBranch(token: string, id: string, payload: Partial<BranchPayload>) {
    return request<MerchantBranch>(
      `/merchant/branches/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        token,
        body: JSON.stringify(payload),
      },
    );
  },

  deactivateBranch(token: string, id: string) {
    return request<MerchantBranch>(
      `/merchant/branches/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
        token,
      },
    );
  },

  activateBranch(token: string, id: string) {
    return request<MerchantBranch>(
      `/merchant/branches/${encodeURIComponent(id)}/activate`,
      {
        method: "PATCH",
        token,
      },
    );
  },

  offers(token: string) {
    return request<MerchantOffer[]>("/merchant/offers", { token });
  },

  offer(token: string, id: string) {
    return request<MerchantOffer>(
      `/merchant/offers/${encodeURIComponent(id)}`,
      { token },
    );
  },

  createOffer(token: string, payload: OfferPayload) {
    return request<MerchantOffer>("/merchant/offers", {
      method: "POST",
      token,
      body: JSON.stringify(payload),
    });
  },

  updateOffer(token: string, id: string, payload: Partial<OfferPayload>) {
    return request<MerchantOffer>(
      `/merchant/offers/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        token,
        body: JSON.stringify(payload),
      },
    );
  },

  submitOffer(token: string, id: string) {
    return request<MerchantOffer>(
      `/merchant/offers/${encodeURIComponent(id)}/submit`,
      {
        method: "PATCH",
        token,
      },
    );
  },

  pauseOffer(token: string, id: string, reason: PauseReason) {
    return request<MerchantOffer>(
      `/merchant/offers/${encodeURIComponent(id)}/status`,
      {
        method: "PATCH",
        token,
        body: JSON.stringify({ status: "paused", reason }),
      },
    );
  },

  reactivateOffer(token: string, id: string) {
    return request<MerchantOffer>(
      `/merchant/offers/${encodeURIComponent(id)}/status`,
      {
        method: "PATCH",
        token,
        body: JSON.stringify({ status: "active" }),
      },
    );
  },

  updateStore(token: string, payload: StoreProfilePayload) {
    return request<MerchantStore>("/merchant/store", {
      method: "PATCH",
      token,
      body: JSON.stringify(payload),
    });
  },

  uploadStoreImage(
    token: string,
    file: File,
    purpose: "store_logo" | "store_cover",
  ) {
    const form = new FormData();
    form.append("purpose", purpose);
    form.append("file", file);
    return uploadRequest<MediaUploadResponse>("/media/uploads", form, token);
  },

  updateStoreMedia(
    token: string,
    payload: { logoImageId?: string | null; coverImageId?: string | null },
  ) {
    return request<MerchantStore>("/merchant/store/media", {
      method: "PATCH",
      token,
      body: JSON.stringify(payload),
    });
  },

  processStoreImage(
    token: string,
    payload: {
      sourceMediaId: string;
      purpose: "store_logo" | "store_cover";
      crop?: { x: number; y: number; width: number; height: number };
    },
  ) {
    return request<MerchantStore>("/merchant/store/media/process", {
      method: "POST",
      token,
      body: JSON.stringify(payload),
    });
  },

  deleteDraftOffer(token: string, id: string) {
    return request<{ id: string; status: string }>(
      `/merchant/offers/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
        token,
      },
    );
  },

  uploadOfferImage(token: string, file: File) {
    const form = new FormData();
    form.append("purpose", "offer_image");
    form.append("file", file);
    return uploadRequest<MediaUploadResponse>("/media/uploads", form, token);
  },

  attachOfferImage(token: string, offerId: string, imageId: string) {
    return request<MerchantOffer>(
      `/merchant/offers/${encodeURIComponent(offerId)}/media`,
      {
        method: "PATCH",
        token,
        body: JSON.stringify({ imageId }),
      },
    );
  },

  categories() {
    return request<Category[]>("/categories");
  },

  intakeReferences() {
    return request<IntakeReference>("/pilot-intake/references");
  },

  submitStoreIntake(payload: Record<string, unknown>) {
    return request<{ id: string; status: string; message?: string }>(
      "/pilot-intake/store-submissions",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    );
  },

  merchantSubmissions(token: string) {
    return request<MerchantPilotSubmission[]>("/pilot-merchant/submissions", {
      token,
    });
  },

  submitMerchantStoreIntake(token: string, payload: Record<string, unknown>) {
    return request<{ id: string; status: string; message?: string }>(
      "/pilot-merchant/store-submissions",
      {
        method: "POST",
        token,
        body: JSON.stringify(payload),
      },
    );
  },

  submitMerchantOfferIntake(token: string, payload: Record<string, unknown>) {
    return request<{ id: string; status: string; message?: string }>(
      "/pilot-merchant/offer-submissions",
      {
        method: "POST",
        token,
        body: JSON.stringify(payload),
      },
    );
  },

  submitOfferIntake(payload: Record<string, unknown>) {
    return request<{ id: string; status: string; message?: string }>(
      "/pilot-intake/offer-submissions",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    );
  },

  subcategories(categoryId: string) {
    return request<Subcategory[]>(
      `/categories/${encodeURIComponent(categoryId)}/subcategories`,
    );
  },

  async logout(_token?: string): Promise<void> {
    // Revokes the backend session and clears the httpOnly cookies.
    await fetch("/api/session", {
      method: "DELETE",
      headers: PANEL_HEADERS,
      credentials: "same-origin",
    });
  },
};

export function ar(
  key: "networkError" | "unauthorized" | "forbidden" | "invalidStatus",
): string {
  const values = {
    networkError: "تعذر تحميل البيانات، حاول لاحقاً",
    unauthorized: "انتهت الجلسة، يرجى تسجيل الدخول من جديد",
    forbidden: "ليس لديك صلاحية لتنفيذ هذا الإجراء",
    invalidStatus: "لا يمكن إرسال هذا العرض بحالته الحالية",
  };
  return values[key];
}

export function resolveImageUrl(imageUrl?: string | null): string | null {
  const value = imageUrl?.trim();
  if (!value) {
    return null;
  }
  if (value.startsWith("http://") || value.startsWith("https://")) {
    return value;
  }
  if (value.startsWith("/")) {
    return `${apiBaseUrl}${value}`;
  }
  return value;
}
