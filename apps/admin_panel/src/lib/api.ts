"use client";

export const apiBaseUrl =
  process.env.NEXT_PUBLIC_AFFARIO_API_BASE_URL ||
  process.env.AFFARIO_API_BASE_URL ||
  "http://localhost:3000";

const sessionKey = "affario_admin_session";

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

export class AdminApiError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
    public readonly requestId?: string,
  ) {
    super(message);
    this.name = "AdminApiError";
  }
}

export type AdminSession = {
  accessToken: string;
  refreshToken?: string;
};

export type AuthTokens = {
  accessToken: string;
  refreshToken?: string;
};

export type AdminUserProfile = {
  id?: string;
  type?: string;
  email?: string | null;
  phone?: string | null;
  name?: string | null;
  role?: string | null;
  permissions?: string[];
};

export type AdminRoleOption = { name: string; displayName: string };

export type ManagedAdmin = {
  id: string;
  email: string;
  name: string;
  role: AdminRoleOption | null;
  status: string;
  lastLoginAt?: string | null;
  createdAt: string;
};

export type AuditLogEntry = {
  id: string;
  createdAt: string;
  action: string;
  role: string;
  entityType: string;
  entityId?: string | null;
  oldValue?: Record<string, unknown> | null;
  newValue?: Record<string, unknown> | null;
  reason?: string | null;
  ipAddress?: string | null;
  admin?: { id: string; email?: string; name?: string } | null;
};

export type PaginatedResult<T> = {
  items: T[];
  pagination?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
};

export type OpsReference = {
  categories: Array<{ id: string; nameAr?: string | null; slug?: string | null; sortOrder?: number | null }>;
  cities: Array<{ id: string; nameAr?: string | null }>;
  areas: Array<{ id: string; cityId?: string | null; nameAr?: string | null }>;
};

export type OpsStore = {
  id: string;
  nameAr?: string | null;
  categoryId?: string | null;
  cityId?: string | null;
  areaId?: string | null;
  address?: string | null;
  description?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  status?: string | null;
  category?: { nameAr?: string | null } | null;
  city?: { nameAr?: string | null } | null;
  area?: { nameAr?: string | null } | null;
};

export type OpsOffer = {
  id: string;
  storeId?: string | null;
  title?: string | null;
  description?: string | null;
  discountValue?: number | string | null;
  displayDiscountLabel?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  terms?: string | null;
  status?: string | null;
  store?: { nameAr?: string | null } | null;
  category?: { nameAr?: string | null } | null;
};

export type OpsSubmission = {
  id: string;
  type: "store" | "offer";
  title?: string | null;
  contact?: string | null;
  status?: string | null;
  createdAt?: string | null;
  internalNotes?: string | null;
  publicNote?: string | null;
  imageUrl?: string | null;
  storeName?: string | null;
  requestCount?: number | null;
  categoryId?: string | null; cityId?: string | null; areaId?: string | null; address?: string | null;
  phone?: string | null; whatsapp?: string | null; contactPersonName?: string | null; branchCount?: number | null;
  instagramUrl?: string | null; facebookUrl?: string | null; googleMapsUrl?: string | null; updatedAt?: string | null;
  latestSubmission?: { source?: string | null; createdAt?: string | null; submitterName?: string | null; submitterPhone?: string | null; notes?: string | null } | null;
  startDate?: string | null;
  endDate?: string | null;
};

export type AdminAnalytics = {
  summary: {
    offerImpressions: number;
    offerDetailsOpens: number;
    storeDetailsOpens: number;
    directionsClicks: number;
  };
  stores: Array<{
    storeId: string;
    storeName: string;
    offerImpressions: number;
    offerDetailsOpens: number;
    storeDetailsOpens: number;
    directionsClicks: number;
  }>;
  zeroResultSearches: Array<{
    query: string;
    scope: "GENERAL" | "OFFERS" | "STORES";
    count: number;
  }>;
};

export type MediaUploadResponse = {
  id: string;
  purpose?: string | null;
  mimeType?: string | null;
  sizeBytes?: number | null;
  imageUrl?: string | null;
};

export type AdminOfferReview = {
  id: string;
  status?: string | null;
  title?: string | null;
  description?: string | null;
  store?: { id?: string; nameAr?: string | null; status?: string | null } | null;
  branch?: { id?: string; name?: string | null; cityId?: string | null; status?: string | null } | null;
  category?: { id?: string; nameAr?: string | null; slug?: string | null; status?: string | null } | null;
  subcategory?: { id?: string; nameAr?: string | null; slug?: string | null; status?: string | null } | null;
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
  rejectionReason?: string | null;
  merchantVisibleReviewNote?: string | null;
  imageId?: string | null;
  imageUrl?: string | null;
  submittedAt?: string | null;
  reviewedAt?: string | null;
  reviewedBy?: { id?: string; name?: string | null; email?: string | null } | null;
  reviewNotes?: Array<{
    id?: string;
    note?: string | null;
    reason?: string | null;
    isVisibleToMerchant?: boolean | null;
    createdAt?: string | null;
  }>;
};

export type OfferReportStatus = "open" | "resolved" | "dismissed";

export type OfferReportGroup = {
  offerId: string;
  offerTitle: string;
  offerStatus: string;
  offerEndDate: string;
  storeId: string;
  storeName: string;
  total: number;
  byReason: Record<string, number>;
  latestNotes: Array<{ reason: string; notes: string; createdAt: string }>;
  firstReportedAt: string;
  lastReportedAt: string;
};

export type OfferReportsResult = { groups: OfferReportGroup[]; openTotal: number };

async function request<T>(
  path: string,
  options: RequestInit & { token?: string } = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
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
    throw new AdminApiError(ar("networkError"));
  }

  const envelope = await readEnvelope<T>(response);
  if (!response.ok || envelope.success === false) {
    throw new AdminApiError(errorMessage(response.status), response.status, envelope.requestId);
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

function errorMessage(status: number): string {
  if (status === 401) {
    return ar("unauthorized");
  }
  if (status === 403) {
    return ar("forbidden");
  }
  if (status === 400 || status === 409) {
    return ar("invalidStatus");
  }
  return ar("networkError");
}

export const adminApi = {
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
      throw new AdminApiError(ar("networkError"));
    }
    if (!response.ok) {
      const envelope = await readEnvelope<unknown>(response);
      throw new AdminApiError(errorMessage(response.status), response.status, envelope.requestId);
    }
    return { accessToken: COOKIE_SESSION };
  },

  me(token: string) {
    return request<AdminUserProfile>("/auth/me", { token });
  },

  adminUsers(token: string) {
    return request<ManagedAdmin[]>("/admin/admin-users", { token });
  },

  adminRoles(token: string) {
    return request<AdminRoleOption[]>("/admin/admin-users/roles", { token });
  },

  createAdminUser(token: string, payload: { email: string; name: string; roleName: string }) {
    return request<{ admin: ManagedAdmin; temporaryPassword: string }>("/admin/admin-users", {
      method: "POST",
      token,
      body: JSON.stringify(payload),
    });
  },

  updateAdminUser(
    token: string,
    id: string,
    payload: { name?: string; roleName?: string; status?: "active" | "disabled" },
  ) {
    return request<ManagedAdmin>(`/admin/admin-users/${encodeURIComponent(id)}`, {
      method: "PATCH",
      token,
      body: JSON.stringify(payload),
    });
  },

  resetAdminPassword(token: string, id: string) {
    return request<{ temporaryPassword: string }>(
      `/admin/admin-users/${encodeURIComponent(id)}/reset-password`,
      { method: "POST", token },
    );
  },

  changeOwnPassword(token: string, currentPassword: string, newPassword: string) {
    return request<{ changed: boolean }>("/admin/me/password", {
      method: "POST",
      token,
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },

  auditLogs(
    token: string,
    filters: { action?: string; entityType?: string; page?: number } = {},
  ) {
    const params = new URLSearchParams();
    if (filters.action) params.set("action", filters.action);
    if (filters.entityType) params.set("entityType", filters.entityType);
    params.set("page", String(filters.page ?? 1));
    return request<PaginatedResult<AuditLogEntry>>(`/admin/audit-logs?${params}`, { token });
  },

  offerReports(token: string, status: OfferReportStatus = "open") {
    return request<OfferReportsResult>(`/admin/offer-reports?status=${status}`, { token });
  },

  closeOfferReports(token: string, offerId: string, outcome: "resolved" | "dismissed") {
    return request<{ closed: number }>(`/admin/offer-reports/offers/${encodeURIComponent(offerId)}`, {
      method: "PATCH",
      token,
      body: JSON.stringify({ outcome }),
    });
  },

  pauseOffer(token: string, id: string, reason: string) {
    return request<AdminOfferReview>(`/admin/offers/${encodeURIComponent(id)}/pause`, {
      method: "PATCH",
      token,
      body: JSON.stringify({ reason }),
    });
  },

  reviewQueue(token: string) {
    return request<PaginatedResult<AdminOfferReview>>(
      "/admin/offers/review-queue?status=pending_review&limit=50",
      { token },
    );
  },

  offerDetail(token: string, id: string) {
    return request<AdminOfferReview>(`/admin/offers/${encodeURIComponent(id)}`, { token });
  },

  approveOffer(token: string, id: string) {
    return request<AdminOfferReview>(`/admin/offers/${encodeURIComponent(id)}/approve`, {
      method: "PATCH",
      token,
    });
  },

  rejectOffer(token: string, id: string, reason: string) {
    return request<AdminOfferReview>(`/admin/offers/${encodeURIComponent(id)}/reject`, {
      method: "PATCH",
      token,
      body: JSON.stringify({ reason }),
    });
  },

  opsDashboard(token: string) {
    return request<{ stores: number; activeOffers: number; pendingSubmissions: number }>(
      "/pilot-ops/dashboard",
      { token },
    );
  },

  opsAnalytics(token: string) {
    return request<AdminAnalytics>("/pilot-ops/analytics", { token });
  },

  opsReferences(token: string) {
    return request<OpsReference>("/pilot-ops/references", { token });
  },

  updateCategoryOrder(token: string, id: string, sortOrder: number) {
    return request<{ id: string; sortOrder: number }>(
      `/pilot-ops/categories/${encodeURIComponent(id)}/order`,
      { method: "PATCH", token, body: JSON.stringify({ sortOrder }) },
    );
  },

  moveCategory(token: string, id: string, direction: "up" | "down") {
    return request<Array<{ id: string; nameAr: string; sortOrder: number }>>(`/pilot-ops/categories/${encodeURIComponent(id)}/move`, { method: "PATCH", token, body: JSON.stringify({ direction }) });
  },

  opsStores(token: string) {
    return request<OpsStore[]>("/pilot-ops/stores", { token });
  },

  createOpsStore(token: string, payload: Record<string, unknown>) {
    return request<OpsStore>("/pilot-ops/stores", {
      method: "POST",
      token,
      body: JSON.stringify(payload),
    });
  },

  updateOpsStore(token: string, id: string, payload: Record<string, unknown>) {
    return request<OpsStore>(`/pilot-ops/stores/${encodeURIComponent(id)}`, {
      method: "PATCH",
      token,
      body: JSON.stringify(payload),
    });
  },

  opsOffers(token: string) {
    return request<OpsOffer[]>("/pilot-ops/offers", { token });
  },

  createOpsOffer(token: string, payload: Record<string, unknown>) {
    return request<OpsOffer>("/pilot-ops/offers", {
      method: "POST",
      token,
      body: JSON.stringify(payload),
    });
  },

  uploadOfferImage(token: string, file: File) {
    const form = new FormData();
    form.append("purpose", "offer_image");
    form.append("file", file);
    return request<MediaUploadResponse>("/media/uploads", {
      method: "POST",
      token,
      body: form,
    });
  },

  updateOpsOffer(token: string, id: string, payload: Record<string, unknown>) {
    return request<OpsOffer>(`/pilot-ops/offers/${encodeURIComponent(id)}`, {
      method: "PATCH",
      token,
      body: JSON.stringify(payload),
    });
  },

  opsSubmissions(token: string) {
    return request<OpsSubmission[]>("/pilot-ops/submissions", { token });
  },

  updateOpsSubmission(token: string, type: string, id: string, payload: Record<string, unknown>) {
    return request<{ type: string; id: string; status: string }>(
      `/pilot-ops/submissions/${encodeURIComponent(type)}/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        token,
        body: JSON.stringify(payload),
      },
    );
  },
};

export function saveAdminSession(session: AdminSession): void {
  window.localStorage.setItem(sessionKey, JSON.stringify(session));
}

export function readAdminSession(): AdminSession | null {
  try {
    const raw = window.localStorage.getItem(sessionKey);
    const session = raw ? (JSON.parse(raw) as AdminSession) : null;
    if (session && session.accessToken !== COOKIE_SESSION) {
      // A real token stored by an older version: remove it and sign in again.
      window.localStorage.removeItem(sessionKey);
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

export function clearAdminSession(): void {
  window.localStorage.removeItem(sessionKey);
  // Revoke the backend session and clear the httpOnly cookies.
  void fetch("/api/session", {
    method: "DELETE",
    headers: PANEL_HEADERS,
    credentials: "same-origin",
  }).catch(() => undefined);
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
  return null;
}

export function ar(
  key: "networkError" | "unauthorized" | "forbidden" | "invalidStatus",
): string {
  const values = {
    networkError: "تعذر تحميل البيانات، حاول لاحقاً",
    unauthorized: "انتهت الجلسة، يرجى تسجيل الدخول من جديد",
    forbidden: "ليس لديك صلاحية لتنفيذ هذا الإجراء",
    invalidStatus: "تعذر تنفيذ الإجراء على العرض بحالته الحالية",
  };
  return values[key];
}
