# Affario regression matrix

`Automated` means covered by the recorded suite; `Manual` remains required on a
device/browser before release. Showcase lifecycle rows are deliberately not
marked passed without a disposable database.

| Area | Scenario / expected result | Automation | Manual | Criticality |
| --- | --- | --- | --- | --- |
| User App launch/navigation | Launches; five primary tabs, back and active-tab scroll behavior remain stable | Automated | Yes | High |
| Home/banners/categories | Home loads; banner action/order and Backend-owned category order/mapping remain correct | Automated | Yes | High |
| Offers/Stores | Filters, truthful totals, canonical category facet order, pagination, empty/error/retry and load-more preserve state | Automated | Yes | High |
| Search | Arabic normalization/aliases, percentage intent, separate tabs, pagination, visible city/area context, truthful general suggestions, and location-explicit no-results recovery work | Automated | Yes | High |
| Location | City/area selection filters results without a false proximity claim | Automated | Yes | High |
| Details/favorites/share | Detail state, favorite prompt/state, share-sheet dismissal and Suggest Store work | Partial | Yes | Medium |
| OTP/forms | OTP layout/validation and field-local form errors remain usable | Automated | Yes | High |
| RTL/responsiveness/assets | RTL, Western digits, small screens, Android icon, Web icons/manifest and text encoding are valid | Partial | Yes | High |
| Merchant login/roles | Success/failure; owner actions and staff read-only restrictions hold | Partial | Yes | High |
| Merchant operations | Dashboard, profile, branches, offer sort/drafts/editing, subcategory/branch scope, discounts and review submit work | Partial | Yes | High |
| Merchant media pipeline | Owner-only logo/cover crop confirmation, 1:1 logo and 2:1 cover processing, WebP variants, atomic replacement, failure cleanup, cancel preservation, and staff read-only restrictions hold | Partial | Yes, Chrome and Android | High |
| Media API compatibility | Main logo/cover URLs remain backward compatible; optional thumbnail/card-cover URLs are exposed and legacy records continue to render | Automated | Yes | High |
| E2E media isolation | Media tests use a unique temporary upload root, static serving resolves the same root, and database/filesystem residue returns to zero | Automated | No | High |
| Backend public API | Health/docs/categories/home/offers/stores/search/filter/validation/pagination responses remain compatible | Automated | Yes | High |
| Backend auth/isolation | Auth, audit logs, OTP/rate-limit isolation, deterministic E2E setup and no Showcase-data dependency hold | Automated | No | High |
| Showcase guard/media | Unsafe databases reject before connection; local media references validate | Automated | No | High |
| Showcase lifecycle | Idempotent load/verify/rerun, dry-run/confirmed remove, unrelated-data preservation | Not executed | Yes, disposable DB | High |
| Cross-platform contract | API fields, image paths, loading/empty/error/retry, back behavior, filters/totals and privacy remain consistent | Partial | Yes | High |

Required release evidence is the applicable automated command output plus manual
device/browser sign-off for every row marked Manual. See
`AFFARIO_STAGING_MANIFEST_2026-07.md` for entry conditions.

Search Location Context focused manual QA passed at `ad3de4c`; remaining Manual
rows still require their applicable final device/browser sign-off.
