# API Requirements Draft

## Authentication

- POST /auth/request-otp
- POST /auth/verify-otp
- POST /auth/logout
- GET /me

## User App APIs

### Location & Areas
- GET /cities
- GET /cities/{cityId}/areas
- GET /areas/{areaId}/nearby

### Home
- GET /home?city_id=&area_id=&lat=&lng=
Returns:
- banners
- daily_intents
- categories
- nearby_deals
- featured_deals
- featured_stores
- seasonal_sections

### Deals
- GET /deals
- GET /deals/{dealId}
- POST /deals/{dealId}/save
- DELETE /deals/{dealId}/save
- POST /deals/{dealId}/share-event
- POST /deals/{dealId}/report

Filters:
- category_id
- area_id
- sort
- campaign_id
- search
- near_me

### Stores
- GET /stores
- GET /stores/{storeId}
- POST /stores/{storeId}/follow
- DELETE /stores/{storeId}/follow
- POST /stores/{storeId}/claim-request

### Search
- GET /search?q=&area_id=&category_id=
- GET /search/suggestions

### Store Requests
- POST /store-requests
- GET /store-requests/my

## Merchant Panel APIs

- POST /merchant/auth/login
- GET /merchant/store
- PUT /merchant/store
- GET /merchant/deals
- POST /merchant/deals
- PUT /merchant/deals/{dealId}
- POST /merchant/deals/{dealId}/submit-review
- POST /merchant/deals/{dealId}/pause
- GET /merchant/deals/{dealId}/analytics

## Admin APIs

- GET /admin/dashboard
- GET /admin/stores
- POST /admin/stores
- PUT /admin/stores/{storeId}
- GET /admin/deals/pending
- POST /admin/deals/{dealId}/approve
- POST /admin/deals/{dealId}/reject
- GET /admin/store-requests
- PUT /admin/store-requests/{id}
- POST /admin/store-requests/{id}/convert-to-store
- POST /admin/store-requests/{id}/merge
- GET /admin/campaigns
- POST /admin/campaigns
- PUT /admin/campaigns/{id}
- GET /admin/banners
- POST /admin/banners
- PUT /admin/banners/{id}
- GET /admin/reports
- PUT /admin/reports/{id}

## Notes

- All APIs must support Arabic RTL text.
- Images should be uploaded via signed URL or standard upload endpoint.
- Analytics events can be batched later; MVP may log server-side on click endpoints.
