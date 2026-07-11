# Affario User App

Flutter mobile app workspace for the Affario MVP user experience.

## Implemented in Sprint 1

- Material app shell with title `Affario`.
- Arabic RTL direction and Arabic mock UI text.
- Centralized light theme.
- Final bottom navigation order:
  - القائمة
  - المفضلة
  - الرئيسية
  - المتاجر
  - العروض
- Static Home screen following the approved direction.
- Static Store Details screen following the approved direction.
- Deal Details bottom sheet component.
- Placeholder screens for Deals, Stores, Favorites, Menu, Search, Location,
  Login, OTP, and Request Store.
- Reusable widgets:
  - `DealCard`
  - `StoreCard`
  - `CategoryCard`
  - `SmartChip`
  - `EmptyState`
  - `AppSectionHeader`
- Mock data for deals, stores, categories, and Tripoli areas.

## Sprint 1.0B visual alignment

- Improved Home visual density and mobile-like max width on web.
- Reworked category cards with Material icons, soft shadows, and colored
  category accents.
- Reworked the campaign banner with a promotional blue gradient, gold tag
  accent, and `تصفح العروض` CTA.
- Reworked smart chips with selected blue fill and soft outlined inactive
  states.
- Reworked deal cards to use large gradient image placeholders, red discount
  badges, and image-led hierarchy.
- Polished the Deal Details bottom sheet with a large visual placeholder,
  floating favorite/share buttons, stronger spacing, and rounded top corners.
- Restored clean Arabic text in the static/mock user app screens.

## Sprint 1.1 missing screens and states

- Deals List and Stores List now use mock search fields, chips, filters, cards,
  and empty states.
- Search now includes pre-search history, popular terms, seasonal suggestions,
  category suggestions, and mock results tabs.
- Favorites now includes logged-out and logged-in mock states.
- Menu now includes the user card plus links for login, location, merchant info,
  request store, support, about, and policies.
- Request Store, Login, OTP, and Location / Area Selection now have static mock
  UI flows.
- Deal Details now includes a Report Issue bottom sheet with mock reasons and a
  local success state.
- Navigation is wired between the mock screens, Store Details, and Deal Details.
- No backend, API, database, real auth, or network image code has been added.

## Sprint 1.2 sharing and growth hooks

- Added mock Share Deal sheet from Deal Details.
- Added mock Share Store sheet from Store Details and Stores List cards.
- Added mock Share Affario sheet from Menu.
- Added mock deal and store IDs for share URLs.
- Improved Stores List cards with active deal count, follow action, share
  action, and clearer open-details affordance.
- Improved Favorites logged-out value proposition and logged-in empty state.
- Improved Request Store copy and success state.
- Improved empty states for no deals, no stores, and no search results.
- Added mock Deal Details reminder helper and snackbar.
- All sharing remains static/mock-only. Native sharing and backend persistence
  remain future work.

## Sprint 1.3 conversion actions and UX gaps

- Verified mock Deal sharing from Deal Details.
- Verified mock Store sharing from Store Details and Stores List cards.
- Added visible Deal Details conversion actions:
  WhatsApp, Call, Location, Share, and Save.
- Added visible Store Details conversion actions:
  Follow, WhatsApp, Call, Location, Share, and Branches/Location.
- Added mock snackbar behavior for conversion actions.
- Improved Store List card wording and active-deals count labels.
- Removed visible Favorites debug login text.
- Improved the Store Details incomplete-location empty state.
- Confirmed Request Store success messaging and actions.
- All conversion actions remain static/mock-only. Native deep links, sharing,
  reminders, follows, saved deals, and backend persistence remain future work.

## Sprint 1.3B final shell cleanup

- User App UI Shell v1 is now complete.
- Stores List and Deals List empty states now appear only when their visible
  mock result lists are empty.
- Search no-results now appears only inside result tabs with no mock matches,
  not in the default pre-search state or below existing results.
- Conversion action mock feedback was verified for deal, store, and sharing
  actions.
- No backend, API, auth, database, or native integration was added.

## Current structure

- `lib/main.dart` - App entry point.
- `lib/app` - App shell, router, and theme.
- `lib/core` - Constants, mock data, and reusable widgets.
- `lib/features` - Feature screens.
- `lib/l10n` - Reserved localization folder.
- `assets/images` - Future image assets.
- `assets/icons` - Future icon assets.
- `test` - Future Flutter tests.

## What remains mock/static

- No backend or API calls.
- No real authentication or OTP verification.
- No database access.
- No real image storage.
- All deals, stores, categories, and areas are local mock data.
- Buttons and forms are UI placeholders only.

## Run locally

From this folder:

```powershell
flutter pub get
flutter run
```

To analyze:

```powershell
flutter analyze
```

## Approved UI base

Home, Store Details, and Deal Details must continue to follow:

- `docs/03_UX_UI/APPROVED_UI_REFERENCE.md`
- `design/approved_references/`

Do not redesign these screens from scratch.

## Next recommended sprint

Sprint 2.0 - Merchant Web Panel Shell.
