# Sprint 7.4 - Store Actions, Share, and Maps MVP Behavior

## 1. Overall Status

Status: **PASS WITH MINOR DATA LIMITATIONS - CODE PATCH READY FOR MANUAL VERIFICATION**

This sprint makes User App store detail actions and share behavior more realistic for MVP using existing public API data and the existing `url_launcher` dependency. No backend changes were made.

## 2. Files Changed

- `apps/user_app/lib/core/mock_data/mock_models.dart`
- `apps/user_app/lib/core/api/public_browsing_adapters.dart`
- `apps/user_app/lib/core/utils/external_action_helper.dart`
- `apps/user_app/lib/core/widgets/share_options_sheet.dart`
- `apps/user_app/lib/features/stores/store_details_screen.dart`
- `apps/user_app/android/app/src/main/AndroidManifest.xml`
- `docs/archive/sprint-reports/user_app/SPRINT_7_4_STORE_ACTIONS_SHARE_MAPS_MVP_BEHAVIOR_REPORT.md`

## 3. Data Availability Findings

### Store

Available from public store detail and consumed by Flutter:

- `phone`
- `whatsapp`
- `address`
- `latitude`
- `longitude`
- `logoImageUrl`
- `coverImageUrl`
- `branches`
- store offers

Not returned as a backend field:

- `shareUrl`
- `deepLink`

Flutter now generates a safe fallback store share link:

- `https://affario.ly/stores/<storeId>`

### Branch

Available from public store detail and public offer detail branch summary:

- `address`
- `latitude`
- `longitude`
- `phone` and `whatsapp` are available on full store detail branches, but public offer branch summary currently does not expose branch phone/WhatsApp.

### Offer

Available from public offer detail:

- `shareUrl`
- `deepLink`
- store summary
- branch summary
- branch address/coordinates when branch-scoped

Important limitation:

- Public offer detail does not expose store or branch phone/WhatsApp contact numbers, so offer-level call/WhatsApp cannot be fully real without an API/data contract change.

## 4. Store Action Changes

Updated store detail actions:

- `اتصال`
  - opens `tel:<phone>` when store phone exists
  - otherwise shows `رقم الهاتف غير متوفر حالياً`
- `واتساب`
  - opens `https://wa.me/<number>` using store WhatsApp or phone
  - local Libyan `09...` numbers are normalized to `2189...`
  - otherwise shows `واتساب غير متوفر لهذا المتجر حالياً`
- `الموقع` / branches-location button
  - opens Google Maps with coordinates when available
  - otherwise opens Google Maps search with address when available
  - otherwise shows `موقع المتجر غير متوفر حالياً`
- `مشاركة`
  - keeps the existing share sheet and now uses improved external share behavior

## 5. Offer Action Changes

Offer share now benefits from improved share-link handling:

- prefers backend `shareUrl` when present
- falls back to `https://affario.ly/deals/<offerId>`
- copy link remains working
- WhatsApp share opens an external WhatsApp share URL
- Facebook share opens Facebook sharer URL

Offer call/WhatsApp/contact actions remain limited because public offer detail does not expose contact phone/WhatsApp fields. This is documented as a data contract gap rather than inventing fields.

Offer map action was prepared at adapter/model level by carrying branch address/coordinates into `MockDeal`, but the existing offer detail action block was not broadly rewritten in this sprint to avoid risky UI churn.

## 6. Share Behavior Changes

Updated share sheet behavior:

- Copy link still uses clipboard.
- Offer share prefers backend `shareUrl`.
- Store share uses generated fallback store URL.
- WhatsApp opens external `wa.me` share URL with the share text.
- Facebook opens external Facebook sharer URL.
- Messenger remains deferred with the existing honest fallback.
- Share sheet safe-area and scroll behavior are preserved.

Production note:

- Final production/staging domains and deep-link behavior are still pending.
- Relative backend `shareUrl` values are resolved against `https://affario.ly` for MVP sharing.

## 7. Maps / Location Behavior Changes

Added `ExternalActionHelper.openMap`:

- no GPS permission request
- no user tracking
- no nearby ranking
- no distance calculation
- uses existing store/branch coordinates or address
- opens external Google Maps/browser URL
- shows clear Arabic fallback when no location data exists

## 8. Fallback Messages

Fallbacks are user-facing Arabic and non-technical:

- `رقم الهاتف غير متوفر حالياً`
- `واتساب غير متوفر لهذا المتجر حالياً`
- `موقع المتجر غير متوفر حالياً`
- `تعذر فتح الاتصال حالياً`
- `تعذر فتح واتساب حالياً`
- `تعذر فتح الخريطة حالياً`
- `تعذر فتح الرابط حالياً`

## 9. Android / iOS External Intent Considerations

Android manifest updates:

- Added `android.permission.INTERNET`.
- Added minimal package visibility queries for:
  - `tel`
  - `http`
  - `https`

No broad permissions were added.

iOS:

- No iPhone physical testing was performed or claimed.
- External providers degrade through fallback messages when launch fails.

## 10. Existing Behavior Preserved

Preserved:

- Home public browsing.
- Home `الكل` category entry from Sprint 7.3.
- Home category filtering with `categoryId`.
- Offers tab public search/filter from Sprint 7.2.
- Stores tab public search/filter from Sprint 7.2.
- Search screen public search from Sprint 7.2.
- Offer detail bottom sheet.
- Store detail page.
- Public offer image rendering.
- Share sheet overflow fix.
- Merchant Panel menu link.
- Arabic RTL layout.
- Android APK public browsing path with PC IP dart-define.

## 11. Home Horizontal Offer Card White Gap

Status: **DOCUMENTED TODO**

The known Home horizontal offer card white strip/gap was not fixed in this sprint. The touched files were action/share/map focused, and the suspected card layout cause was not in the same action path.

Recommended separate UI polish sprint:

- Inspect `HomeDealCard`, image/fallback sizing, and horizontal list constraints.

## 12. Known Limitations / TODOs

- Favorites remain a future sprint.
- OTP/user login remains a future sprint.
- Subcategory public filtering remains a future sprint.
- Nearby/location ranking remains a future sprint.
- User GPS/location tracking remains out of scope.
- Suggested store backend integration remains a future sprint.
- Report issue backend integration remains a future sprint.
- Merchant Panel mobile access remains a future sprint.
- iPhone physical testing remains pending.
- Production/staging domains and final deep links remain pending.
- Offer-level call/WhatsApp require public offer detail to expose contact fields.

## 13. Commands Run

Read-only inspection commands only:

- `Get-Content` on the attached sprint brief.
- `Get-Content` on User App models, adapters, share sheet, store/offer detail screens, pubspec, and Android manifest.
- `Get-Content` on backend public API service for public response field inspection.
- `rg` searches for action/share/map fields and changed paths.
- `Get-ChildItem` to check report existence.

No Flutter tests, builds, dev servers, APK builds, package installs, backend commands, Prisma commands, or destructive commands were run.

## 14. Manual Verification Steps

Start backend:

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\backend"
npm.cmd run start:dev
```

Run User App in Chrome:

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\apps\user_app"
flutter run -d chrome --dart-define=AFFARIO_API_BASE_URL=http://localhost:3000 --dart-define=AFFARIO_MERCHANT_PANEL_URL=http://localhost:3001
```

Optional Android APK verification:

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\apps\user_app"
flutter clean
flutter pub get
flutter build apk --debug --dart-define=AFFARIO_API_BASE_URL=http://<PC_IP>:3000 --dart-define=AFFARIO_MERCHANT_PANEL_URL=http://<PC_IP>:3001
```

Manual checks:

- User App starts normally.
- Home, offers, stores, and search still work.
- Store detail `اتصال` opens dialer if phone exists or shows missing-phone message.
- Store detail `واتساب` opens WhatsApp URL if phone/WhatsApp exists or shows fallback.
- Store detail `الموقع` opens Google Maps by coordinates/address or shows fallback.
- Store share copy link still works.
- Store share WhatsApp/Facebook options open external URLs where supported.
- Offer share copy link still works.
- Offer share WhatsApp/Facebook options open external URLs where supported.
- Share sheet does not overflow.
- Save/favorite/reminder remain honestly deferred.
- No GPS permission is requested.
- No nearby ranking is introduced.
- Public images still display.

## 15. Scope Compliance

Confirmed:

- Backend was not modified.
- Merchant Panel was not modified.
- Admin Panel was not modified.
- Database schema/migrations were not modified.
- No packages were added.
- No favorites were implemented.
- No OTP/user login was implemented.
- No subcategory filtering was implemented.
- No nearby ranking was implemented.
- No GPS/user location tracking was implemented.
- No destructive command was used.
- Product spelling remains **Affario**.

## 16. Recommended Next Sprint

Recommended next sprint: **Sprint 7.5 - User Favorites and OTP Decision Sprint**

Rationale:

- Public browsing, search/filter, category UX, and store action MVP behavior are now improved.
- The next visible product gap is whether favorites should be local-only or backed by OTP/authenticated backend user sessions.

