# Affario Local Test Accounts

These accounts are for local/demo testing only. Do not use them in production.

Login payload uses:

```json
{
  "identifier": "email@example.local",
  "password": "password"
}
```

## Merchant Accounts

Merchant owner:

```text
merchant.owner@affario.local
AffarioMerchant123!
```

Merchant staff:

```text
merchant.staff@affario.local
AffarioMerchant123!
```

## Admin Accounts

Super admin:

```text
superadmin@affario.local
AffarioAdmin123!
```

Admin:

```text
admin@affario.local
AffarioAdmin123!
```

## Notes

- USER role exists, but password login for normal User App users is not the primary production flow.
- User App OTP/SMS production integration remains future work unless explicitly verified later.
- These credentials should be rotated or removed before any real environment is exposed.
