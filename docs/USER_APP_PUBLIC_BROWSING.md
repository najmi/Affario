# User App Public Browsing

## Current Status

WORKING locally and in Android debug APK after rebuilding with PC IP dart defines.

The User App supports public no-login browsing for active approved offers and stores. It does not implement checkout, payments, or in-app purchase.

## Public Endpoints Used

- `GET /public/home`
- `GET /public/offers`
- `GET /public/offers/:id`
- `GET /public/stores`
- `GET /public/stores/:id`
- `GET /categories`
- `GET /categories/:id/subcategories`

## Publishing Rule

Public screens should show only active approved offers that are valid for public display. Excluded:

- draft
- pending review
- rejected
- paused
- expired
- future scheduled if not currently valid
- inactive stores/categories

## Image URL Behavior

- Backend returns relative image URLs such as `/uploads/example.jpg`.
- User App normalizes images with `AFFARIO_API_BASE_URL`.
- Chrome local dev can use `http://localhost:3000`.
- Android APK must use `http://<PC_IP>:3000`; `localhost` points to the phone, not the PC.

## Offer Cards And Details

WORKING:

- offer cards show public offer data
- uploaded offer images render
- offers without images show a clean placeholder
- offer detail bottom sheet opens public offer detail
- share button opens the share options bottom sheet

## Store Pages

WORKING:

- public stores list loads active stores
- store detail loads public store data
- store detail shows active store offers where available

## Share Sheet

WORKING after Sprint 6.3A-Fix-5:

- share preview card
- WhatsApp/Facebook/Messenger/copy options
- scrollable bottom sheet to avoid small-screen overflow

Native OS share integration remains future work.

## Merchant Panel Link In Menu

The User App menu includes:

- `لوحة التاجر`

Configuration:

- dart define: `AFFARIO_MERCHANT_PANEL_URL`
- local default: `http://localhost:3001`
- APK testing: `http://<PC_IP>:3001`

Behavior:

- opens external browser
- does not use WebView

## Known Limitations

- Physical iPhone testing is pending.
- Production domains/HTTPS are pending.
- Search/category/filter real-data polish may need future QA depending on final UX scope.
- Merchant Panel mobile login/access from phone is pending in a separate Merchant Panel sprint.
