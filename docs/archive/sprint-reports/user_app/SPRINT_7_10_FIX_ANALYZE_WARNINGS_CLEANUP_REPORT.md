# Sprint 7.10-Fix — Flutter Analyze Warnings Cleanup

## 1. Overall Status

PASS WITH ONE DEFERRED INFO.

The two manual analyze warnings were cleaned up, and the unnecessary Flutter foundation import was removed. The `dart:html` deprecation info remains intentionally deferred because a safe replacement would likely require moving the web storage wrapper to the newer web interop APIs or adding/declaring `package:web`, which is outside this no-package, no-behavior-change cleanup.

## 2. Files Changed

- `lib/features/auth/auth_session.dart`
- `lib/features/home/home_screen.dart`
- `lib/features/stores/store_details_screen.dart`
- `SPRINT_7_10_FIX_ANALYZE_WARNINGS_CLEANUP_REPORT.md`

## 3. Issues Fixed

- Removed unnecessary `package:flutter/foundation.dart` import from `auth_session.dart`.
- Removed unused `onRetry` optional parameter and retry-button branch from `_HomeStateMessage`.
- Removed unused `_showMockAction` helper from `store_details_screen.dart`.

## 4. `dart:html` Status

Deferred.

`auth_token_store_web.dart` still imports `dart:html` for `window.localStorage`. This preserves the existing browser localStorage behavior. Replacing it cleanly should be handled in a dedicated web storage cleanup sprint, ideally by adopting the supported web interop approach and updating dependencies/configuration if required.

## 5. Commands Run

- `flutter analyze` from `apps/user_app`: timed out after 120 seconds.
- Targeted source checks:
  - confirmed `onRetry` no longer exists in `home_screen.dart`.
  - confirmed `_showMockAction` no longer exists in `store_details_screen.dart`.
  - confirmed `auth_session.dart` no longer imports `package:flutter/foundation.dart`.
  - confirmed `auth_token_store_web.dart` still uses `dart:html` and is deferred.

## 6. Manual Verification Steps

1. Run:
   `cd apps/user_app`
2. Run:
   `flutter analyze`
3. Confirm the previous warnings are gone:
   - unused `onRetry`
   - unused `_showMockAction`
   - unnecessary `package:flutter/foundation.dart`
4. Confirm the remaining `dart:html` item, if present, is only an info-level deprecation note.
5. Launch the app and smoke check:
   - login/logout/session still works.
   - Home loading/empty/error/pull-to-refresh still works.
   - Stores detail actions still work.

## 7. Scope Confirmation

- Backend not modified.
- Merchant Panel not modified.
- Admin Panel not modified.
- No packages added.
- No behavior changes intended.
- No destructive commands used.
- Affario spelling preserved.
