# Sprint 7.1 - User App Mock/Fallback Cleanup + Contract Guardrails

## 1. Overall Status

Status: **PASS - CODE PATCH READY FOR MANUAL VERIFICATION**

This sprint cleaned misleading User App fallback/mock behavior without implementing real search, filters, favorites, OTP, maps/location, native share, or backend changes.

## 2. Files Changed

- `apps/user_app/lib/core/api/public_api_service.dart`
- `apps/user_app/lib/core/mock_data/mock_data.dart`
- `apps/user_app/lib/features/auth/login_screen.dart`
- `apps/user_app/lib/features/auth/otp_screen.dart`
- `apps/user_app/lib/features/deals/deal_details_sheet.dart`
- `apps/user_app/lib/features/favorites/favorites_screen.dart`
- `apps/user_app/lib/features/location/location_screen.dart`
- `apps/user_app/lib/features/menu/request_store_screen.dart`
- `apps/user_app/lib/features/search/search_screen.dart`
- `apps/user_app/lib/features/stores/store_details_screen.dart`
- `docs/archive/sprint-reports/user_app/SPRINT_7_1_USER_APP_MOCK_FALLBACK_CLEANUP_CONTRACT_GUARDRAILS_REPORT.md`

## 3. Mojibake / Corrupted Strings Found and Fixed

Fixed visible corrupted Arabic fallback/mock text in:

- `mock_data.dart`
  - categories
  - areas
  - demo stores
  - demo offers
- `location_screen.dart`
  - title
  - instructions
  - city/area labels
  - manual location choices
- `search_screen.dart`
  - title
  - search hint
  - suggested searches
  - tabs
  - empty state
- `favorites_screen.dart`
  - title
  - empty/login prompt
  - benefit cards
- `request_store_screen.dart`
  - title
  - field labels
  - local-submit message
- `login_screen.dart`
  - title
  - phone label
  - helper text
- `otp_screen.dart`
  - title
  - helper text
  - button labels
  - mock OTP notices

Read-only sweep after patch found no remaining `Ø`, `Ù`, `Ã`, `â`, or `???` patterns under `apps/user_app/lib`.

## 4. Mock/Fallback Behavior Changes

The `MockDeal`, `MockStore`, and `MockCategory` classes were preserved because existing public browsing adapters still use them as view models.

Fallback/demo fixtures now use readable Arabic and explicitly indicate demo/fallback context where user-visible:

- Demo offer availability notes now say the data is demo-only when live data is unavailable.
- Search screen now shows a clear notice that results are temporary demo results until Sprint 7.2.
- Suggested store form now states that server submission will be enabled later.
- Login/OTP screens now state that real OTP authentication is not active yet.

## 5. Search Screen Honesty Changes

Search was not wired to the backend in this sprint.

Changes made:

- Kept mock search data in place for now.
- Added a visible Arabic notice:
  - `البحث الحقيقي سيتم تفعيله في Sprint 7.2. النتائج الحالية تجريبية.`
- Replaced mojibake suggestions and tabs with readable Arabic.
- Added code comment that Sprint 7.2 should replace the fixtures with `PublicApiService` search calls.

## 6. Favorites Screen Honesty Changes

Favorites were not implemented in this sprint.

Changes made:

- The screen now clearly says favorites are not active yet.
- Login/favorite benefit text no longer implies backend favorites are currently saved.
- The existing navigation behavior was preserved.

## 7. Subcategory Public API Guardrail Applied

`PublicApiService.fetchOffers` still keeps the `subcategoryId` parameter for future use, but it no longer sends `subcategoryId` to `/public/offers`.

Reason:

- Sprint 7.0 found backend public offers currently rejects `subcategoryId`.
- Existing category filtering through `categoryId` remains unchanged.

Guardrail added:

- `_guardUnsupportedSubcategoryFilter(subcategoryId)`
- TODO comment near the guard explains that this should only be enabled after backend public offers supports `subcategoryId`.

## 8. Placeholder Action Wording Changes

Updated wording so visible placeholder actions do not imply completed backend/native behavior:

- Offer save now says saving will be available later.
- Offer reminder now says reminders will be available later.
- Store follow now says following stores will be available later.
- Location screen now states location detection will be enabled later.
- Suggested store request now says server submission will be enabled later.
- OTP screens now say verification is demo-only.
- Report issue submission now says it is locally recorded as a demo.

Existing copy-link behavior in the share sheet was preserved.

## 9. Error/Empty Fallback Changes

Improved confusing fallback/demo states without adding offline detection:

- Demo mock data no longer contains corrupted Arabic.
- Search results are clearly marked as demo.
- Suggested store submit confirmation no longer implies backend persistence.
- Favorites and OTP screens no longer imply active backend account behavior.

No complex connectivity handling was added.

## 10. Confirmation Existing Public Browsing Preserved

No public browsing API wiring was removed.

Preserved:

- Home public data loading.
- Home category filtering via `categoryId`.
- Offers tab loading real `/public/offers`.
- Offer detail loading real `/public/offers/:id`.
- Stores tab loading real `/public/stores`.
- Store detail loading real `/public/stores/:id`.
- Public image URL rendering.
- Share sheet layout and copy-link behavior.
- Merchant Panel link behavior.
- Arabic RTL layout.
- Android APK compatibility path using `AFFARIO_API_BASE_URL`.

## 11. Known Limitations / TODOs

- Real search is still Sprint 7.2.
- Real filters are still Sprint 7.2.
- Subcategory public filtering requires backend alignment before UI wiring.
- Favorites require product decision: local-only MVP vs OTP/backend authenticated favorites.
- Maps/location actions remain future work.
- Native share/provider actions remain future work.
- Suggested store backend integration remains future work.
- Report issue backend integration remains future work.
- Merchant Panel mobile access remains a future sprint.
- iPhone physical testing remains pending.

## 12. Commands Run

Commands run were read-only inspection only:

- `Get-Content` on the attached sprint request.
- `Get-Content` on Sprint 7.0 audit report.
- `Get-Content` on selected User App files.
- `rg` searches for mojibake, mock data, subcategory, placeholder, and demo/future wording.
- `Get-ChildItem` to check whether the Sprint 7.1 report already existed.

No Flutter tests, builds, dev servers, APK builds, backend commands, Prisma commands, package installs, or destructive commands were run.

## 13. Manual Verification Steps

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

- Home still loads public offers/categories.
- Offers tab still loads public offers.
- Offer images still display.
- Store list/detail still load.
- No visible mojibake/corrupted fallback Arabic appears in checked screens.
- Search screen clearly says current results are demo until Sprint 7.2.
- Favorites screen does not imply backend favorites are active.
- Placeholder actions clearly say the feature will be available later.
- Category filtering still works.
- No `subcategoryId` request is sent to public offers.

## 14. Scope Compliance

Confirmed:

- Backend was not modified.
- Merchant Panel was not modified.
- Admin Panel was not modified.
- Database schema/migrations were not modified.
- No packages were added.
- No real search was implemented.
- No real filters were implemented.
- No favorites were implemented.
- No OTP backend integration was implemented.
- No maps/location integration was implemented.
- No native share/provider integration was implemented.
- No destructive command was used.
- Product spelling remains **Affario**.

## 15. Recommended Next Sprint

Recommended next sprint: **Sprint 7.2 - Public Search + Offer/Store Filters Integration**

Rationale:

- The backend already supports most public search/filter parameters.
- Search is the most visible remaining mock-data surface.
- Filter chips on offers/stores are currently visual-only and should be wired after this guardrail cleanup.

