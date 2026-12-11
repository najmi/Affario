# Sprint 7.0 - User App Reality + API Contract Audit

## 1. Executive Summary

Overall status: **PASS WITH PLANNING GAPS**

The Affario backend public browsing contract is substantially implemented for MVP browsing: public home, offers, offer detail, stores, store detail, categories, images, publishing rules, OTP identity, favorites, and suggested stores all exist at backend level or adjacent backend level.

The Flutter User App is only partially aligned with that backend. Public browsing surfaces are partly real, but several user-visible areas still use local mock data, visual-only actions, placeholder snackbars, or fallback strings. The largest gaps before continuing feature work are:

- Search screen is still mock-data based.
- Deals and stores filter UI is mostly visual-only.
- Favorites tab is visual-only and not connected to backend OTP/favorites.
- Store and offer actions such as WhatsApp, call, maps, reminders, report issue, and social sharing are placeholders.
- Subcategory support is mismatched: the Flutter service exposes `subcategoryId`, but backend public offers currently rejects `subcategoryId`.
- Some local fallback/mock Arabic strings remain mojibake and can reappear if fallback paths are hit.

Recommendation: do **not** start broad new features until the next sprint validates and connects the highest-risk user-facing contracts: search/filter behavior, remaining mock data, and product decisions for favorites/auth.

## 2. Current Verified Baseline

Accepted backend baseline from current docs and code:

- Sprint 4.0B through 4.6 backend/database foundations are accepted.
- Public APIs exist:
  - `GET /public/home`
  - `GET /public/offers`
  - `GET /public/offers/:id`
  - `GET /public/stores`
  - `GET /public/stores/:id`
  - `GET /categories`
  - `GET /categories/:id/subcategories`
- Publishing helper enforces active, in-window, active store, active category, and active branch rules.
- Backend user OTP, user profile, favorites, and suggested store APIs exist under `user-auth` and `users/me`.
- Merchant/admin review and offer lifecycle docs exist and are broadly aligned with implemented backend flows.

Accepted Flutter User App baseline:

- Home uses public APIs for home/category/offer data, with local fallback banners and mock category fallback.
- Offers tab loads backend public offers.
- Offer bottom sheet loads backend public offer detail.
- Stores tab loads backend public stores.
- Store detail loads backend public store detail.
- Merchant Panel link exists in the menu.
- Image URL handling exists through `ImageUrlHelper`.

Important current limitation: this audit was read-only. No runtime verification was performed in this sprint.

## 3. User App Feature Reality Matrix

| User App area | Current reality | Evidence | Notes |
|---|---:|---|---|
| Home public feed | PARTLY_REAL | `home_screen.dart`, `PublicApiService.fetchHome()` | Uses `/public/home`; fallback to categories/offers; fallback banners remain local. |
| Home categories | PARTLY_REAL | `home_screen.dart`, `fetchCategories()` | Real categories when API succeeds; falls back to `mockCategories`. |
| Home category filtering | REAL_API_WORKING | `home_screen.dart` | Uses `fetchOffers(categoryId: category.id)`, which matches backend DTO. |
| Home banners | VISUAL_FALLBACK | `home_screen.dart` | Backend `hero` may be used, but no real banner management; 5 fallback banners are local UI data. |
| Offers tab list | REAL_API_WORKING | `deals_list_screen.dart`, `fetchOffers()` | Loads `/public/offers`; search field and filters are not wired. |
| Offer detail bottom sheet | REAL_API_WORKING | `deal_details_sheet.dart`, `fetchOfferDetail()` | Loads `/public/offers/:id`; unavailable offers handled as not available. |
| Stores tab | REAL_API_WORKING | `stores_list_screen.dart`, `fetchStores()` | Loads `/public/stores`; fallback to `/public/home.stores`. |
| Store detail | REAL_API_WORKING | `store_details_screen.dart`, `fetchStoreDetail()` | Loads `/public/stores/:id`; store actions are placeholders. |
| Search screen | MOCK_DATA | `search_screen.dart` | Uses `mockDeals`, `mockStores`, `mockCategories`; no public API calls. |
| Deals search/filter chips | VISUAL_ONLY | `deals_list_screen.dart` | Search field is read-only; filter pills do not call backend. |
| Stores search/filter chips | VISUAL_ONLY | `stores_list_screen.dart` | Search field is read-only; filter pills do not call backend. |
| Favorites tab | VISUAL_ONLY | `favorites_screen.dart` | No backend favorites integration; prompts login/visual content only. |
| User OTP login | NOT_IMPLEMENTED_IN_USER_APP | Backend exists; no Flutter integration found | Required before authenticated backend favorites. |
| Suggested stores | MOCK/LOCAL_FORM_ONLY | `request_store_screen.dart` | Uses local categories/fallback hints; not confirmed connected to backend. |
| Share sheet | PARTLY_REAL | `share_options_sheet.dart` | Copy link works; WhatsApp/Facebook/Messenger actions are placeholders. |
| Maps/location actions | PLACEHOLDER_ACTION | `store_details_screen.dart`, `location_screen.dart` | No maps/deep-link/location permission integration. |
| Menu Merchant Panel link | REAL_LINK | `menu_screen.dart` | Opens configured Merchant Panel URL through `url_launcher`. |
| Report issue flow | PLACEHOLDER/LOCAL | `deal_details_sheet.dart` | Bottom sheet exists; no backend persistence confirmed. |

Legend:

- `REAL_API_WORKING`: code is wired to implemented backend API.
- `PARTLY_REAL`: real API exists, but fallback/mock/visual behavior remains.
- `MOCK_DATA`: uses static local data rather than backend.
- `VISUAL_ONLY`: UI exists, but action is not implemented.
- `PLACEHOLDER_ACTION`: action shows local snackbar/pending behavior.

## 4. Public API Contract Matrix

| Contract | Backend status | Flutter service status | Flutter UI status | Gaps |
|---|---:|---:|---:|---|
| `GET /public/home` | IMPLEMENTED | IMPLEMENTED | USED | Backend `hero` is usually null; fallback banners local. |
| `GET /public/offers` | IMPLEMENTED | IMPLEMENTED | USED in offers/home filters | UI filters/search mostly not wired outside Home category selection. |
| `GET /public/offers/:id` | IMPLEMENTED | IMPLEMENTED | USED | Share/deep-link fields parsed but not fully used for native share routing. |
| `GET /public/stores` | IMPLEMENTED | IMPLEMENTED | USED | Store search/filter UI not wired. |
| `GET /public/stores/:id` | IMPLEMENTED | IMPLEMENTED | USED | Store actions/maps/contact are placeholders. |
| `GET /categories` | IMPLEMENTED | IMPLEMENTED | USED on Home | Search screen still uses mock categories. |
| `GET /categories/:id/subcategories` | IMPLEMENTED | IMPLEMENTED | NOT_USED | No visible subcategory browsing/filter UI found. |
| Public `subcategoryId` offer filter | BACKEND_REJECTS | SERVICE_PARAM_EXISTS | NOT_USED | Backend `PublicApiService.listOffers()` rejects `subcategoryId`; service exposes it anyway. |
| Public `q` search | IMPLEMENTED | IMPLEMENTED | NOT_USED in Search screen | Search screen should be rewired to `/public/offers?q=` and `/public/stores?q=`. |
| Public city/area filters | IMPLEMENTED | PARTLY_EXPOSED | NOT_WIRED | No real location/city/area selection integration. |
| Public image URLs | IMPLEMENTED | IMPLEMENTED | USED | Null/error image placeholders exist. |

## 5. Mock Data Inventory

Mock and fallback data found:

- `apps/user_app/lib/core/mock_data/mock_data.dart`
  - `mockCategories`
  - `mockAreas`
  - `mockStores`
  - `mockDeals`
  - Current file still contains mojibake strings such as `Ù...` and `Ø...`.
- `apps/user_app/lib/features/search/search_screen.dart`
  - Uses `mockDeals`, `mockStores`, and `mockCategories` directly for search results.
- `apps/user_app/lib/features/home/home_screen.dart`
  - Falls back to `mockCategories` if no backend categories are loaded.
  - Uses local fallback banner list when backend hero/banner data is unavailable.
- `apps/user_app/lib/features/location/location_screen.dart`
  - Uses static local city/area strings and currently contains mojibake strings.
- `apps/user_app/lib/features/menu/request_store_screen.dart`
  - Uses `mockCategories.first.name` as a category hint.

Important nuance: `MockDeal` and `MockStore` are also used as Flutter view models for real backend data through adapters. That class naming is legacy and does not always mean the rendered data is mock.

## 6. Favorites / OTP Findings

Backend:

- OTP auth exists:
  - `POST /user-auth/request-otp`
  - `POST /user-auth/verify-otp`
  - `POST /user-auth/refresh`
  - `POST /user-auth/logout`
  - `GET /user-auth/me`
- User profile and favorites exist:
  - `GET/PATCH /users/me`
  - offer favorites
  - store favorites
  - category favorites
  - suggested stores

Flutter User App:

- OTP login is not implemented.
- Favorites UI is visual-only.
- No token/session handling for normal user app auth was found.
- No calls to `/users/me/favorites/...` were found.

Dependency decision required:

- Option A: MVP local-only favorites, with no account requirement.
- Option B: Authenticated favorites using backend OTP/user session.

Because backend OTP/favorites already exist, Option B is feasible, but it is larger and should be implemented as a dedicated sprint. It should not be mixed with search/filter cleanup.

## 7. Search & Filters Findings

Backend supports:

- Offer `q`
- Offer `categoryId`
- Offer `storeId`
- Offer `branchId`
- Offer `cityId`
- Offer `areaId`
- Offer `sort`: `latest`, `ending_soon`, `popular`
- Store `q`
- Store `categoryId`
- Store `cityId`
- Store `areaId`
- Pagination through `page` and `limit`

Flutter gaps:

- Search screen uses only mock data.
- Offers tab search field is read-only.
- Stores tab search field is read-only.
- Smart chips/filter pills are mostly visual-only.
- No debounced search request flow exists.
- No user-visible backend validation handling for unsupported filters.

Contract warning:

- Do not use `category`; backend expects `categoryId`.
- Do not use `subcategoryId` for public offer filtering until backend support is aligned; current backend rejects it.

## 8. Category/Subcategory Findings

Categories:

- Backend categories are real.
- Flutter Home can render backend categories.
- Search screen still renders mock categories.

Subcategories:

- Backend has `/categories/:id/subcategories`.
- Flutter service has `fetchSubcategories(categoryId)`.
- No User App UI was found that loads or displays subcategories.
- Public offers API currently rejects `subcategoryId`, despite merchant/admin/backend model work around subcategory persistence.
- Public offer response currently maps `subcategory` as `null`.

Recommended dependency:

1. Decide whether subcategory filters are required for MVP public browsing.
2. If yes, fix backend public offers to support `subcategoryId` and include public subcategory summary in offer responses.
3. Then wire Flutter category/subcategory UI.

## 9. Store Detail / Branch / Maps Findings

Store detail:

- Flutter calls `/public/stores/:id`.
- Store offers are mapped from backend detail response.
- Store logo/cover images are supported.

Branches:

- Public store model includes branches.
- Store detail UI has a "branches/location" action, but branch/map behavior is not fully implemented.

Maps/contact:

- WhatsApp, call, and location buttons display placeholder snackbars.
- No production map deep-link or launch behavior was found.
- Location screen is local/static and contains mojibake fallback text.

Roadmap impact:

- Maps/location should be a separate sprint after data correctness and device testing.
- Do not require latitude/longitude from users; previous location policy says city/area/address should be practical required fields, with coordinates optional.

## 10. Share Behavior Findings

Implemented:

- Share bottom sheet exists.
- Copy link uses clipboard.
- Sheet safe-area/scroll behavior was previously improved.

Not implemented:

- WhatsApp/Facebook/Messenger share actions are placeholder snackbars.
- Native platform share is not confirmed.
- Flutter share links are hardcoded around `https://affario.ly/...` from local view models rather than consistently using backend `shareUrl`/`deepLink`.
- Backend detail responses expose `shareUrl` and `deepLink`, but Flutter adapter/use of those fields is incomplete.

Recommended dependency:

- Before launching share, define production public domain and deep-link scheme behavior.
- Then update User App to prefer backend `shareUrl`/`deepLink` where present.

## 11. Error/Empty/Offline Findings

Implemented:

- Arabic loading/error/empty states exist across Home, Offers, Stores, and details.
- API exception handling exists in the public API foundation.
- Retry actions exist on several screens.

Gaps:

- No explicit offline mode or connectivity detection found.
- Search/favorites/location mock paths may still show fallback content rather than real API state.
- Some local fallback strings remain mojibake.
- There is no unified "backend unavailable" UX contract across all User App screens.

Recommended dependency:

- Clean all remaining mojibake/fallback strings before adding new UI wiring.
- Add a small shared offline/error pattern only if it can be done without redesign.

## 12. iPhone / Mobile UI Risk Notes

Known risk from roadmap/docs:

- iPhone/mobile physical-device verification remains pending.
- APK/Chrome testing has caught overflows and CORS issues in earlier sprints.

Current UI risks:

- Bottom sheets with long Arabic content need continued safe-area checks.
- Store detail actions and report issue sheets may need iPhone safe-area/keyboard review.
- Search/filter chips and horizontal category rows need narrow-width verification.
- Mock/fallback mojibake can still appear on screens not covered by latest smoke tests.

Recommended approach:

- Run iPhone/mobile UI QA after search/favorites decision points are resolved, not before.

## 13. Merchant Panel Mobile Login Note

The roadmap states Merchant Panel PC flows are accepted, but mobile login/access from phone is not working or not verified.

This audit did not inspect Merchant Panel runtime behavior. Treat Merchant Panel mobile login as a separate responsive/accessibility sprint, not a User App dependency unless merchant onboarding requires phone management before launch.

## 14. Dependency Map

```mermaid
flowchart TD
  A["Sprint 7.0 Audit"] --> B["Clean User App Mock/Fallback Text"]
  B --> C["Wire Public Search + Filters"]
  C --> D["Category/Subcategory Decision"]
  D --> E["Store Detail Actions + Maps"]
  C --> F["Share Contract + Native Share"]
  A --> G["Favorites Product Decision"]
  G --> H["User OTP Auth Integration"]
  H --> I["Backend Favorites Integration"]
  I --> J["Favorite UI State Across Lists/Details"]
  E --> K["Mobile/iPhone QA"]
  F --> K
  J --> K
  K --> L["Launch Hardening"]
```

Critical dependencies:

- Search/filter wiring depends on existing public API contract and should use `categoryId`, not `category`.
- Subcategory UI depends on backend public `subcategoryId` support being fixed or explicitly deferred.
- Backend-authenticated favorites depend on User App OTP/session integration.
- Share behavior depends on production URL/deep-link decision.
- Maps/location behavior depends on practical location policy and device-level QA.

## 15. Risk Assessment

High risk:

- Search screen appears functional but is entirely mock-data based.
- Favorites tab appears like a real feature but is not connected to persistence or backend.
- Subcategory contract mismatch can cause validation failures if wired without backend change.

Medium risk:

- Store actions and maps are visible but placeholders.
- Share options beyond copy link are placeholders.
- Local mock/fallback mojibake can still surface.
- Public offer `shareUrl`/`deepLink` is not fully used by Flutter.

Low risk:

- Core public browsing APIs are present and aligned enough for current Home/Offers/Stores browsing.
- Image URL handling and placeholders are already in place.
- Category filtering on Home correctly uses `categoryId`.

## 16. Recommended Next Sprint Sequence

### Sprint 7.1 - User App Mock/Fallback Cleanup + Contract Guardrails

Scope:

- Replace remaining mojibake fallback/mock strings in User App.
- Mark or remove mock-only search/favorites/location assumptions.
- Add defensive UI labels for backend unavailable/empty states.
- Do not implement new backend behavior.

Rationale:

- Prevents corrupted text from reappearing during future QA.
- Makes subsequent integration easier to verify.

### Sprint 7.2 - Public Search + Offer/Store Filters Integration

Scope:

- Wire Search screen to public offers/stores APIs.
- Wire Offers tab search and filters.
- Wire Stores tab search and filters.
- Use `categoryId`, `storeId`, `cityId`, `areaId`, `branchId`, `sort`, `page`, and `limit`.
- Keep `subcategoryId` disabled/deferred unless backend is fixed first.

Rationale:

- Highest user-facing mismatch: search currently looks real but is mock.
- Backend already supports most of this contract.

### Sprint 7.3 - Category/Subcategory Alignment

Scope:

- Decide MVP subcategory behavior.
- If required, update backend public offers to accept `subcategoryId` and return subcategory summaries.
- Then wire subcategory UI only after backend support is verified.

Rationale:

- Prevents frontend from calling a currently rejected public query parameter.

### Sprint 7.4 - Share, Store Actions, and Maps MVP Behavior

Scope:

- Use backend `shareUrl`/`deepLink` where available.
- Implement native share/copy link consistently.
- Define WhatsApp/call/maps behavior.
- Keep location optional and do not implement distance ranking.

Rationale:

- These are visible actions now but mostly placeholders.

### Sprint 7.5 - User OTP + Authenticated Favorites

Scope:

- Integrate `/user-auth/request-otp`, `/verify-otp`, refresh/logout/session storage.
- Connect favorite offer/store/category APIs.
- Reflect favorite state in Home, Offers, Offer Detail, Stores, Store Detail, and Favorites tab.

Rationale:

- Backend already exists, but this is a larger auth/session feature and should not be mixed with public search.

### Sprint 7.6 - Suggested Stores + Report Issue Integration

Scope:

- Connect suggested store requests to backend.
- Decide/report issue backend contract if not already present.
- Keep fields aligned with location policy: city/area/address/notes first, coordinates optional.

Rationale:

- Useful for launch feedback loops, but lower priority than search/favorites.

### Sprint 7.7 - Mobile/iPhone QA + UI Hardening

Scope:

- Physical iPhone/mobile checks.
- Bottom sheet safe areas.
- Keyboard behavior.
- Narrow-screen overflow.
- Offline/backend unavailable UX.

Rationale:

- Best done after feature contracts stop moving.

### Sprint 7.8 - Merchant Panel Mobile Access Review

Scope:

- Fix Merchant Panel mobile login/access if still needed.
- Do not mix with User App feature work.

Rationale:

- Roadmap calls this out as a known limitation, but it is a separate surface.

## 17. Recommended Immediate Next Sprint

Recommended immediate next sprint: **Sprint 7.1 - User App Mock/Fallback Cleanup + Contract Guardrails**

Why:

- It is low-risk and removes misleading/corrupted fallback behavior.
- It keeps the codebase honest before wiring more public APIs.
- It prevents QA confusion between real backend Arabic data and stale local mojibake strings.

Alternative if speed is preferred:

- Combine Sprint 7.1 and Sprint 7.2 only if the patch remains tightly scoped to User App search/filter surfaces and does not touch OTP/favorites/maps/share.

## 18. Files Inspected

Roadmap/docs:

- `docs/01_Product_Strategy/PROJECT_PHASES_ROADMAP.md`
- `docs/HANDOVER_INTERIM_STATUS.md`
- `docs/OFFER_LIFECYCLE.md`
- `docs/USER_APP_PUBLIC_BROWSING.md`
- `docs/04_Data_API/API_REQUIREMENTS.md`
- `docs/04_Data_API/DATA_MODEL_DRAFT.md`
- `docs/04_Data_API/SECURITY_REQUIREMENTS.md`

Flutter User App:

- `apps/user_app/lib/core/api/public_api_service.dart`
- `apps/user_app/lib/core/api/public_api_models.dart`
- `apps/user_app/lib/core/api/public_browsing_adapters.dart`
- `apps/user_app/lib/core/mock_data/mock_data.dart`
- `apps/user_app/lib/features/home/home_screen.dart`
- `apps/user_app/lib/features/deals/deals_list_screen.dart`
- `apps/user_app/lib/features/deals/deal_details_sheet.dart`
- `apps/user_app/lib/features/stores/stores_list_screen.dart`
- `apps/user_app/lib/features/stores/store_details_screen.dart`
- `apps/user_app/lib/features/search/search_screen.dart`
- `apps/user_app/lib/features/favorites/favorites_screen.dart`
- `apps/user_app/lib/features/menu/menu_screen.dart`
- `apps/user_app/lib/features/menu/request_store_screen.dart`
- `apps/user_app/lib/features/location/location_screen.dart`
- `apps/user_app/lib/core/widgets/share_options_sheet.dart`

Backend:

- `backend/src/public-api/public-api.controller.ts`
- `backend/src/public-api/public-api.service.ts`
- `backend/src/public-api/dto/public-query.dto.ts`
- `backend/src/offers/offer-publishing.service.ts`
- `backend/src/user-auth/user-auth.controller.ts`
- `backend/src/users/users.controller.ts`
- `backend/src/users/users.service.ts`
- `backend/src/merchant/merchant-api.service.ts`
- `backend/src/merchant/dto/merchant-api.dto.ts`
- `backend/src/admin/offers/admin-offers.service.ts`

## 19. Commands Run

Read-only commands only:

- `Get-Content` on the attached sprint request.
- `Get-Content` on roadmap and documentation files listed above.
- `Get-Content` on selected Flutter User App and backend source files listed above.
- `rg` searches for public API, mock data, favorites, OTP, subcategory, share, and deep-link terms.
- `Test-Path docs/archive/sprint-reports/docs/SPRINT_7_0_USER_APP_REALITY_API_CONTRACT_AUDIT.md`
- `git status --short`

Notes:

- `git status --short` reported: `fatal: not a git repository (or any of the parent directories): .git`.
- One attempted read used the wrong path, `backend/src/admin/offers/offer-publishing.service.ts`, and failed because the actual file is `backend/src/offers/offer-publishing.service.ts`.
- No builds, tests, dev servers, installs, Prisma commands, or destructive commands were run.

## 20. Explicit Confirmation of No Source Code Changes

Confirmed for this audit sprint:

- No backend behavior was modified.
- No database schema or migration was modified.
- No Flutter User App source behavior was modified.
- No Merchant Panel source behavior was modified.
- No Admin Panel source behavior was modified.
- No build, test, install, or dev server command was run.
- The only file created by this sprint is this report:
  - `docs/archive/sprint-reports/docs/SPRINT_7_0_USER_APP_REALITY_API_CONTRACT_AUDIT.md`

