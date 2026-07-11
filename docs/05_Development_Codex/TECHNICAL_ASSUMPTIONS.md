# Technical Assumptions

These are the locked initial MVP technical decisions for Affario. Do not change
them without approval.

## Locked Stack

- User mobile app: Flutter.
- Merchant web panel: Next.js / React.
- Super admin web panel: Next.js / React.
- Backend API: NestJS.
- Database: PostgreSQL.
- API style: REST first.
- Image storage: S3-compatible storage later.
- User auth: phone OTP.
- Merchant/Admin auth: email/password first, OTP later if needed.

## MVP Principles

- Build simple rules before AI.
- Use admin approval for trust.
- Store all requests and events for future analytics.
- Keep user registration light.
- Avoid payment and coupon redemption in MVP.
- Keep the merchant panel and super admin panel as separate experiences.

## Still Open

- OTP provider.
- Hosting provider.
- Exact S3-compatible storage provider.
- Whether merchant/admin panels share internal packages or remain fully
  separate codebases.
- Whether public deal pages are in MVP or Should Have.
- Push notification provider and timing.
