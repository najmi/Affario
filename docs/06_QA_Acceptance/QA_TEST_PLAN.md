# QA Test Plan

## User App Test Areas

### Navigation
- Bottom navigation works.
- RTL layout is correct.
- Home is default screen.

### Location
- Allow location.
- Deny location.
- Manual area selection.
- Change area from menu.

### Home
- Shows categories.
- Shows banners.
- Shows deals.
- Shows Area Fallback.
- Shows no expired deals.

### Deals
- List loads.
- Filters work.
- Deal detail opens.
- Save requires login.
- Share link works.
- Report issue works.

### Stores
- Store list loads.
- Store details opens.
- Follow store requires login.
- Claim store link works.

### Search
- Suggestions appear.
- Results show deals/stores/categories.
- Empty state allows Store Request.

### Request Store
- Form validates required fields.
- Saves StoreRequest in DB.
- Duplicate request updates request_count or marks duplicate.

## Merchant Panel
- Merchant can login.
- Merchant can create draft.
- Merchant can submit for review.
- Rejected deal shows admin note.
- Analytics load.

## Admin Panel
- Admin can review deals.
- Admin can approve/reject.
- Admin can manage StoreRequests.
- Admin can create campaign.
- Hidden campaign does not expose internal trigger to user.

## Regression Checks
- Arabic text alignment.
- Images loading.
- No expired deals shown.
- No protected action without login.
