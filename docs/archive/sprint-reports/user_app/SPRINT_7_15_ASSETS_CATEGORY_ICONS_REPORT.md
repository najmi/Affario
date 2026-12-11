# Sprint 7.15-Assets - Category Icon Asset Integration

## Overall Status

PASS WITH MANUAL QA REQUIRED.

The temporary Flutter/Material category icons now prefer the approved local WebP category icon assets. The existing Flutter-rendered category cards, Arabic labels, selected state, Home horizontal scroll, filtering behavior, educational banners, and Help & Support entry were preserved.

## Files Changed

- `apps/user_app/assets/icons/categories/cat_all.webp`
- `apps/user_app/assets/icons/categories/cat_cafes.webp`
- `apps/user_app/assets/icons/categories/cat_restaurants.webp`
- `apps/user_app/assets/icons/categories/cat_daily_shopping.webp`
- `apps/user_app/assets/icons/categories/cat_health_pharmacy.webp`
- `apps/user_app/assets/icons/categories/cat_beauty_care.webp`
- `apps/user_app/assets/icons/categories/cat_bakery_sweets.webp`
- `apps/user_app/assets/icons/categories/cat_fashion.webp`
- `apps/user_app/assets/icons/categories/cat_electronics.webp`
- `apps/user_app/assets/icons/categories/cat_mobile_computer.webp`
- `apps/user_app/assets/icons/categories/cat_home_appliances.webp`
- `apps/user_app/assets/icons/categories/cat_home.webp`
- `apps/user_app/assets/icons/categories/cat_services.webp`
- `apps/user_app/assets/icons/categories/cat_cars.webp`
- `apps/user_app/assets/icons/categories/cat_fitness.webp`
- `apps/user_app/assets/icons/categories/cat_entertainment.webp`
- `apps/user_app/assets/icons/categories/cat_education.webp`
- `apps/user_app/assets/icons/categories/cat_pets.webp`
- `apps/user_app/pubspec.yaml`
- `apps/user_app/lib/core/widgets/category_card.dart`
- `docs/archive/sprint-reports/user_app/SPRINT_7_15_ASSETS_CATEGORY_ICONS_REPORT.md`

## Asset ZIP Contents Found

The attached ZIP contained:

- 18 `.webp` category icons.
- `MANIFEST.csv`
- `README_FOR_CODEX.md`

Only the 18 `.webp` files were copied into the app runtime assets.

## Final Asset Location

```text
apps/user_app/assets/icons/categories/
```

## Final Asset Filenames

```text
cat_all.webp
cat_cafes.webp
cat_restaurants.webp
cat_daily_shopping.webp
cat_health_pharmacy.webp
cat_beauty_care.webp
cat_bakery_sweets.webp
cat_fashion.webp
cat_electronics.webp
cat_mobile_computer.webp
cat_home_appliances.webp
cat_home.webp
cat_services.webp
cat_cars.webp
cat_fitness.webp
cat_entertainment.webp
cat_education.webp
cat_pets.webp
```

All files were small WebP assets, approximately 4.5 KB to 10.9 KB each.

## Asset Registration

`pubspec.yaml` now includes:

```yaml
flutter:
  assets:
    - assets/images/
    - assets/icons/
    - assets/icons/categories/
```

Existing asset entries were preserved. No packages were added.

## Category-to-Asset Mapping

`CategoryCard` maps category icon keys to assets:

- `all`, `grid` -> `cat_all.webp`
- `coffee`, `cafe`, `cafes` -> `cat_cafes.webp`
- `restaurant`, `restaurants` -> `cat_restaurants.webp`
- `daily`, `cart`, `daily_shopping` -> `cat_daily_shopping.webp`
- `pharmacy`, `health`, `health_pharmacy` -> `cat_health_pharmacy.webp`
- `beauty`, `beauty_care` -> `cat_beauty_care.webp`
- `bakery`, `bakery_sweets` -> `cat_bakery_sweets.webp`
- `fashion` -> `cat_fashion.webp`
- `electronics` -> `cat_electronics.webp`
- `mobile`, `mobile_computer` -> `cat_mobile_computer.webp`
- `appliances`, `home_appliances` -> `cat_home_appliances.webp`
- `home` -> `cat_home.webp`
- `services` -> `cat_services.webp`
- `car`, `cars` -> `cat_cars.webp`
- `fitness` -> `cat_fitness.webp`
- `entertainment` -> `cat_entertainment.webp`
- `education` -> `cat_education.webp`
- `pets` -> `cat_pets.webp`

Backend category IDs and names were not changed.

## CategoryCard Implementation Summary

- `CategoryCard` still draws the card, rounded corners, selected state, and Arabic label in Flutter.
- Only the icon inside the card is now loaded through `Image.asset`.
- Asset path pattern:

```text
assets/icons/categories/<filename>.webp
```

- Asset display uses `BoxFit.contain`.
- Compact icon display size is about 42 px.
- Non-compact display size is about 50 px.

## Fallback Behavior

If an asset path is not mapped or an asset fails to load:

- `CategoryCard` falls back to the existing lightweight Flutter icon logic.
- Services retains the previous custom faceless worker fallback.
- The UI should not crash because of a missing icon.

No missing assets were found during inspection.

## Visual Tuning

Small tuning only:

- Icon container increased slightly from 44 px to 48 px in compact mode.
- Asset image display size set to 42 px in compact mode.
- Existing card dimensions, labels, selected state, and horizontal scrolling behavior were otherwise preserved.

## Preserved Behavior

The sprint did not intentionally change:

- Home `الكل`.
- Category selection/filtering.
- Home refresh behavior.
- Search logic.
- Favorites.
- Auth/session/storage.
- Educational banner content.
- Help & Support.
- Bottom navigation.

## Performance Notes

- Local WebP assets are used.
- No remote icons.
- No base64 embedded images.
- No large poster/contact-sheet image.
- No PNG/JPG category assets.
- No packages added.
- No animations added.

## Commands Run

- `Get-Content` on the sprint request attachment.
- ZIP inspection with `.NET System.IO.Compression`.
- Extracted only expected 18 WebP files from:
  - `C:\Users\nfarh\Downloads\affario_category_icons_webp_512.zip`
- `Get-ChildItem` to confirm final asset names and sizes.
- `rg` inspections for:
  - asset registration
  - category asset mapping
  - PNG/JPG/contact-sheet references
  - affected icon keys

Not run:

- No Flutter build/APK.
- No backend server.
- No database commands.
- No package install.
- No destructive commands.

## Manual Verification Steps

1. Run:

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\apps\user_app"
flutter analyze
```

2. Start backend:

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\backend"
npm.cmd run start:dev
```

3. Start User App Chrome:

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\apps\user_app"
flutter run -d chrome --dart-define=AFFARIO_API_BASE_URL=http://localhost:3000 --dart-define=AFFARIO_MERCHANT_PANEL_URL=http://localhost:3001
```

4. Home visual QA:

- confirm new asset icons appear.
- confirm temporary Material/code icons are no longer used for the 18 mapped categories.
- confirm all 18 categories are horizontally scrollable.
- confirm card size is still compact.
- confirm labels are readable.
- confirm selected state still works.
- confirm `الكل` returns all offers.
- select `مقاهي`, refresh, selected category remains.
- confirm educational banners still appear.
- confirm offers still appear.

5. Search QA:

- open Search.
- confirm category suggestions, if shown, use the same visual icon style if applicable.
- test:
  - `50%`
  - `قهوة`
  - `قهوة 50% طرابلس`
  - `50% قهوة بنغازي`

6. Favorites/auth QA:

- save/remove favorite still works.
- login/logout still works if practical.

7. Performance visual QA:

- scroll category row several times.
- scroll Home.
- confirm no visible lag.
- confirm no broken/missing icons.
- confirm no giant poster/contact-sheet appears.

## Known Limitations

- Runtime visual QA is still required to confirm Flutter Web/Android renders WebP icons as expected on target devices.
- If a future backend category uses a new icon key, it will fall back to the lightweight Flutter icon until mapped.

## Scope Compliance

- Backend not modified.
- Merchant Panel not modified.
- Admin Panel not modified.
- Database not modified.
- No packages added.
- No PNG/JPG category assets added.
- No poster/contact-sheet image added.
- No remote icons added.
- Search logic not changed.
- Favorites/auth not changed.
- Secure storage preserved.
- No destructive commands used.
- Product spelling remains Affario.

## Recommended Next Sprint

`Sprint 7.16 - Pilot Visual QA Fixes + Category Mapping Follow-Up`
