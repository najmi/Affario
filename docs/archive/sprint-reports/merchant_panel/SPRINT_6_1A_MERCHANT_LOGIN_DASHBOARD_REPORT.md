# Sprint 6.1A - Merchant Panel Login + Read-Only Dashboard

## Overall status

PASS WITH MANUAL VERIFICATION REQUIRED

The Merchant Panel now supports the smallest useful real backend flow:

merchant login -> authenticated read-only dashboard -> view store/profile data -> view branches -> view offers -> logout.

The app in this repository is a Next.js/React Merchant Panel, not Flutter. No Flutter `pubspec.yaml` exists under `apps/merchant_panel`, so this sprint was implemented in the existing Next.js structure.

## Files changed

- `apps/merchant_panel/src/app/page.tsx`
- `apps/merchant_panel/src/app/login/page.tsx` indirectly reuses `/`
- `apps/merchant_panel/src/app/dashboard/page.tsx`
- `apps/merchant_panel/src/app/layout.tsx`
- `apps/merchant_panel/src/app/globals.css`
- `apps/merchant_panel/src/components/MerchantLayout.tsx`
- `apps/merchant_panel/src/lib/api.ts`
- `apps/merchant_panel/src/lib/session.ts`
- `apps/merchant_panel/README.md`
- `docs/archive/sprint-reports/merchant_panel/SPRINT_6_1A_MERCHANT_LOGIN_DASHBOARD_REPORT.md`

## Implemented flow

- Arabic RTL merchant login screen.
- Real `POST /auth/login` integration.
- Access token saved in browser `localStorage`.
- Dashboard redirects to login if no token exists.
- Dashboard loads real merchant data after login.
- Dashboard shows store summary, branches, and offers in read-only mode.
- Logout calls `POST /auth/logout` when possible, clears local session, and returns to login.
- Expired/invalid token clears the session and returns to login.

## APIs wired

- `POST /auth/login`
- `POST /auth/logout`
- `GET /merchant/me`
- `GET /merchant/store`
- `GET /merchant/branches`
- `GET /merchant/offers`

No create/edit/submit/upload APIs were wired.

## Session/token storage

Session storage uses browser `localStorage` with key:

```text
affario.merchant.session
```

Stored fields:

- `accessToken`
- `refreshToken` if returned by backend
- `savedAt`

This is intentionally simple for local Flutter Web/Next local development style testing and lets the session survive browser refresh. Logout clears the stored session.

## API response assumptions

The client expects standard Affario envelopes:

```json
{
  "success": true,
  "data": {},
  "requestId": "..."
}
```

Merchant endpoints are parsed defensively:

- `/merchant/me` returns profile, role, permissions, and assigned store.
- `/merchant/store` returns store fields and optional `branchCount`.
- `/merchant/branches` returns an array.
- `/merchant/offers` returns an array.

Missing optional fields render as readable Arabic fallback text instead of crashing.

## Packages added

None.

## Known limitations / TODOs

- Manual browser verification is still required against a running backend.
- The existing app has older mock routes such as `/deals/new`, `/analytics`, and `/store-profile`; this sprint did not expand them or wire mutation behavior. The authenticated shell navigation was narrowed to the read-only dashboard/logout flow.
- `npm run lint` is currently blocked by the existing `next lint` script under Next 16. The script exits with: `Invalid project directory provided ... merchant_panel\\lint`. Build/TypeScript compilation passes.
- Next.js uses `NEXT_PUBLIC_AFFARIO_API_BASE_URL` for browser runtime configuration. The requested Flutter `--dart-define` command does not apply because this Merchant Panel is not a Flutter app.

## Commands run

From `apps/merchant_panel`:

```powershell
npm.cmd run build
```

Result: PASS.

```powershell
npm.cmd run lint
```

Result: FAIL due existing stale script compatibility with Next 16, not due the Sprint 6.1A TypeScript patch.

Additional scoped checks:

- Affario spelling scan in Merchant Panel scoped files: PASS.
- No create/submit/upload API wiring in new Sprint 6.1A client/dashboard files: PASS.

## Manual verification steps

Start the backend on port `3000`.

Then from `apps/merchant_panel`:

```powershell
$env:NEXT_PUBLIC_AFFARIO_API_BASE_URL="http://localhost:3000"
npm.cmd run dev -- -p 3001
```

Open:

```text
http://localhost:3001
```

Verify:

- `merchant.owner@affario.local` / `AffarioMerchant123!` can login.
- `merchant.staff@affario.local` / `AffarioMerchant123!` can login.
- Wrong password shows readable Arabic error.
- Browser refresh keeps the authenticated session.
- Logout clears the session and returns to login.
- Dashboard loads store summary.
- Dashboard loads branches list or `لا توجد فروع حالياً`.
- Dashboard loads offers list or `لا توجد عروض حالياً`.
- Backend failure shows `تعذر تحميل البيانات، حاول لاحقاً`.
- Arabic RTL direction is preserved.

## Scope compliance

- `apps/user_app` modified: NO
- `apps/admin_panel` modified: NO
- `backend` modified: NO
- `database` modified: NO
- Create offer implemented: NO
- Edit offer implemented: NO
- Submit for review implemented: NO
- Image upload implemented: NO
- Branch create/edit/delete implemented: NO
- Product spelling remains Affario: PASS

## Final recommendation

Proceed to manual verification. Accept Sprint 6.1A after the local browser checks confirm merchant owner/staff login, session persistence, read-only dashboard data, and logout.

## Arabic rendering fix

Status: PASS

Root cause: several Sprint 6.1A static Arabic UI labels were written as `\uXXXX` escape text directly inside JSX text nodes. In JSX text nodes, those sequences render literally in the browser instead of being interpreted as Arabic characters.

Fix applied:

- Replaced escaped Arabic UI strings with real UTF-8 Arabic text.
- Fixed login title, labels, button text, helper text, and error messages.
- Fixed dashboard title, loading state, retry text, store detail labels, branches section, offers section, and empty/fallback labels.
- Fixed shell/navigation labels including `تسجيل الخروج`.
- Fixed shared API error strings and document metadata.

Behavior changed: NO. The patch only changes static text rendering. Login, session storage, dashboard API loading, and logout behavior are unchanged.

Verification:

- Escaped Arabic string scan under `apps/merchant_panel/src`: PASS
- `npm.cmd run build`: PASS
