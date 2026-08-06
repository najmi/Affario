# Affario UX behavior contract

## RTL and guest discovery

- Arabic is the primary UI language and layout direction. Mixed Arabic/Western
  digits must remain legible; mojibake is a release defect.
- Public Home, Offers, Stores, and Search do not require login. Prompts appear
  only when a protected action needs authentication.

## Navigation and state

- Primary AppShell tabs remain stable; intended tab and list state are preserved.
- Back behavior must not unexpectedly reset the user to Home. Re-selecting an
  active primary tab follows the implemented scroll-to-top behavior.
- Root modals and bottom sheets close through their supported dismissal paths.

## Data screens

Every data screen intentionally supports initial loading, content, empty,
filtered empty, recoverable error/retry, load-more, and exhaustion. A failed
next page keeps loaded content visible. Backend totals are distinct from loaded
items; effective filter changes reset pagination.

## Search, filters, and location

- Search preserves Arabic normalization, aliases, and percentage intent where
  supported. Offer and Store results remain separate tabs.
- Search visibly identifies the persisted city/area context. Static search and
  category suggestions are general search ideas, not claims of local availability.
  When both result tabs are empty, no-results copy identifies the active area or
  city when one is selected.
- Only supported filters are active; selected filters are visible and clearing
  them is predictable. Counts must not be inferred from a loaded page.
- Primary category ordering is Backend-owned: Home, Offers, Stores, Search,
  and other taxonomy consumers preserve canonical relative order while allowing
  context-specific subsets. Flutter visual metadata never determines category
  order, and facet counts do not reorder categories.
- City and area labels are truthful and persist as designed. There is no
  “near me” claim without reliable location capability.
- Do not fabricate popularity, proximity, urgency, or counts. Popular ordering
  may use real persisted signals but is not a personalized recommendation.

## Cards, forms, and accessibility

- Cards retain readable image fallback, price/discount truthfulness, clear
  actions, and supported detail dismissal gestures.
- Forms show field-local validation, deterministic dropdown values, visible
  submit success/failure, duplicate-submit protection, and role-aware controls.
- Mobile layouts avoid horizontal overflow, preserve usable touch targets and
  keyboard/back behavior, and do not shrink low-content screens excessively.

## Merchant media behavior

- Selecting a logo or cover opens a crop preview; no upload or processing
  request occurs before explicit confirmation.
- Logo editing uses a fixed 1:1 crop and circular preview. Cover editing uses a
  fixed 2:1 crop with guidance to keep important content near the center.
- Pan, zoom, reset, confirm, and cancel remain available in both modes.
- Preview and submitted crop values use the same normalized crop rectangle.
- Cancel revokes the temporary preview and leaves the currently assigned media
  unchanged.
- Duplicate confirmation is disabled while processing.
- Media mutation is available to `merchant_owner` only; `merchant_staff`
  remains read-only.
- Successful processing creates optimized WebP variants: logo 512x512 and
  128x128; cover 1200x600 and 600x300.
- Store assignment changes only after all required variants succeed.
  Processing or persistence failure preserves the prior assignment and removes
  newly generated files.
- Compact store contexts prefer the thumbnail logo, then the main logo, then
  the existing initial-based fallback.
- A store-card cover strip appears only when `coverCardImageUrl` exists. Its
  presence must not reduce text readability or create empty reserved space when
  absent.
- Existing records without variant URLs remain fully usable.

## Advertising and future opportunities

Educational banners and future paid advertising share a slot but must be
distinguishable when paid ads are introduced. Deferred opportunities—not current
behavior—include smarter no-results recovery, related offers/stores, expanded
aliases, real-data personalization, seasonal intent, category ordering, and
proximity after permission plus reliable location support.
