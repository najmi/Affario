# Sprint 6.1C - Merchant Submit Offer for Review

## Overall status

PATCH APPLIED, MANUAL VERIFICATION REQUIRED

Implemented the smallest useful Merchant Panel submit-for-review flow for merchant-owned draft/rejected offers. No image upload, admin review UI, backend changes, database changes, or user app changes were added.

## Files changed

- `apps/merchant_panel/src/lib/api.ts`
- `apps/merchant_panel/src/app/dashboard/page.tsx`
- `apps/merchant_panel/src/app/globals.css`
- `docs/archive/sprint-reports/merchant_panel/SPRINT_6_1C_SUBMIT_OFFER_REPORT.md`

## Submit-for-review flow implemented

Merchant owner flow:

1. Open dashboard.
2. Find a draft or rejected offer.
3. Click `إرسال للمراجعة`.
4. Confirm the Arabic prompt.
5. Merchant Panel calls the backend submit endpoint.
6. On success, the offer row is updated with the backend response.
7. Success message appears: `تم إرسال العرض للمراجعة`.

## API method added

Added:

```ts
merchantApi.submitOffer(token, id)
```

Endpoint used:

```text
PATCH /merchant/offers/:id/submit
```

No forbidden endpoints were added.

## Where submit action appears

The submit action appears in the dashboard offers list only when:

- the current merchant profile is owner-like (`role === "merchant_owner"` or `storeRole === "owner"`),
- the offer has an id,
- the offer status is allowed for submit.

## Status rules

Submit button is shown only for:

- `draft`
- `rejected`

Submit is hidden for:

- `pending_review`
- `pending`
- `active`
- `approved`
- `paused`
- `expired`
- unknown statuses

Backend remains the source of truth for final validation.

## Confirmation behavior

Clicking `إرسال للمراجعة` opens inline confirmation text:

- `هل تريد إرسال هذا العرض للمراجعة؟`
- `بعد الإرسال قد لا تتمكن من تعديله حتى تتم مراجعته.`

Buttons:

- `إلغاء`
- `إرسال للمراجعة`

Cancel closes the confirmation without calling the backend.

## Success/error behavior

Success:

- Shows `تم إرسال العرض للمراجعة`.
- Replaces the submitted offer in local dashboard state using the backend response.
- Submit button disappears if backend returns a non-submit status such as `pending_review`.

Errors:

- `403` shows `ليس لديك صلاحية لتنفيذ هذا الإجراء`.
- `400` or `409` shows `لا يمكن إرسال هذا العرض بحالته الحالية`.
- Other request failures show `تعذر تحميل البيانات، حاول لاحقاً`.

## Staff submit restriction

Staff do not see an enabled submit action because dashboard checks the loaded `/merchant/me` profile before showing submit controls. Backend authorization is unchanged and remains the source of truth.

## Behavior outside Sprint 6.1C

No behavior outside submit-for-review was intentionally changed.

Preserved:

- Sprint 6.1A login/dashboard/logout/session behavior.
- Sprint 6.1B create/edit draft offer behavior.
- Sprint 6.1B branch clearing behavior.
- Sprint 6.1B staff read-only edit form behavior.

## Commands run

No build, lint, dev server, browser, backend, or test commands were run. Only scoped read-only inspection commands were used to review the attached request and current Merchant Panel files. Manual verification is left to user.

## Known limitations / TODOs

- Manual browser verification against the running backend is still required.
- Image upload is intentionally not implemented.
- Admin review/approval UI is intentionally not implemented.
- Submit action is currently surfaced on the dashboard offers list only.

## Manual verification steps

Start backend:

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\backend"
npm.cmd run start:dev
```

Start Merchant Panel:

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\apps\merchant_panel"
$env:NEXT_PUBLIC_AFFARIO_API_BASE_URL="http://localhost:3000"
npm.cmd run dev -- -p 3001
```

Open:

```text
http://localhost:3001
```

Verify:

- Owner login still works.
- Dashboard loads.
- Offers list loads.
- Draft offer shows `إرسال للمراجعة`.
- Clicking `إرسال للمراجعة` shows confirmation.
- Cancel closes confirmation without submitting.
- Confirm calls real `PATCH /merchant/offers/:id/submit`.
- Success message appears.
- Offer status updates to `بانتظار المراجعة`.
- Submit button is no longer available for the submitted offer.
- Staff login still works.
- Staff does not see an enabled submit action.
- Create/edit draft offer behavior remains intact.
- Branch behavior from Sprint 6.1B remains intact.

## Scope compliance

- `apps/user_app` modified: NO
- `apps/admin_panel` modified: NO
- `backend` modified: NO
- `database` modified: NO
- Image upload added: NO
- Admin review UI added: NO
- Branch create/edit/delete added: NO
- Packages added: NO
- Product spelling remains Affario: PASS

## Final recommendation

Proceed to manual verification. Accept Sprint 6.1C after the owner submit flow succeeds and staff cannot access an enabled submit action.

## Sprint 6.1C-Fix - Lock Submitted Offers From Editing

Status: PATCH APPLIED, MANUAL VERIFICATION REQUIRED

### Files changed

- `apps/merchant_panel/src/app/dashboard/page.tsx`
- `apps/merchant_panel/src/components/OfferDraftForm.tsx`
- `docs/archive/sprint-reports/merchant_panel/SPRINT_6_1C_SUBMIT_OFFER_REPORT.md`

### Root cause

After submit, the dashboard continued to show `تعديل` for all offers with an id, regardless of status. Direct edit URLs also allowed the form to remain editable for `pending_review` offers, leaving the backend to reject invalid saves.

### Status helper/rules

Editable statuses:

- `draft`
- `rejected`

Submittable statuses:

- `draft`
- `rejected`

Locked/non-editable statuses:

- `pending_review`
- `pending`
- `approved`
- `active`
- `expired`
- `inactive`
- `paused`
- unknown statuses

### Dashboard action changes

- `تعديل` is shown only for owner-like users and editable statuses.
- `إرسال للمراجعة` is shown only for owner-like users and submittable statuses.
- Locked offers can show helper text: `لا يمكن تعديل العرض بعد إرساله للمراجعة`.

### Direct edit URL behavior

If a locked offer is opened directly by URL:

- fields render disabled/read-only,
- `حفظ المسودة` is hidden,
- message appears: `هذا العرض قيد المراجعة أو غير قابل للتعديل حالياً`.

Staff read-only behavior is preserved.

### Behavior outside 6.1C

No backend/API behavior was changed. No behavior outside offer edit/submit locking was intentionally changed.

### Commands run

No build, lint, dev server, browser, backend, or test commands were run. Only scoped read-only inspection commands were used to inspect the attached request and current Merchant Panel files. Manual verification is left to user.

### Manual verification steps

Start backend:

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\backend"
npm.cmd run start:dev
```

Start Merchant Panel:

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\apps\merchant_panel"
$env:NEXT_PUBLIC_AFFARIO_API_BASE_URL="http://localhost:3000"
npm.cmd run dev -- -p 3001
```

Verify:

- Draft/rejected offers still show `تعديل`.
- Draft/rejected offers still show `إرسال للمراجعة`.
- `pending_review` offers do not show enabled `تعديل`.
- `pending_review` offers do not show `إرسال للمراجعة`.
- Direct pending-review edit URL is read-only and hides save.
- Owner can still edit draft offer.
- Owner can still submit draft offer.
- Staff read-only behavior still works.

### Scope confirmation

- `apps/user_app` modified: NO
- `apps/admin_panel` modified: NO
- `backend` modified: NO
- `database` modified: NO
- Image upload added: NO
- Admin review UI added: NO
