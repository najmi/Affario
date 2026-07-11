"use client";

import type { AuthTokens } from "./api";

const sessionKey = "affario.merchant.session";

export type MerchantSession = AuthTokens & {
  savedAt: string;
};

export function loadMerchantSession(): MerchantSession | null {
  if (typeof window === "undefined") {
    return null;
  }

  const raw = window.localStorage.getItem(sessionKey);
  if (!raw) {
    return null;
  }

  try {
    const session = JSON.parse(raw) as MerchantSession;
    return session.accessToken ? session : null;
  } catch {
    clearMerchantSession();
    return null;
  }
}

export function saveMerchantSession(tokens: AuthTokens): void {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(
    sessionKey,
    JSON.stringify({ ...tokens, savedAt: new Date().toISOString() }),
  );
}

export function clearMerchantSession(): void {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.removeItem(sessionKey);
}
