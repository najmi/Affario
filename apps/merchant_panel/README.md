# Affario Merchant Web Panel

Merchant-facing web panel for the Affario MVP.

## Sprint 2.0 Scope

Created the initial Next.js / React Merchant Web Panel shell with Arabic RTL UI
and mock/static data only.

Implemented:

- Mock merchant login at `/` and `/login`.
- Reusable merchant layout and navigation.
- Dashboard at `/dashboard`.
- Deals list at `/deals`.
- Add Offer Wizard at `/deals/new`.
- Mock image upload with local browser preview.
- Offer templates, branch selection, quality checklist, and preview before
  submit.
- Deal status details at `/deals/status`.
- Analytics at `/analytics`.
- Store profile at `/store-profile`.
- Mock logo and cover upload controls.

## What Is Mock or Static

- No real authentication.
- No backend or API calls.
- No database reads/writes.
- No real image upload or S3-compatible storage integration.
- No offer persistence.
- All metrics, store data, deals, branches, and statuses are local mock data.

## Sprint 2.1 UX Polish

Completed a merchant usability polish pass.

- Arabic cleanup completed for visible merchant UI labels.
- Dashboard actionable alerts added under `ما الذي يحتاج انتباهك؟`.
- Offer template examples added to help merchants choose the right format.
- Image upload mock improved with clearer instructions, image preview, change,
  and remove controls.
- Review step improved with `قائمة جودة العرض`, clearer helper text, and a more
  app-like offer preview.
- Rejected deal clarity added with rejection reason, required action, and
  `تعديل وإعادة الإرسال`.
- Store Profile organized into clear sections:
  معاينة ملف المتجر، الصور، البيانات الأساسية، بيانات التواصل، أوقات العمل،
  والفروع.
- Analytics wording improved with `ملاحظة ذكية` and Arabic helper text for key
  metrics.
- Responsive polish added for stacked cards, actions, branches, and wizard
  controls on smaller screens.
- No backend, API, database, auth, or real image upload integration was added.

## Sprint 3.1 Light Input Cleanup

Applied a small controlled-input cleanup without redesigning Merchant Panel
workflows.

- Add Offer Wizard now uses dropdowns for category and discount type.
- Store Profile now uses dropdowns for category, city, and area.
- Free text remains only where merchants need custom content, such as title,
  description, terms, address, contact fields, and notes.
- No backend/API/database integration, real auth, persistence, or real image
  upload was added.

Future image flow:

1. Frontend requests a pre-signed upload URL.
2. Frontend uploads the image to S3-compatible storage.
3. Backend saves `image_url` with the Deal.

## Run Locally

From `apps/merchant_panel`:

```powershell
npm install
npm run dev
```

Then open:

```text
http://localhost:3000
```

For Sprint 6.1A backend integration, run the Merchant Panel on a different port
from the backend and point it at the local API:

```powershell
$env:NEXT_PUBLIC_AFFARIO_API_BASE_URL="http://localhost:3000"
npm.cmd run dev -- -p 3001
```

Then open:

```text
http://localhost:3001
```

Local merchant test credentials:

- `merchant.owner@affario.local` / `AffarioMerchant123!`
- `merchant.staff@affario.local` / `AffarioMerchant123!`

If PowerShell blocks `npm`, use:

```powershell
npm.cmd install
npm.cmd run dev
```

## Routes

- `/` - Merchant login mock.
- `/login` - Merchant login mock.
- `/dashboard` - Merchant dashboard.
- `/deals` - Deals list.
- `/deals/new` - Add Offer Wizard.
- `/deals/status` - Deal status details.
- `/analytics` - Merchant analytics.
- `/store-profile` - Store profile.

## Next Recommended Sprint

To be confirmed after Super Admin Sprint 3.1 QA.
