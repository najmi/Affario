# Sprint 6.3A-Fix-3 - User App Placeholder & Mojibake Cleanup

## Overall Status

PASS - focused User App placeholder cleanup applied. Manual verification is left to the user.

## Files Changed

- `apps/user_app/lib/features/deals/deal_details_sheet.dart`
- `apps/user_app/lib/features/stores/store_details_screen.dart`
- `docs/archive/sprint-reports/user_app/SPRINT_6_3A_FIX_3_PLACEHOLDER_MOJIBAKE_CLEANUP_REPORT.md`

## Corrupted Placeholder Strings Found

Found and fixed:

- Offer detail no-image hero placeholder: `??? ????`
- Store detail empty offers title: `?? ???? ???? ????`

The offer cards and home cards already had icon/gradient placeholders with no large no-image text.

## Replacement Behavior

Offer detail no-image placeholder:

- Changed to icon-only gradient placeholder.
- No large text is shown inside the image area.

Store detail empty offers state:

- Replaced corrupted title with readable Arabic:
  `لا توجد عروض حالياً`

## Screens / Widgets Affected

- Offer detail bottom sheet: no-image hero placeholder is now clean and icon-only.
- Store detail page: empty store-offers message title is readable Arabic.
- Offer cards: unchanged, already clean icon/gradient fallback.
- Home cards: unchanged, already clean icon/gradient fallback.

## Real Image Rendering Preserved

Yes. `AffarioNetworkImage` behavior was not changed. Offers with `imageUrl` should continue to render uploaded images.

## Placeholder Fallback Preserved

Yes. Missing or failed images still fall back to the existing gradient/icon placeholder.

## Public Filtering Preserved

Yes. No public API calls, filtering, publishing logic, or data mapping behavior was changed.

## Commands Run

Read-only inspection commands only:

- `Get-Content`
- `rg`
- `Select-String`
- short Python read-only scans for literal `???` and Unicode-safe string inspection

No build, test, dev server, browser, emulator, APK, backend, Prisma, or destructive command was run.

## Known Limitations / TODOs

- This was not a broad app-wide Arabic text audit.
- Some older UI strings outside the focused offer/detail placeholder path may still deserve a separate cleanup sprint.
- Manual verification should confirm the placeholder looks good on the target Chrome/APK viewports.

## UX/Product Opportunities

1. Add category-specific fallback images later.
2. Add image shimmer/loading state later.
3. Add backend thumbnails later.
4. Add Arabic text cleanup audit later across all User App screens.
5. Add image quality guidance for merchants.

## Manual Verification Steps

1. Start backend:
   `npm.cmd run start:dev`
2. Start User App:
   `flutter run -d chrome --dart-define=AFFARIO_API_BASE_URL=http://localhost:3000`
3. Open an offer with an uploaded image and confirm the real image still renders.
4. Open an offer without an image and confirm no `???? ???` text appears.
5. Open offer detail and confirm the no-image placeholder is clean.
6. Open store detail and confirm empty offer state text is readable Arabic if no store offers exist.
7. Confirm public filtering and Arabic RTL layout remain unchanged.

## Scope Compliance

- `backend`: not modified.
- `apps/merchant_panel`: not modified.
- `apps/admin_panel`: not modified.
- `database schema/migrations`: not modified.
- No destructive command was used.
- Affario spelling preserved.

## Final Recommendation

Manual verify the User App in Chrome/APK. If offers without images no longer show `???? ???`, accept Sprint 6.3A-Fix-3.
