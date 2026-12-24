import { NextRequest, NextResponse } from "next/server";

/**
 * Server-side session for the panel ("backend for frontend").
 *
 * The browser never sees access or refresh tokens: they live in httpOnly,
 * SameSite=Strict cookies scoped to /api, and every API call goes through
 * /api/proxy, which attaches the token server-side and refreshes it when the
 * backend answers 401. Page JavaScript (and any XSS) can't read them.
 */

const PANEL = "merchant";
export const ACCESS_COOKIE = `affario_${PANEL}_access`;
export const REFRESH_COOKIE = `affario_${PANEL}_refresh`;
/** Requests must carry this header; cross-site forms and links can't add it. */
export const PANEL_HEADER = "x-affario-panel";

const ACCESS_MAX_AGE_SECONDS = 2 * 60 * 60; // backend access-token lifetime
const REFRESH_MAX_AGE_SECONDS = 14 * 24 * 60 * 60; // backend panel refresh lifetime

export type Tokens = { accessToken: string; refreshToken?: string };

export function backendBaseUrl(): string {
  return (
    process.env.AFFARIO_API_BASE_URL ||
    process.env.NEXT_PUBLIC_AFFARIO_API_BASE_URL ||
    "http://localhost:3000"
  ).replace(/\/+$/, "");
}

export function hasPanelHeader(request: NextRequest): boolean {
  return request.headers.get(PANEL_HEADER) === "1";
}

export function forbidden(): NextResponse {
  return NextResponse.json(
    { success: false, error: { message: "Forbidden" } },
    { status: 403 },
  );
}

/**
 * Headers that tell the backend who the real client is (the backend trusts
 * them only from TRUST_PROXY_CIDRS, which must include this panel's servers).
 *
 * Uses the LAST X-Forwarded-For entry: it is appended by the load balancer in
 * front of this panel. Earlier entries come from the visitor and can be
 * forged to dodge per-IP login limits.
 */
export function forwardingHeaders(request: NextRequest): Headers {
  const headers = new Headers();
  const forwarded = request.headers.get("x-forwarded-for")?.split(",") ?? [];
  const clientIp =
    forwarded.at(-1)?.trim() ||
    request.headers.get("x-real-ip") ||
    "";
  if (clientIp) headers.set("x-forwarded-for", clientIp);
  const userAgent = request.headers.get("user-agent");
  if (userAgent) headers.set("user-agent", userAgent);
  const requestId = request.headers.get("x-request-id");
  if (requestId) headers.set("x-request-id", requestId);
  return headers;
}

export function setSessionCookies(response: NextResponse, tokens: Tokens): void {
  const common = {
    httpOnly: true,
    sameSite: "strict" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/api",
  };
  response.cookies.set(ACCESS_COOKIE, tokens.accessToken, {
    ...common,
    maxAge: ACCESS_MAX_AGE_SECONDS,
  });
  if (tokens.refreshToken) {
    response.cookies.set(REFRESH_COOKIE, tokens.refreshToken, {
      ...common,
      maxAge: REFRESH_MAX_AGE_SECONDS,
    });
  }
}

export function clearSessionCookies(response: NextResponse): void {
  for (const name of [ACCESS_COOKIE, REFRESH_COOKIE]) {
    response.cookies.set(name, "", {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      path: "/api",
      maxAge: 0,
    });
  }
}

/** Exchanges a refresh token for new tokens; null if the backend refuses it. */
// The backend accepts each refresh token once. A page that fires several
// requests as its access token expires would otherwise send several
// refreshes, and all but one would fail. Requests on this server share one
// refresh per token, and keep its result briefly for requests just behind.
const refreshesInFlight = new Map<string, Promise<Tokens | null>>();
const REFRESH_SHARE_MS = 5_000;

export function refreshTokens(
  request: NextRequest,
  refreshToken: string,
): Promise<Tokens | null> {
  const pending = refreshesInFlight.get(refreshToken);
  if (pending) return pending;
  const refresh = requestRefresh(request, refreshToken).finally(() => {
    setTimeout(() => refreshesInFlight.delete(refreshToken), REFRESH_SHARE_MS);
  });
  refreshesInFlight.set(refreshToken, refresh);
  return refresh;
}

async function requestRefresh(
  request: NextRequest,
  refreshToken: string,
): Promise<Tokens | null> {
  const headers = forwardingHeaders(request);
  headers.set("content-type", "application/json");
  try {
    const response = await fetch(`${backendBaseUrl()}/auth/refresh`, {
      method: "POST",
      headers,
      body: JSON.stringify({ refreshToken }),
      cache: "no-store",
    });
    if (!response.ok) return null;
    const envelope = (await response.json()) as { data?: Tokens };
    return envelope.data?.accessToken ? envelope.data : null;
  } catch {
    return null;
  }
}
