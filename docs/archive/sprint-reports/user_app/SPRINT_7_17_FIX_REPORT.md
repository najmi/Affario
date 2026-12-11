# Sprint 7.17-Fix - Search Alias Label Accuracy + Full Category Filters Regression + Auth Hint Polish

## Overall Status

FIX APPLIED WITH TOOLING VERIFICATION GAP

The focused User App fixes are implemented. `dart format` and `flutter analyze` were attempted, but both timed out in this Codex environment before producing useful diagnostics.

## Files Changed

- `lib/core/models/category_display_config.dart`
- `lib/features/deals/deals_list_screen.dart`
- `lib/features/stores/stores_list_screen.dart`
- `lib/features/search/search_screen.dart`
- `lib/features/auth/login_screen.dart`
- `lib/features/auth/otp_screen.dart`

## Root Cause of Wrong `مقاهي` Labels

Sprint 7.17 recognized aliases such as `ملابس`, `موبايل`, and `غسالة`, then removed the alias from the backend query. If the alias could not be matched to a backend category ID, the request could become too broad and return unrelated default results. Those results then displayed the adapter-mapped backend category, often `مقاهي`.

## Alias Display Label Fix

The category config now separates user-facing aliases from backend MVP bucket matching.

Display aliases still resolve to precise labels:

- `ملابس`, `أحذية` -> `ملابس وأناقة`
- `موبايل`, `لابتوب` -> `موبايل وكمبيوتر`
- `غسالة`, `ثلاجة` -> `أجهزة منزلية`
- `قهوة` -> `مقاهي`

Backend matching now maps approved display categories onto broad existing backend buckets only for fetching/filtering, while visible card labels prefer the resolved approved display label.

If a category alias cannot be mapped to a backend category ID, the app keeps the original text query instead of stripping it and fetching unrelated default results.

## Offers Category Filter

The central config contains all 18 approved display categories. The Offers filter still shows a `كل الفئات` clear row plus the approved display category options generated from the central config.

## Stores Category Filter

The Stores filter uses the same central config and backend bucket matching, preserving the full approved category set.

## Auth Hint Styling

Updated visual hint styling only:

- Phone number hint `0912345678` now uses muted light gray.
- Verification code hint `000000` now uses muted light gray.
- Typed input text remains unchanged and readable.

No auth, OTP, session, or storage logic was changed.

## Numeric-Only Search Behavior

Numeric-only search remains regular text search. It is not converted into threshold filtering.

This means:

- `10` is treated as text search.
- `20` is treated as text search and may match text/labels containing `20`.
- No minimum discount threshold is applied unless `%` or `٪` is present.

## Percent Threshold Confirmation

Percent queries continue to use minimum discount threshold behavior:

- `10%`
- `%10`
- `١٠٪`
- `٪١٠`

## Commands Run

- `dart format ...` on touched Dart files: timed out after 120 seconds.
- `flutter analyze`: timed out after 180 seconds.
- Static `rg` and PowerShell checks for category count and forbidden asset usage.

## Manual QA Checklist

1. Run `flutter analyze`.
2. Search `ملابس`; cards should not show `مقاهي` and should show `ملابس وأناقة` where category intent applies.
3. Search `أحذية`; verify `ملابس وأناقة`.
4. Search `موبايل`; verify `موبايل وكمبيوتر`.
5. Search `لابتوب`; verify `موبايل وكمبيوتر`.
6. Search `غسالة`; verify `أجهزة منزلية`.
7. Search `قهوة`; verify `مقاهي`.
8. Open Offers category filter and confirm all approved categories are available.
9. Open Stores category filter and confirm all approved categories are available.
10. Confirm phone and OTP hints are light muted gray while typed text remains dark.
11. Confirm `10%`, `%10`, `١٠٪`, and `٪١٠` still work as minimum discount threshold searches.
12. Confirm numeric-only `10` and `20` are regular text searches, not threshold searches.
13. Confirm Home selected category persistence still works after refresh.

## Scope Compliance

- Backend not modified.
- Database not modified.
- Merchant Panel not modified.
- Admin Panel not modified.
- No packages added.
- No image category assets added or used.
- No `flutter_svg`.
- No auth/session/storage behavior changes.
- No favorites logic changes.
- Affario spelling preserved.

## Final Recommendation

Run local `flutter analyze` and Chrome smoke QA. If those pass, accept Sprint 7.17-Fix.
