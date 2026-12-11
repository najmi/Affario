# Sprint 6.3A-Fix-5 - User App Mobile UI Overflow & Bottom Sheet Audit

## Overall Status

PASS - focused User App share-sheet overflow fix applied. Manual APK verification is left to the user.

## Files Changed

- `apps/user_app/lib/core/widgets/share_options_sheet.dart`
- `docs/archive/sprint-reports/user_app/SPRINT_6_3A_FIX_5_MOBILE_UI_OVERFLOW_AUDIT_REPORT.md`

## Exact Share Sheet Widget / File Found

The overflowing sheet is implemented in:

- `apps/user_app/lib/core/widgets/share_options_sheet.dart`

It is opened by:

- `showShareDealSheet(...)`
- `showShareStoreSheet(...)`
- `showShareAffarioSheet(...)`

The offer detail sheet calls `showShareDealSheet(...)` from the offer hero share button.

## Cause of Overflow

The share sheet used a `Column(mainAxisSize: MainAxisSize.min)` directly inside a modal bottom sheet. On smaller Android screens, the preview card plus WhatsApp/Facebook/Messenger/copy options exceeded the available modal height, causing:

- `BOTTOM OVERFLOWED BY 45 PIXELS`

## Layout Fix Applied

The share sheet now uses:

- `isScrollControlled: true`
- `SafeArea(top: false)`
- `LayoutBuilder`
- `ConstrainedBox` with max height of `86%` of screen height
- `SingleChildScrollView`

This keeps the rounded top-corner design while allowing share options to scroll when the phone screen is short.

## Other Similar User App UI Areas Inspected

Inspected:

- offer details bottom sheet
- public offer detail loading/error sheet
- report issue bottom sheet
- store detail share usage
- menu share usage

## Similar Issues Fixed

No additional code changes were made beyond the shared share-options sheet. Because the store and app share flows use the same sheet, they inherit the overflow fix too.

## Similar Issues Reported as TODO

- The report-issue bottom sheet in `deal_details_sheet.dart` also uses non-scrollable content and may need the same constrained-scroll treatment later. It was not changed here because the confirmed overflow was in the share sheet, and the file contains older unrelated text cleanup concerns that should be handled separately.

## Scroll / Safe-Area Behavior

The share sheet content scrolls internally if needed. The modal remains anchored to the bottom, keeps rounded corners, and respects safe-area layout through `SafeArea`.

## iPhone / iOS Compatibility Considerations

iPhone-compatible layout considerations applied:

- no hardcoded full-screen modal height
- scrollable content for smaller screens
- safe-area-aware bottom sheet wrapper

Physical iPhone testing is still pending.

## Existing Share Options Preserved

Preserved:

- share preview card
- WhatsApp option
- Facebook option
- Messenger option when enabled
- copy link option
- existing placeholder/mock share behavior

## Public Offer / Image Behavior Preserved

No public API, offer filtering, image rendering, or offer detail data logic was changed.

## Merchant Panel Link Preserved

No menu or Merchant Panel link code was changed in this sprint.

## Commands Run

Read-only inspection commands only:

- `Get-Content`
- `rg`

No Flutter build, Flutter run, tests, backend commands, dev servers, Prisma commands, or destructive commands were run.

## Known Limitations / TODOs

- Merchant Panel mobile login did not work during founder phone testing. The founder used the PC Merchant Panel for now. This should be investigated later as a separate Merchant Panel/mobile-network/login sprint.
- Possible later investigation areas:
  - Merchant Panel frontend may still use `localhost` instead of PC IP in some mobile scenario.
  - Windows Firewall / port `3001` access.
  - CORS or auth cookie/localStorage behavior on mobile browser.
  - Next.js dev server access from phone.
  - Mobile browser compatibility/responsiveness of Merchant Panel login page.
- Report-issue bottom sheet should be revisited in a later small UI-safe-area cleanup.

## UX/Product Opportunities

1. Later create a reusable responsive bottom sheet component.
2. Later test all User App bottom sheets against small Android and iPhone safe areas.
3. Later add native share sheet integration if needed.
4. Later create a UI checklist for Android/iOS before release.
5. Later fix Merchant Panel mobile login/responsiveness as a separate sprint.

## Manual APK Verification Steps

1. Open an offer in the User App APK.
2. Tap share.
3. Confirm the share sheet opens without a Flutter overflow warning.
4. Confirm WhatsApp, Facebook, Messenger, and copy link are visible or reachable by scrolling.
5. Confirm the preview card remains visible.
6. Confirm the offer details bottom sheet still works.
7. Confirm public offers/images still work.
8. Confirm the Merchant Panel link in the menu still exists.

## Scope Compliance

- `backend`: not modified.
- `apps/merchant_panel`: not modified.
- `apps/admin_panel`: not modified.
- `database schema/migrations`: not modified.
- No destructive command was used.
- Affario spelling preserved.

## Final Recommendation

Manual verify on the Android APK. If the share sheet scrolls without overflow on the phone, accept Sprint 6.3A-Fix-5.
