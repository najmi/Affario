# Sprint 7.24-Fix3-Hotfix6 — Merchant Branch City/Area Logic + Dashboard Branch Summary

## Overall status

Completed. Merchant branch forms now enforce city-first area selection, support cities without configured areas, and the dashboard prioritizes active branches.

## Files changed

- `apps/merchant_panel/src/app/store-profile/page.tsx`
- `apps/merchant_panel/src/app/dashboard/page.tsx`
- `apps/merchant_panel/src/lib/api.ts`
- `backend/src/merchant/dto/merchant-api.dto.ts`
- `backend/src/merchant/merchant-api.service.ts`
- `backend/prisma/schema.prisma`
- `backend/prisma/migrations/20260710000000_branch_area_optional/migration.sql`

## City/area dependency fix

- Area options are empty until a city is selected.
- The area selector is disabled before city selection and displays `اختر المدينة أولاً`.
- Changing city clears the selected area.
- Area options are limited to the selected city in both add and inline-edit forms.

## Cities without areas

- A selected city without active areas shows a disabled `غير محدد` area selector and a clear explanatory message.
- The client sends `areaId: null` for this case.
- The branch `area_id` is nullable through the included migration; no migration was executed by this sprint.
- The backend verifies the city is active, accepts no area only when that city has no active areas, and still requires a valid matching area when areas exist.

## Backend validation

- `areaId` is optional in the merchant branch DTO.
- Backend branch validation rejects missing area only when the selected city has active area options.
- Ownership and city/area matching protections remain intact.

## Branch validation messages

- The add/edit form keeps validation inline and field-specific:
  - `اسم الفرع مطلوب.`
  - `المدينة مطلوبة.`
  - `المنطقة مطلوبة.` only when the selected city has area options
  - `عنوان الفرع مطلوب.`
- Session-expiry handling remains separate from form validation and retains its login action.

## Dashboard branch display

- Dashboard displays active branches only as full cards, ordered by most recently updated (falling back to creation time).
- Each active card includes name, city, area or `غير محدد`, address, contact value when available, and active status.
- Phone/WhatsApp values retain the `ltr-value` class.

## Inactive summary

- Inactive branches are not rendered as individual dashboard cards.
- When present, the dashboard shows their count, a concise management message, and an `إدارة الفروع` link to `/store-profile`.

## Branch ordering

- Store profile and dashboard both order active branches first, then inactive branches.
- Each group is sorted by `updatedAt` descending, with `createdAt` as fallback.
- The branch API now returns `createdAt` and `updatedAt` for this purpose.

## Regression guard

- Merchant-only files were changed; no Admin Panel or User App files were touched.
- Existing offer, session, deactivate/reactivate, and ownership flows were preserved.
- The corruption scan passed; no new mojibake was introduced.

## Commands run

| Command | Result |
| --- | --- |
| `npm.cmd run prisma:generate` in `backend` | Passed |
| `npm.cmd run build` in `apps/merchant_panel` | Passed |
| `npm.cmd run build` in `backend` | Passed |
| `npm.cmd run test` in `backend` | Passed — 4 suites, 7 tests |
| `node scripts/check-panel-text-corruption.js` | Passed |

## Known limitations

- The included migration must be applied in the target environment before saving a branch with no area; it was intentionally not run here.
- City and area display names on the dashboard use the existing intake-reference endpoint; if a reference has been removed, the dashboard safely falls back to `غير محدد`.

## Manual QA checklist

1. Start backend and merchant panel, then log in as a merchant.
2. Open Add Branch and confirm area is disabled with `اختر المدينة أولاً`.
3. Select a city with areas, confirm matching options load, then change city and confirm area resets.
4. Try saving without city; confirm `المدينة مطلوبة.` appears in the branch form.
5. Try saving without area for a city with areas; confirm `المنطقة مطلوبة.`.
6. Select a city without areas; confirm `غير محدد` and the explanatory message, then save successfully.
7. Confirm the saved branch displays without a specific area where applicable.
8. Open dashboard; confirm active cards are first, contacts are LTR, and inactive branches show only a count summary.
9. Click `إدارة الفروع` and confirm navigation to branch management.
10. Confirm store profile sorts active branches before inactive branches.
11. Smoke-test prior offer, session expiry, logout, and branch activation/deactivation flows.

## Final recommendation

Apply `20260710000000_branch_area_optional` through the normal deployment migration process, then complete the manual QA checklist against a city with no active areas.
