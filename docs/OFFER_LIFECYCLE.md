# Affario Offer Lifecycle

This document describes the accepted MVP offer lifecycle across Merchant Panel, Admin Panel, backend, and User App visibility.

## Lifecycle Overview

| State | Public? | Notes |
| --- | --- | --- |
| Draft | No | Merchant can edit before submission |
| Pending review | No | Submitted offer is locked for merchant edits |
| Active | Yes, if publishing rules pass | Admin-approved and public-valid |
| Rejected | No | Merchant can see rejection reason and correct |
| Paused | No | Hidden from lists and search; a direct link shows it as paused |
| Expired | No | End date has passed |

## Draft

- Merchant owner can create a draft offer.
- Merchant staff behavior is read-only/limited according to current accepted panel rules.
- Draft offers are not public.

## Submit For Review

- Merchant submits a draft offer for admin review.
- Submitted offer status becomes pending review.
- Merchant cannot force an offer directly to active.

## Pending Review Lock

- Pending review offers are locked from normal merchant editing.
- Merchant sees status and guidance.
- Admin reviews the pending offer.

## Admin Approve

- Admin/superadmin can approve pending offers.
- Approved offers become active when lifecycle/date rules allow.
- Active approved offers can appear publicly if they pass publishing filters.

## Admin Reject With Reason

- Admin can reject an offer with a reason.
- Rejection reason is visible to merchant.
- Rejected offers are not public.

## Rejected Offer Edit Behavior

- Merchant can correct a rejected offer.
- Saving corrected rejected offer returns it to draft where accepted by the current flow.
- Merchant must submit again for admin review.

## Active Public Visibility

The User App should show only offers that are active and publicly valid:

- status active
- approved by admin
- valid date window
- active store
- active category/subcategory where relevant
- valid branch/store scope

Excluded from public User App:

- draft
- pending review
- rejected
- paused
- expired
- future scheduled if not currently valid
- inactive store/category offers

## Paused Offer Direct Links

Paused offers never appear in lists, search, Home or store pages. The offer
detail endpoint (`GET /public/offers/:id`) still returns a paused offer that
would otherwise be publicly valid, with `status: "paused"` and its
`pauseReason`. This lets saved favorites and links shared before the pause
open on a clear "paused" state instead of an error. The User App shows that
state in the offer sheet and on offer cards. Every other excluded status above
returns 404 from that endpoint.

## Expired / Future Behavior

- Expired offers should not appear publicly.
- Future scheduled offers should not appear publicly until valid if current publishing rule requires start date <= now.
- Admin should not approve already expired offers.

## Store Category / Subcategory Validation

- Merchant offer category is restricted to the merchant store category.
- Backend validates offer category against store category.
- Subcategory persistence is accepted and stored.
- Subcategory should belong to the selected/store category.

## Staff Restrictions

- Merchant staff is restricted compared with merchant owner.
- Staff read-only/limited behavior must remain enforced in UI and backend according to accepted rules.

## Image Upload Behavior

Accepted image rules:

- JPG, PNG, WEBP only.
- Max size: 3MB for current Merchant Panel guardrails.
- New draft flow supports selecting image before save.
- Existing draft/rejected offers can attach/update image.
- Unsaved image warning exists to prevent accidental loss.
- Uploaded offer images appear publicly after offer approval and publishing rules pass.

## Public User App Image Behavior

- Backend returns relative `/uploads/...` image URLs.
- User App normalizes image URLs with API base URL.
- APK testing must use PC IP for backend URL.
- Offers without images use clean fallback placeholder.
