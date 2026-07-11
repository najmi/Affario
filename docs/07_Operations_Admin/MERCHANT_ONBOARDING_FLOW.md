# Merchant Onboarding Flow

## Flow

```mermaid
flowchart TD
    A[Lead / StoreRequest] --> B[Sales Review]
    B --> C[Contact Merchant]
    C --> D{Merchant Interested?}
    D -- No --> E[Mark Rejected or Later]
    D -- Yes --> F[Create Store Draft]
    F --> G[Collect Store Data]
    G --> H[Create Merchant User]
    H --> I[Add First Offer]
    I --> J[Admin Review]
    J --> K[Store Active]
```

## Required Store Data

- Store name.
- Category.
- City.
- Area.
- Address.
- Phone.
- WhatsApp.
- Logo.
- Cover image.
- Opening hours.
- Branches if any.

## First Offer Requirements

- Clear image.
- Title.
- Discount or price.
- Expiry date.
- Area/branch.
- Terms.

## Merchant Access

The merchant receives access to the Web Control Panel. In MVP, access is from:

```text
User App → القائمة → للتجار
```

or direct web link.
