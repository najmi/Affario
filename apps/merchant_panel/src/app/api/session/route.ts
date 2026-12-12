import { NextRequest, NextResponse } from "next/server";
import {
  ACCESS_COOKIE,
  Tokens,
  backendBaseUrl,
  clearSessionCookies,
  forbidden,
  forwardingHeaders,
  hasPanelHeader,
  setSessionCookies,
} from "@/lib/server/backend-session";

export const dynamic = "force-dynamic";

/** Sign in: the backend's tokens go into httpOnly cookies, never to the page. */
export async function POST(request: NextRequest) {
  if (!hasPanelHeader(request)) return forbidden();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false }, { status: 400 });
  }

  const headers = forwardingHeaders(request);
  headers.set("content-type", "application/json");
  let upstream: Response;
  try {
    upstream = await fetch(`${backendBaseUrl()}/auth/login`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ success: false }, { status: 502 });
  }

  const envelope = (await upstream.json().catch(() => ({}))) as {
    data?: Tokens;
    requestId?: string;
  };
  if (!upstream.ok || !envelope.data?.accessToken) {
    return NextResponse.json(
      { success: false, requestId: envelope.requestId },
      { status: upstream.ok ? 502 : upstream.status },
    );
  }

  const response = NextResponse.json({
    success: true,
    data: { signedIn: true },
    requestId: envelope.requestId,
  });
  setSessionCookies(response, envelope.data);
  return response;
}

/** Sign out: revoke the backend session (best effort) and clear the cookies. */
export async function DELETE(request: NextRequest) {
  if (!hasPanelHeader(request)) return forbidden();

  const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  if (accessToken) {
    const headers = forwardingHeaders(request);
    headers.set("authorization", `Bearer ${accessToken}`);
    await fetch(`${backendBaseUrl()}/auth/logout`, {
      method: "POST",
      headers,
      cache: "no-store",
    }).catch(() => undefined);
  }

  const response = NextResponse.json({ success: true, data: { signedOut: true } });
  clearSessionCookies(response);
  return response;
}
