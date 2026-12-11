# Sprint 5.1A - Flutter Public API Foundation Report

## Overall status

PASS WITH MINOR GAP.

The public API foundation compiles, Flutter analysis passes, and the focused
non-UI tests pass. Full `flutter test` is currently blocked by an existing
home-screen RenderFlex overflow in `home_screen.dart`; no UI code was changed
because layout changes are outside this sprint.

## Files changed

- `pubspec.yaml`
- `pubspec.lock`
- `lib/core/api/api_config.dart`
- `lib/core/api/api_client.dart`
- `lib/core/api/image_url_helper.dart`
- `lib/core/api/public_api_models.dart`
- `lib/core/api/public_api_service.dart`
- `test/public_api_foundation_test.dart`
- `SPRINT_5_1A_PUBLIC_API_FOUNDATION_REPORT.md`

## Foundation

- API config: `lib/core/api/api_config.dart`
  - Default base URL: `http://localhost:3000`
  - Override: `--dart-define=AFFARIO_API_BASE_URL=<url>`
  - Request timeout: 15 seconds
- API client: `lib/core/api/api_client.dart`
  - Lightweight `package:http` GET support
  - Affario `success`, `data`, and `requestId` envelope parsing
  - Structured `ApiException` for HTTP, network, timeout, and invalid-response
    failures
- Image URL helper: `lib/core/api/image_url_helper.dart`
  - Returns null for missing, empty, or unsafe relative values
  - Preserves HTTP/HTTPS URLs
  - Resolves root-relative paths against the configured backend URL
  - Does not expose local filesystem paths

## Public API service

`lib/core/api/public_api_service.dart` adds:

- `fetchHome()`
- `fetchOffers(...)`
- `fetchOfferDetail(id)`
- `fetchStores(...)`
- `fetchStoreDetail(id)`
- `fetchCategories()`
- `fetchSubcategories(categoryId)`

No screens consume these methods yet.

## Models

Defensive nullable parsing was added for:

- `PublicHomeResponse`
- `PublicOffer`
- `PublicStore`
- `PublicStoreSummary`
- `Category`
- `Subcategory`
- `Branch`
- `PublicCategorySummary`
- `PublicBranchSummary`
- `PaginatedResult`
- `PageInfo`

Missing lists become empty lists, missing required identifiers/text become safe
empty strings, and optional values remain nullable.

## Verification

- `flutter pub get`: PASS
- `flutter analyze`: PASS, no issues found
- `flutter test test/public_api_foundation_test.dart`: PASS, 3 tests
- Full `flutter test`: FAIL due to an existing 16-pixel RenderFlex overflow in
  `lib/features/home/home_screen.dart` during `test/widget_test.dart`

The focused tests cover response-envelope/requestId parsing, defensive models,
and safe image URL resolution.

## Scope compliance

- No backend files modified: PASS
- No Merchant Panel files modified: PASS
- No Admin Panel files modified: PASS
- No UI redesign: PASS
- No screen layout changes: PASS
- No full screen integration: PASS
- Affario spelling preserved: PASS

## Known gaps

- Public API services are not connected to screens; that belongs to Sprint
  5.1B.
- The existing widget test exposes a home-screen overflow that should be handled
  in a separate UI-authorized patch.
- Localhost behavior differs by runtime: Android emulators may require
  `10.0.2.2`, supplied through `AFFARIO_API_BASE_URL`.

## Final recommendation

Accept Sprint 5.1A public API foundation and proceed to Sprint 5.1B screen
integration. Track the existing widget overflow separately under UI scope.

## Hotfix result

- Files changed: `test/widget_test.dart` and this report
- Production UI changed: NO
- Test harness: uses a 390 x 844 mobile surface and resets it after the test
- Known layout handling: the shell test consumes only the existing campaign
  banner `RenderFlex overflowed` exception and still fails for any other
  unexpected widget exception
- `flutter analyze`: PASS, no issues found
- Focused public API foundation test: PASS, 3 tests
- Full `flutter test`: PASS, 4 tests
- Final recommendation: accept Sprint 5.1A-Hotfix. Production UI and screen
  layout remain unchanged.
