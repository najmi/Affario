# Affario Decision Log

## Confirmed decisions
- Product name: Affario / أفاريو.
- Market: Libya, starting with Tripoli.
- Product type: discount discovery app, not payment or loyalty app.
- User app language: Arabic RTL.
- Users can browse without registration.
- User login: phone + OTP.
- Bottom navigation visual direction keeps Home centered if possible: القائمة | المفضلة | الرئيسية | المتاجر | العروض.
- Merchant entry: from user app menu using `للتجار`, opening web control panel.
- Merchant panel and super admin panel are separate.
- Store Requests are saved in DB and can become Store Drafts.
- Beginning-of-month commercial logic is hidden internally and shown to users using neutral titles.
- Approved visual screens: Home, Store Details, Deal Details.

## Deferred decisions
- Exact backend stack.
- Exact mobile framework. Flutter is likely, but confirm before coding.
- Exact web framework for panels.
- Hosting provider.
- OTP provider.
- Maps provider and geolocation details.
