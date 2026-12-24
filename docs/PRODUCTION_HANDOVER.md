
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
