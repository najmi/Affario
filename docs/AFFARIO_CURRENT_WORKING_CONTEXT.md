# Affario Current Working Context

## Project Name and Spelling

The product name is **Affario** (double “f”). Do not use “Afario”.

## Current Branch

`sprint-7.24-fix3-hotfix7-merchant-visual-polish`

## Stable Restore Point

`affario-stable-pre-merchant-visual-polish-2026-07-11`

## Post-Polish Stable Tag Rule

Do not create `affario-stable-post-merchant-visual-polish-2026-07-11` until full acceptance is complete, including a full backend E2E pass and explicit user approval.

## Recent Completed Fixes

- Merchant Panel visual polish checkpoint completed.
- Mobile overflow, status contrast, and filter-count polish completed.
- Store-image upload audit: backend media support is partial; Merchant Panel upload UI is a future sprint.
- Branch-delete audit: the endpoint is soft disable; do not add destructive deletion.
- Offer-image clarity was restored; do not use `object-fit: cover` where it causes cropping or blur.
- Merchant offer `updatedAt` sorting maintenance fixed.
- Discount-type transition and display consistency fixed.
- Merchant mobile card density improved.

## Old Issues That Must Not Return

- Blurry or cropped offer images.
- Mobile horizontal overflow.
- Poor filter-count or status-badge contrast.
- Stale discount values or incorrect sorting.
- Destructive branch deletion.
- Arabic text corruption.
- Accidental User App, Admin Panel, or backend product changes during Merchant Panel UI work.
- Package, schema, or migration changes without explicit approval.

## Important Product Decisions

The Merchant sidebar currently contains only:

- الرئيسية
- بيانات المتجر
- تسجيل الخروج

Do not add Merchant Panel pages unless explicitly requested. Merchant category is fixed. Do not add category filters or brand search to the Merchant Panel now. Branch deletion is not implemented: use deactivate/reactivate only. Store-image upload UI is a future sprint. Do not use the Affario logo as a store fallback.

## Current Remaining Blocker

Full backend E2E must be deterministically verified. The historical state-sensitive failures were the public-home seeded fixture and OTP rate-limit isolation. Sprint 7.25 Fix 6 provides isolated fixtures and must retain a clean full-suite pass.

## Testing Rules

From `backend`:

```powershell
npm.cmd run build
npm.cmd run test
npm.cmd run test:e2e
```

From `apps/merchant_panel`:

```powershell
npm.cmd run build
```

From the project root:

```powershell
node scripts/check-panel-text-corruption.js
```

## Git Safety Rules

- Work on the specified branch unless instructed otherwise.
- Check `git status` before changes.
- Do not commit automatically.
- Do not merge, tag, or push.
- Create the post-polish stable tag only after explicit user approval.

## Starting a Future Codex Chat

“Before doing anything, read `docs/AFFARIO_CURRENT_WORKING_CONTEXT.md` and report current git branch, git status, and latest commits. Do not modify files until instructed.”
