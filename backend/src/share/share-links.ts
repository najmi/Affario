/**
 * Public share links. AFFARIO_PUBLIC_SHARE_BASE_URL is the public address of
 * this API (for example https://api.affario.ly); without it links stay
 * relative and the app leaves them out of shared text.
 */
export function shareBaseUrl(): string | null {
  const raw = process.env.AFFARIO_PUBLIC_SHARE_BASE_URL?.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (url.username || url.password || url.search || url.hash) return null;
    return `${url.origin}${url.pathname.replace(/\/+$/, "")}`;
  } catch {
    return null;
  }
}

export function offerShareUrl(id: string): string {
  const base = shareBaseUrl();
  return base ? `${base}/share/offers/${id}` : `/offers/${id}`;
}

export function storeShareUrl(id: string): string {
  const base = shareBaseUrl();
  return base ? `${base}/share/stores/${id}` : `/stores/${id}`;
}

/** Makes an /uploads/... image path absolute so link previews can load it. */
export function absoluteMediaUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;
  const base = shareBaseUrl();
  if (!base || !value.startsWith("/")) return null;
  return `${base}${value}`;
}

export function publicAppUrl(): string | null {
  const raw = process.env.AFFARIO_PUBLIC_APP_URL?.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}
