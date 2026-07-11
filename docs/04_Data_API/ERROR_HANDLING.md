# Affario Error Handling

## A. Error Response Format

All APIs should use a standard error shape:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "رسالة مفهومة للمستخدم",
    "details": [],
    "requestId": "req_..."
  }
}
```

Rules:

- `code` is stable and machine-readable.
- `message` is safe for users.
- `details` may include field-level validation errors, but must not include stack traces or secrets.
- `requestId` must be included for support and debugging.
- A `requestId` must be generated for every request, including successful requests, validation failures, authorization failures, and internal errors.
- User-facing messages must be Arabic for the User App, Merchant Panel, and Admin Panel.

## B. Error Code Categories

- `VALIDATION_ERROR`
- `UNAUTHORIZED`
- `FORBIDDEN`
- `NOT_FOUND`
- `CONFLICT`
- `RATE_LIMITED`
- `FILE_TOO_LARGE`
- `UNSUPPORTED_FILE_TYPE`
- `INTERNAL_ERROR`

### 401 vs 403

- `UNAUTHORIZED` means the caller is not logged in, the token/session is missing, or the token/session is invalid or expired.
- `FORBIDDEN` means the caller is logged in but does not have the required permission or ownership.
- Do not return `FORBIDDEN` when the caller is unauthenticated.
- Do not return role/permission internals in the user-facing error message.

### Conflict Examples

Use `CONFLICT` for cases such as:

- Duplicate store request that should be merged or counted instead of created.
- Invalid state transition, such as a merchant trying to publish a deal directly.
- A deal already reviewed when another admin attempts to approve/reject the same pending review.
- A placement target that already has an active conflicting placement in the same slot/date range.

## C. User-Facing Messages

### User App

- حدث خطأ غير متوقع. حاول مرة أخرى.
- لم نتمكن من تحميل العروض حالياً.
- يرجى تسجيل الدخول للمتابعة.
- لا تملك صلاحية تنفيذ هذه العملية.

### Merchant Panel

- لم نتمكن من إرسال العرض للمراجعة.
- تأكد من اكتمال البيانات وحاول مرة أخرى.
- لا يمكنك تعديل هذا العرض حالياً.
- الصورة غير مدعومة أو حجمها كبير.

### Admin Panel

- لا تملك الصلاحية لتنفيذ هذا الإجراء.
- تعذر تنفيذ العملية. حاول مرة أخرى.
- تم رفض العملية بسبب حالة غير صالحة.

## D. Logging Rules

- Log technical details server-side only.
- Do not expose stack traces to clients.
- Do not expose SQL errors, storage provider errors, tokens, passwords, OTP codes, or internal service names.
- Include `requestId` in every server log related to a request.
- Log validation failures at low severity where useful.
- Log authorization failures, suspicious repeated failures, and sensitive action failures at higher severity.
- Internal errors should return a generic user-safe message.
