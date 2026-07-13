# Sprint 7.26 Merchant Functional Corrections Report

## Status

PASS. Sprint 7.26 is complete and verified.

## Changes

- Draft workflow status now takes precedence over date-derived expiry in Merchant Panel grouping.
- Added owner-only `PATCH /merchant/store` for public profile fields only.
- Added store profile edit and existing-contract logo/cover upload controls.
- Branch phone remains optional and is validated against the backend Libyan mobile pattern when supplied.
- Added focused profile update coverage; sensitive category updates are rejected.

## Final Manual-QA Refinements

- Optional branch phone and WhatsApp validation use separate inline errors that clear when the value is empty or valid.
- Store phone and WhatsApp use the same optional inline validation.
- Store profile is read-only by default, with edit, save, and cancel actions.
- Successful store saves show clear Arabic confirmation and return to read-only mode.
- Logo and cover show saved-image or immediate selected-file previews without using the Affario logo as a fallback.
- Branch creation is opened only through “إضافة فرع جديد” and can be cancelled safely.
- Store category remains read-only and admin-controlled.
- Category display resolves the existing category reference to its human-readable name rather than showing an ID.
- Store image previews retain the saved URL until replaced and revoke temporary local object URLs when superseded or unmounted.
- Branch WhatsApp now has the same optional inline validation as phone; field-specific errors clear as soon as the corrected value is empty or valid.
- Branch contact fields now use independent error state and a shared updater; generic branch errors contain only non-field failures.
- `GET /merchant/store` and regular store-profile updates now return both persisted logo and cover URLs. Media updates explicitly change only submitted image fields.

## Final Verification

| Check | Result |
| --- | --- |
| Backend build | PASS |
| Backend unit tests | PASS — 4 suites, 7 tests |
| Backend E2E | PASS — 1 suite, 12 tests |
| Merchant Panel build | PASS |
| Text corruption scan | PASS |
| `git diff --check` | PASS |

### Relative Store Media URLs

The Merchant Panel now uses the existing `resolveImageUrl` helper for saved logo and cover URLs. Relative backend paths such as `/uploads/...` are resolved against the configured API base URL, while absolute and blob preview URLs are preserved. Merchant Panel build and the panel text-corruption scan passed after this correction.

Logo and cover previews now have distinct compact-logo and wide-cover sizing with `object-fit: contain`; the mobile layout stacks them without horizontal overflow.

## Scope

No package, schema, migration, User App, Admin Panel, or offer-card visual changes were made. The existing second local merchant seed remains the ownership fixture.

## Manual QA

1. Confirm a past-date draft is shown only under drafts.
2. Confirm an active past-date offer is shown under expired.
3. Enter letters, an overlength value, and a valid optional branch phone; confirm inline feedback and preserved form values.
4. Edit permitted store fields, refresh, and confirm persistence.
5. Upload JPG/PNG/WEBP logo and cover under 3 MB; confirm preview/persistence; try invalid type and oversized file.
6. Log in as `merchant.second@affario.local` and confirm it only accesses its own store, branch, and offer.
