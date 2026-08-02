# User App banner masters

This folder contains the five editable Home-banner source files. Each file is one complete approved banner image; do not split its title, CTA, or artwork into application widgets.

## Required files

- `banner_discover.png`
- `banner_nearby.png`
- `banner_favorites.png`
- `banner_share.png`
- `banner_suggest_store.png`

Each master must be an RGB/sRGB PNG at exactly `1440 × 480` pixels (3:1). Keep the filename when replacing a banner.

## Generate Flutter assets

From the repository root, run:

```powershell
python scripts/generate_user_banner_variants.py
```

The script validates all five masters, then regenerates the runtime assets in `apps/user_app/assets/banners/` at 1.0x (`360 × 120`), 2.0x (`720 × 240`), 3.0x (`1080 × 360`), and 4.0x (`1440 × 480`). It reopens every output to verify its dimensions and PNG format.

Do not edit generated runtime variants manually. To change one banner later: replace its master while keeping its filename, run the script, restart Flutter, then check the banner in Chrome and Android.

Common validation failures are a missing/renamed master, an unexpected top-level PNG, a non-PNG file, or dimensions other than `1440 × 480`.
