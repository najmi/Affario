# Sprint 7.21 - Android Pilot Release Candidate QA Report

## 1. Overall Status

PASS WITH MANUAL DEVICE QA REQUIRED.

Small release-candidate fixes were applied only in the Flutter User App. The patch improves auth input readability and makes the app-controlled share sheet explicitly dismissible by outside tap and drag. No feature work, backend work, package changes, or redesign was performed.

`dart format` and `flutter analyze` were attempted, but both timed out in this workspace during Codex execution. Manual verification should rerun them locally before accepting the Android pilot candidate.

## 2. Files Changed

- `apps/user_app/lib/features/auth/login_screen.dart`
- `apps/user_app/lib/features/auth/otp_screen.dart`
- `apps/user_app/lib/core/widgets/share_options_sheet.dart`
- `docs/archive/sprint-reports/user_app/SPRINT_7_21_ANDROID_PILOT_RC_QA_REPORT.md`

## 3. Final RC QA Summary

Static RC checks were performed for the requested high-risk content and implementation issues:

- No `Image.asset` category icon usage found.
- No `flutter_svg` usage found.
- No `assets/icons/categories` usage found.
- No incorrect single-f product spelling found in the scanned User App source.
- The only `????` match is inside `public_browsing_adapters.dart` as a sanitizer guard that prevents repeated question-mark placeholders from reaching UI.
- Existing `dart:html` imports remain in web storage files as previously accepted non-blocking technical debt.

Manual visual QA is still required for Android device behavior, browser navigation, and real backend data surfaces.

## 4. Auth Text-Size Polish Summary

- Phone input typed text now uses a stronger readable `titleMedium` style.
- OTP input typed text now uses a larger `headlineSmall` style with dark color and bold weight.
- Hint text remains light muted gray.
- Auth validation, OTP request, OTP verify, session, and storage behavior were not changed.

## 5. Share Dismiss Behavior Investigation

The share UI is app-controlled Flutter UI using `showModalBottomSheet`, not a native/system share sheet. That means dismiss behavior can safely be controlled by the app.

## 6. Share Dismiss Fix

- `isDismissible: true` was added explicitly.
- `enableDrag: true` was added explicitly.
- Existing drag-to-dismiss behavior remains.
- Tapping outside the share sheet/scrim should dismiss it.
- Share actions and placeholder share behavior were not redesigned.
- Offer share text was lightly cleaned so expiry text is not double-prefixed.

## 7. Navigation Smoke QA Summary

Manual QA should verify:

- Home -> Offer details -> close/back.
- Home -> Store details if available -> back.
- Offers -> Offer details -> close/back.
- Stores -> Store details -> back.
- Search -> Result -> Details -> back.
- Favorites -> saved item -> Details -> back if available.
- Menu -> Help & Support -> back.
- Bottom navigation remains usable and does not cover important content.

## 8. Search/Category Regression Confirmation

No search or category behavior was changed in this sprint.

Static checks confirmed no category image assets or SVG category icon implementation was introduced. The accepted 18-category display configuration and existing search alias behavior were left untouched.

Manual QA should still verify:

- Search aliases from Sprint 7.17/7.20 still work.
- Percent threshold queries still work.
- Offers and Stores full category filters still show all 18 approved categories.
- Legacy/internal labels do not appear in user-facing filters.

## 9. Content Safety Cleanup Summary

No broad content rewrite was needed. Existing display sanitization remains in place for:

- repeated question marks,
- `null`,
- `undefined`,
- raw JSON-like text,
- invalid display text,
- oversized expiry text via capped expiry wording.

## 10. Android Readiness Notes

- No Android Gradle files were changed.
- No signing files were changed.
- No app ID/package name changes were made.
- No new dependencies were added.
- No platform-specific risky code was added.
- Android APK/device QA remains a manual step.

## 11. Flutter Analyze Result

Attempted:

```powershell
flutter analyze
```

Result: TIMEOUT after approximately 185 seconds in `apps/user_app`.

No analyzer output was available before timeout. Please rerun manually.

## 12. Commands Run

```powershell
rg -n "share|Share|showModalBottomSheet|showDialog|showMenu|showCupertinoModalPopup" apps/user_app/lib/features apps/user_app/lib/core
rg -n "\?\?\?\?+|undefined|null|Ø|Ù|<single-f spelling variants>|Image\.asset|flutter_svg|assets/icons/categories" apps/user_app/lib
rg -n "Image\.asset|flutter_svg|assets/icons/categories|<single-f spelling variants>" apps/user_app/lib apps/user_app/pubspec.yaml
rg -n "\?\?\?\?+|Ø|Ù" apps/user_app/lib/features/auth apps/user_app/lib/core/widgets/share_options_sheet.dart apps/user_app/lib/features/home apps/user_app/lib/features/deals apps/user_app/lib/features/stores apps/user_app/lib/features/search apps/user_app/lib/features/favorites apps/user_app/lib/features/menu apps/user_app/lib/core/widgets apps/user_app/lib/core/api/public_browsing_adapters.dart apps/user_app/lib/core/models/category_display_config.dart
rg -n "dart:html|flutter_svg|Image\.asset" apps/user_app/lib apps/user_app/pubspec.yaml
dart format apps/user_app/lib/features/auth/login_screen.dart apps/user_app/lib/features/auth/otp_screen.dart apps/user_app/lib/core/widgets/share_options_sheet.dart
flutter analyze
```

`dart format` timed out after approximately 121 seconds.
`flutter analyze` timed out after approximately 185 seconds.

## 13. Manual QA Checklist

- PASS: Auth input text-size polish applied.
- PASS: Hint style remains light muted gray.
- PASS: Share sheet is Flutter-controlled.
- PASS: Share sheet dismiss behavior explicitly configured.
- PASS: No package added.
- PASS: No category image assets introduced.
- PASS: No `flutter_svg` introduced.
- PASS: No product spelling regression found in scanned User App files.
- PASS: Backend/database/panels not modified by this sprint.
- PENDING: Manual Chrome run.
- PENDING: Manual Android device QA.
- PENDING: Manual `flutter analyze`.
- PENDING: Manual offer/store/search/navigation smoke tests.

## 14. Known Limitations

- Codex could not complete `dart format` or `flutter analyze` due command timeouts in this workspace.
- Android device QA and APK build were intentionally not run.
- Existing `dart:html` web storage deprecation remains deferred as previously accepted.

## 15. Post-Pilot Backlog

Smart Search Expansion remains deferred:

- كافي / لاتيه / عصير / كريب / وافل / دونات
- typo tolerance
- no-results suggestions
- smarter store/category recommendations

## 16. Scope Compliance

- Backend not modified.
- Database not modified.
- Merchant Panel not modified.
- Admin Panel not modified.
- No packages added.
- No dependency upgrades.
- No auth/session/storage logic changes.
- No favorites logic changes.
- No image category assets.
- No `flutter_svg`.
- No Android Gradle/signing/package changes.
- No destructive commands.
- Product spelling remains Affario.

## 17. Final Recommendation

Ready for manual Android device QA after rerunning `dart format` and `flutter analyze` locally.
