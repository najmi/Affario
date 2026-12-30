
## Customer alerts and shared offer pages (December 2026)

- **Alerts.** Every 15 minutes the backend creates in-app alerts for signed-in users, with limits so nobody is flooded:
  - **New offers from followed stores:** one alert per store per day. More offers from the same store that day update the same alert ("متجر X نشر 3 عروض جديدة"). At most 3 of these alerts per person per day, stores with more new offers first. Only offers created today or yesterday count.
  - **Saved offers ending tomorrow:** one reminder per person per day, listing all of them.
  - **Quiet hours:** nothing is created from 22:00 to 08:59 Tripoli time; due alerts wait for the morning.
  - **Choice:** each person can turn either kind off from the alerts screen (`GET/PATCH /users/me/notifications/settings`).
  - Alerts older than 60 days are removed. Several server instances can run the job safely (database lock). Turn the job off with `AFFARIO_ALERTS_JOB=off`.
- **App.** The home bell shows the unread count and opens «التنبيهات»; the menu has the same entry. Following a store from its page now also saves the follow to the signed-in account (and stores followed before signing in are sent after sign-in), so follows produce alerts.
- **Phone notifications.** Android already shows a local reminder before a saved offer ends. Sending phone notifications for new offers needs Firebase Cloud Messaging (a Firebase project, its service account, and `google-services.json`/`GoogleService-Info.plist` in the app). Until then alerts appear inside the app.
- **Shared pages.** With `AFFARIO_PUBLIC_SHARE_BASE_URL` set, offer and store links become `https://<api-host>/share/offers/<id>` and `/share/stores/<id>`: small public pages with Open Graph tags, so WhatsApp, Facebook and Telegram show a preview card with the offer picture and the Affario name. Without the variable, links stay relative and the app leaves them out of shared text, as before. Set `AFFARIO_PUBLIC_APP_URL` for the download button.

## Review round (December 2026)

- **Shared mobile networks.** Many Libyan mobile users share one internet address, so engagement limits counted per address would silently drop real views and taps from merchant reports. The app now sends a random id made at each launch (`X-Affario-Session`, kept only in memory, never stored, identifies no one). Limits are counted per session, with a ceiling of 25 sessions' worth per address. Requests without it keep the old per-address limits.
- **Shared pages** no longer show an "open in app" button: the app does not handle `affario://` links yet. Add it back once Android App Links / iOS Universal Links are set up.
- **Privacy policy:** store follows (for signed-in users), alert settings and customer reports on offers are now stored on the server. Account deletion already removes follows and alerts; reports hold no personal data. Update the privacy policy text before launch.

## Review round 2 (30 Dec 2026): lessons from Dinari

Fixes from re-checking Affario against the problems found in the Dinari audit:

- **App sign-out on a weak connection (fixed):** opening the user app offline, on a timeout or during a server error deleted the saved session. The app now signs out only when the server rejects the session (401 after a refused refresh, or 403).
- **Login code backup channel (added):** if WhatsApp delivery fails, the same code is tried once by `OTP_FALLBACK_CHANNEL` (default `sms`). A failed request no longer cancels a code the user already has.
- **Compression (added):** JSON replies over 1 KB are gzip-compressed (offers list 25 KB → 3 KB).
- **Admin lists (trimmed):** `/pilot-ops/offers` returned 24.6 MB for 12,000 offers and `/pilot-ops/stores` 2.7 MB for 2,000 stores. They now return only the fields the panel shows (0.78 MB and 81 KB compressed). Paginating these lists is still recommended before the catalogue grows further.
- **Indexes:** `favorite_deals(deal_id, created_at)` and `followed_stores(store_id, created_at)` (report queries from 27 ms to 0.1 ms).
- **Merchant report:** reports of one category opened together share one category query.
- **Tripoli dates:** offer start/end and expiry use the Tripoli calendar date (`src/common/time/tripoli-date.ts`), not UTC.
- **Packages:** patched `body-parser`, `multer`, `js-yaml`, `lodash`, `qs`, `file-type` and `effect` through npm overrides. Remaining: `@nestjs/core` 10 (the advisory affects Server-Sent Events only, which Affario does not use; plan the NestJS 11 upgrade) and `deepmerge-ts` inside the Prisma CLI (build time only).

Checked and found sound: OTP expiry, attempt limit and hashing (41 concurrent guesses could not pass the 5-try limit); merchant-to-merchant and staff-to-owner access (all cross-store reads and writes refused); no password hashes or tokens in any response; no phone numbers in logs or audit records; release builds require an HTTPS API address; tokens are in secure storage; panels keep the session on a failed refresh.
