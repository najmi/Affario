# Sprint 7.23 - City Persistence + Banner Polish + Pilot Seed Data

## Overall Status

**PASS WITH MANUAL FLUTTER VERIFICATION NEEDED**

The focused implementation is complete:

- selected city now persists across app refresh/restart using existing storage mechanisms
- Home banner height was compacted while preserving the 10-second rotation timer
- backend seed data was expanded with idempotent pilot stores, branches, and active offers
- no backend API contracts or database schema were changed

Flutter analyze did not complete inside Codex due timeout, so final Flutter analyzer/manual app verification is left to the user.

## Files Changed

### Flutter User App

- `apps/user_app/lib/core/state/selected_city_state.dart`
- `apps/user_app/lib/core/storage/selected_city_store.dart`
- `apps/user_app/lib/core/storage/selected_city_store_base.dart`
- `apps/user_app/lib/core/storage/selected_city_store_stub.dart`
- `apps/user_app/lib/core/storage/selected_city_store_web.dart`
- `apps/user_app/lib/core/storage/selected_city_store_secure.dart`
- `apps/user_app/lib/features/home/home_screen.dart`
- `apps/user_app/lib/features/location/location_screen.dart`

### Backend Seed Data

- `backend/prisma/seed.ts`

### Documentation

- `docs/archive/sprint-reports/docs/SPRINT_7_23_CITY_PERSIST_BANNER_SEED_DATA_REPORT.md`

## City Persistence

### Root Cause

The selected city state introduced earlier was in-memory only. It updated Home and Location during the active session, but browser refresh/app restart returned to the default city.

### Implementation

`SelectedCityState` now restores the saved city once and persists valid changes.

Storage behavior:

- Web: `localStorage`
- Native/mobile: existing `flutter_secure_storage`
- Fallback stub: no-op for unsupported platforms

No new package was added. `flutter_secure_storage` was already present in the user app.

### Validation

Stored city values are validated against the existing pilot city list. Unknown, empty, or stale values fall back to the default city.

## Banner Polish

Home banner height changed from `208` to `196`.

The banner rotation timer remains unchanged at **10 seconds**.

No banner redesign was performed. The current banner carousel behavior, swipe support, and existing visual style were preserved.

Future note: richer visual banner art should be handled later in a dedicated banner design sprint, not in this persistence/seed patch.

## Backend Seed Data

### Seed Mechanism Found

The backend uses Prisma seed logic in:

`backend/prisma/seed.ts`

The seed remains idempotent through stable IDs and Prisma `upsert`.

### Stores Added/Updated

Added 20 local/dev pilot stores across Tripoli areas, including cafes, restaurants, grocery/daily shopping, pharmacies, beauty, bakery/sweets, fashion, electronics, phones/computers, home appliances, home/decor, cars, fitness, and education/services.

### Branches Added/Updated

Added one active branch for each pilot store.

### Offers Added/Updated

Added 40 active pilot offers with varied:

- discount values: 5, 10, 15, 20, 25, 30, 40, 50
- expiry windows: today, 1 day, 3 days, 7 days, 14 days, 30 days, 45 days, 60 days
- common search terms such as قهوة, لاتيه, عصير, كريب, وافل, دونات, برجر, بيتزا, ملابس, أحذية, موبايل, لابتوب, غسالة, ثلاجة, صيدلية, مكياج, سيارات, جيم

### Categories Covered

The seed uses the existing backend category buckets already present in the project. No new taxonomy or schema change was introduced.

### Cities and Areas

The patch expanded Tripoli pilot coverage with additional areas. Other cities remain available in the app city selector, but this patch does not broadly populate all cities with pilot stores to avoid overbuilding the seed data.

## Idempotency

Seed data uses stable IDs and Prisma `upsert`, so rerunning the seed updates the same local/dev fixtures instead of duplicating stores, branches, or offers.

Seed command used:

```powershell
cd backend
npm.cmd run prisma:seed
```

Result: **PASS**

Non-blocking note: Prisma reported the existing `package.json#prisma` seed configuration deprecation warning for Prisma 7.

## Verification Results

### Backend

- `npm run build`: failed in PowerShell because `npm.ps1` is blocked by local execution policy
- `npm.cmd run build`: **PASS**
- `npm.cmd run prisma:seed`: **PASS**
- `npm.cmd run test`: **PASS**  
  4 test suites passed, 7 tests passed

Not run:

- backend lint
- backend e2e

### Flutter

- `dart format` on touched Flutter files: timed out
- `flutter analyze`: timed out
- `flutter pub get`: not run; no package changes were made
- Flutter app/browser/manual QA: left to user

## Scope Compliance

- No Merchant Panel files modified
- No Admin Panel files modified
- No database schema or migration changes
- No backend API contract changes
- No backend city filtering added
- No auth/session/token behavior changed
- No favorites/search/category taxonomy behavior changed
- No Android Gradle/signing/package changes
- No APK build run
- No dependency/package additions
- No User App redesign
- Product spelling remains **Affario**

## Known Gaps

- Flutter analyze timed out in Codex and should be rerun manually.
- Flutter formatting command timed out in Codex and should be rerun manually if needed.
- Pilot stores are Tripoli-focused in this patch.
- The backend still uses the existing broad public category buckets; a deeper category taxonomy expansion should be handled separately.
- Prisma seed deprecation warning should be cleaned up before Prisma 7.

## Manual QA Checklist

1. Run backend seed again and confirm no duplicate stores/offers are created.
2. Start the backend.
3. Start the Flutter user app.
4. Select a city from the Location screen.
5. Refresh/restart the app.
6. Confirm the selected city is restored.
7. Confirm invalid/stale stored city values fall back safely to the default.
8. Confirm Home banner is slightly shorter and has no overflow.
9. Confirm Home banner still rotates every 10 seconds.
10. Confirm public offers/search have enough varied local/dev results.

## Final Recommendation

Proceed to manual Flutter verification. Accept Sprint 7.23 after `flutter analyze` passes manually and the selected city persistence is confirmed in Chrome/mobile testing.
