# Affario Abuse Protection Notes

## OTP Rate Limiting

- Limit OTP requests per phone number.
- Limit OTP requests per IP.
- Limit OTP verification attempts per OTP session.
- Add cooldown after repeated failed attempts.
- OTP codes must expire.

## Login Attempt Limiting

- Limit merchant/admin login attempts per account and IP.
- Add temporary lockout or cooldown after repeated failures.
- Add temporary account lockout after repeated admin or merchant login failures.
- Log repeated failed admin login attempts.
- Avoid revealing whether an email/phone exists.

## Store Request Spam Prevention

- Rate limit store request submissions.
- Limit repeated requests for the same normalized store name and area.
- Track duplicate requests server-side; users cannot set `request_count`.
- Add manual admin merge for suspected duplicates.
- Add suspicious pattern monitoring later.

## Deal Report Spam Prevention

- Rate limit deal reports per user/IP/deal.
- Detect repeated reports with the same type and notes.
- Allow anonymous reports only with stricter rate limits if supported.
- If anonymous reporting is enabled, use stricter anonymous report limits than logged-in user limits.
- Add duplicate/spam scoring later.

## Image Upload Limits

- Allow JPG, PNG, and WEBP only.
- Planned maximum file size: 5MB.
- Reject SVG for MVP.
- Sanitize filenames.
- Verify MIME type server-side.
- Prefer backend-issued upload URLs and backend-owned final image metadata.
- Virus/malware scanning is a future enhancement.

## Admin Action Monitoring

- Audit log all sensitive admin actions.
- Monitor unusual spikes in approvals, rejections, suspensions, or role changes.
- Track repeated failed authorization attempts.
- Add alerts later for high-risk admin behavior.
- Anomaly alerts for unusual admin behavior are a future enhancement.

## Search and Query Rate Limiting Later

- Rate limit search endpoints if abused.
- Protect expensive filters and analytics queries.
- Add pagination and maximum page size.

## Suspicious Merchant Behavior Later

- Monitor repeated rejected deals.
- Monitor frequent image changes after rejection.
- Monitor suspicious discount claims.
- Monitor repeated reports against a merchant's deals.
