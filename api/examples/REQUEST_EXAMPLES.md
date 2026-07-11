# API Request Examples

## Create Store Request
```json
{
  "suggested_store_name": "بن عاشور",
  "category_id": "fashion",
  "city_id": "tripoli",
  "area_id": "ben_ashour",
  "instagram_url": "https://instagram.com/example",
  "notes": "المستخدم يريد عروض من هذا المتجر"
}
```

## Report Deal
```json
{
  "deal_id": "deal_123",
  "report_type": "expired",
  "notes": "المتجر قال إن العرض انتهى"
}
```

## Create Campaign
```json
{
  "internal_name": "Beginning of Month Boost",
  "visible_title": "مختارات هذا الأسبوع",
  "campaign_type": "hidden_timing",
  "is_hidden_trigger": true,
  "start_date": "2026-07-01T00:00:00+02:00",
  "end_date": "2026-07-07T23:59:59+02:00"
}
```
