# Sprint 6.3A-Fix-4 - Merchant Panel Link in User App Menu

## Overall Status

PASS - focused User App menu link patch applied. Manual APK verification is left to the user.

## Files Changed

- `apps/user_app/lib/core/api/api_config.dart`
- `apps/user_app/lib/features/menu/menu_screen.dart`
- `apps/user_app/pubspec.yaml`
- `docs/archive/sprint-reports/user_app/SPRINT_6_3A_FIX_4_MERCHANT_PANEL_LINK_REPORT.md`

## Where the Menu Item Was Added

The existing merchant placeholder row in `MenuScreen` was converted into a real menu item:

- Label: `لوحة التاجر`
- Subtitle: `افتح لوحة إدارة العروض للتاجر`
- Icon: `Icons.storefront_outlined`

It remains inside the User App `القائمة` tab.

## Config / Dart Define Used

Added:

- `AFFARIO_MERCHANT_PANEL_URL`

Location:

- `ApiConfig.merchantPanelUrl`

## Default Fallback URL

Default local development fallback:

- `http://localhost:3001`

Manual APK testing should pass:

- `--dart-define=AFFARIO_MERCHANT_PANEL_URL=http://<PC_IP>:3001`

## How the URL Is Opened

The menu item calls `launchUrl()` with:

- `LaunchMode.externalApplication`

This opens the Merchant Panel externally in the phone browser. No WebView was added.

## Package Added

Added:

- `url_launcher: ^6.3.1`

Reason: the User App did not have an existing mobile-safe external URL launcher, and opening the Merchant Panel from an APK requires platform URL launching support.

## Failure Behavior

If the configured URL is invalid or cannot be opened, the app shows:

- `تعذر فتح لوحة التاجر حالياً`

## Existing User App Public Browsing Preserved

No changes were made to:

- home public browsing
- offers tab
- stores pages
- offer details bottom sheet
- public images
- placeholder behavior
- public filtering
- bottom navigation structure
- authentication

## Commands Run

Read-only inspection commands only:

- `Get-Content`
- `rg`
- `Get-ChildItem`
- `Select-String`

No Flutter build, Flutter run, tests, dev servers, backend commands, Prisma commands, or destructive commands were run.

## Known Limitations / TODOs

- The link is intentionally visible in the public menu for local founder testing.
- Real phone testing requires the phone and PC to be on the same Wi-Fi.
- The local Merchant Panel must be started with backend URL configured to the PC IP.
- Production should use a real Merchant Panel domain later.

## UX/Product Opportunities

1. Later show Merchant Panel link only for merchant users or under a dedicated `للتجار` section.
2. Later open the production Merchant Panel domain instead of a local IP.
3. Later add `اطلب إدارة هذا المتجر` as a separate flow from direct Merchant Panel access.
4. Later add an onboarding page for merchants before opening the panel.

## Manual APK Build Command

Use `<PC_IP>` from `ipconfig`:

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\apps\user_app"
flutter build apk --debug --dart-define=AFFARIO_API_BASE_URL=http://<PC_IP>:3000 --dart-define=AFFARIO_MERCHANT_PANEL_URL=http://<PC_IP>:3001
```

## Manual Verification Steps

1. Start backend on the PC.
2. Start Merchant Panel on port `3001`.
3. Build/install the debug APK with both dart defines.
4. Open the User App.
5. Go to `القائمة`.
6. Tap `لوحة التاجر`.
7. Confirm the phone browser opens `http://<PC_IP>:3001`.
8. Confirm public offers, uploaded images, and offer details still work.

## Scope Compliance

- `backend`: not modified.
- `apps/merchant_panel`: not modified.
- `apps/admin_panel`: not modified.
- `database schema/migrations`: not modified.
- No destructive command was used.
- Affario spelling preserved.

## Final Recommendation

Manual verify on the debug APK with the PC IP dart defines. If the Merchant Panel opens externally from `القائمة`, accept Sprint 6.3A-Fix-4.
