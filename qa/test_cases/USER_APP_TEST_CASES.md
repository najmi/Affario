# User App Test Cases

## Browse without login
- Open app.
- Select area.
- Home loads deals.
- No login required.

## Save requires login
- Open deal.
- Tap save.
- Login prompt appears.
- Complete OTP.
- User returns to deal and deal is saved.

## Area fallback
- Select area with few/no deals.
- App shows nearby area deals with message.

## Request store
- Open menu.
- Submit store request.
- StoreRequest is created in DB.
- Duplicate request increments or links to existing request.

## Report deal
- Open deal details.
- Submit report.
- Report appears in admin panel.
