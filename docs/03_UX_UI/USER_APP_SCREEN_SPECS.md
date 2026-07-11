# User App Screen Specs

## Bottom Navigation

Final visual order:

```text
القائمة | المفضلة | الرئيسية | المتاجر | العروض
```

## Home
Status: Approved visual base.

Required additions:
- Smart Sections.
- Seasonal Campaign.
- Hidden Timing Campaign with neutral title.
- Area Fallback.
- Empty state.

## Deals List
Must use same card style as Home.

Filters:
- قريب منك.
- جديد اليوم.
- الأكثر شيوعاً.
- ينتهي اليوم.
- الأعلى خصماً.
- الفئة.
- المنطقة.

## Deal Details
Status: Approved visual base.

Required actions:
- Save.
- Share.
- Location.
- WhatsApp/Call if available.
- Report issue.

## Stores List
Card content:
- Logo.
- Name.
- Category.
- Area.
- Current deals count.
- Follow button.

## Store Details
Status: Approved visual base.

Required additions:
- Claim Store.
- No active deals state.
- Follow store.

## Search
Must not start empty. Include suggestions.

## Favorites
Needs login if user is not authenticated.

## Menu
Contains trader access and request store.

## Request Store
Creates StoreRequest in DB.

## Login / OTP
Only requested when necessary.

## Location Selection
Allow location permission and manual selection.
