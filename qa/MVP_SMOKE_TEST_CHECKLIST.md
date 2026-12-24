# Affario MVP Smoke Test Checklist

Use this checklist for local end-to-end QA before handoff or demo.

## Environment

- [ ] Backend starts on port `3000`.
- [ ] PostgreSQL is reachable.
- [ ] Seeded test accounts work.
- [ ] Merchant Panel starts on port `3001`.
- [ ] Admin Panel starts on port `3002`.
- [ ] User App Chrome starts with local backend.
- [ ] Android APK built with PC IP dart defines.

## Merchant Flow

- [ ] Merchant owner logs in.
- [ ] Merchant dashboard loads.
- [ ] Merchant creates draft offer.
- [ ] Merchant selects valid category/subcategory.
- [ ] Merchant adds image.
- [ ] Merchant saves draft with image.
- [ ] Merchant submits offer for review.
- [ ] Pending offer is locked from normal merchant edits.
- [ ] Merchant staff read-only/limited behavior works.

## Admin Review Flow

- [ ] Super admin/admin logs in.
- [ ] Admin sees pending offer in review queue.
- [ ] Admin opens offer detail.
- [ ] Admin approves offer.
- [ ] Approved offer status becomes active/publicly eligible.
- [ ] Admin rejects another offer with reason.
- [ ] Reject without reason is blocked.

## Rejected Flow

- [ ] Merchant sees rejection reason.
- [ ] Direct submit blocked where appropriate.
- [ ] Merchant edits rejected offer.
- [ ] Merchant saves corrected offer as draft.
- [ ] Merchant resubmits offer.

## Public User App Flow

- [ ] Chrome User App shows approved active offer.
- [ ] Android APK shows approved active offer.
- [ ] Uploaded offer image appears.
- [ ] Offer detail bottom sheet opens.
- [ ] Share sheet opens without overflow.
- [ ] Store page shows active offers.
- [ ] Merchant Panel link appears in User App menu.
- [ ] Merchant Panel link opens external browser.

## Public Exclusions

Confirm these do not appear publicly:

- [ ] draft offers
- [ ] pending review offers
- [ ] rejected offers
- [ ] expired offers
- [ ] future scheduled offers if not currently valid
- [ ] inactive store/category offers

## Known Pending Item

- [ ] Merchant Panel login from a phone on the same Wi-Fi (`http://<PC_IP>:3001`): fixed in code, confirm on a real phone.
