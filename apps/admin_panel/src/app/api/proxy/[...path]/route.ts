import { NextRequest, NextResponse } from "next/server";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  Tokens,
  backendBaseUrl,
  clearSessionCookies,
  forbidden,
  forwardingHeaders,
  hasPanelHeader,
  refreshTokens,
  setSessionCookies,
} from "@/lib/server/backend-session";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ path: string[] }> };

/**
 * Same-origin proxy to the backend API. Adds the access token from the
 * httpOnly cookie, and on a 401 refreshes once and retries.
 */
async function proxy(request: NextRequest, context: Context): Promise<NextResponse> {
  if (!hasPanelHeader(request)) return forbidden();

  const { path } = await context.params;
  if (path.some((segment) => segment === ".." || segment === ".")) return forbidden();
  const target = `${backendBaseUrl()}/${path.map(encodeURIComponent).join("/")}${request.nextUrl.search}`;

  // Buffer the body once so it can be resent after a token refresh.
  const body =
    request.method === "GET" || request.method === "HEAD"
      ? undefined
      : await request.arrayBuffer();

  const send = (accessToken?: string) => {
    const headers = forwardingHeaders(request);
    const contentType = request.headers.get("content-type");
    if (contentType) headers.set("content-type", contentType);
    if (accessToken) headers.set("authorization", `Bearer ${accessToken}`);
    return fetch(target, {
      method: request.method,
      headers,
      body,
      cache: "no-store",
      redirect: "manual",
    });
  };

  let refreshed: Tokens | null = null;
  let upstream: Response;
  try {
    upstream = await send(request.cookies.get(ACCESS_COOKIE)?.value);
    const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
    if (upstream.status === 401 && refreshToken) {
      refreshed = await refreshTokens(request, refreshToken);
      if (refreshed) upstream = await send(refreshed.accessToken);
    }
  } catch {
    return NextResponse.json({ success: false }, { status: 502 });
  }

  const headers = new Headers();
  const contentType = upstream.headers.get("content-type");
  if (contentType) headers.set("content-type", contentType);
  const response = new NextResponse(await upstream.arrayBuffer(), {
    status: upstream.status,
    headers,
  });
  // A failed refresh leaves the cookies alone: another request may have just
  // rotated them, and clearing here would sign the user out. Cookies are
  // cleared only when there was nothing to refresh with.
  if (refreshed) setSessionCookies(response, refreshed);
  else if (upstream.status === 401 && !request.cookies.get(REFRESH_COOKIE)?.value) {
    clearSessionCookies(response);
  }
  return response;
}

export const GET = proxy;
export const POST = proxy;
export const PATCH = proxy;
export const PUT = proxy;
export const DELETE = proxy;
