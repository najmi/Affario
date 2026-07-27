"""Validate the approved local Showcase media package without network access.

The reviewed WebP files already live in backend/showcase_media, so preparation
is intentionally validation-only. This script never downloads, generates,
rewrites, or deletes media and never writes under design/demo_content.
"""
from __future__ import annotations

import csv
import hashlib
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
MANIFEST = ROOT / "design" / "demo_content" / "ASSET_VALIDATION.csv"
APPROVED = (
    "backend/showcase_media/cafe_rawq/logo.webp",
    "backend/showcase_media/cafe_rawq/cover.webp",
    "backend/showcase_media/cafe_rawq/offers/offer_01.webp",
    "backend/showcase_media/cafe_rawq/offers/offer_02.webp",
    "backend/showcase_media/cafe_rawq/offers/offer_03.webp",
    "backend/showcase_media/bait_almathaq/logo.webp",
    "backend/showcase_media/bait_almathaq/cover.webp",
    "backend/showcase_media/bait_almathaq/offers/offer_02.webp",
    "backend/showcase_media/bait_almathaq/offers/offer_03.webp",
    "backend/showcase_media/lamsat_anaqa/logo.webp",
    "backend/showcase_media/lamsat_anaqa/cover.webp",
    "backend/showcase_media/lamsat_anaqa/offers/offer_01.webp",
    "backend/showcase_media/sallat_albait/logo.webp",
    "backend/showcase_media/sallat_albait/cover.webp",
    "backend/showcase_media/sallat_albait/offers/offer_02.webp",
    "backend/showcase_media/sallat_albait/offers/offer_03.webp",
)


def load_manifest() -> dict[str, dict[str, str]]:
    with MANIFEST.open("r", encoding="utf-8-sig", newline="") as file:
        return {row["path"]: row for row in csv.DictReader(file)}


def is_webp(data: bytes) -> bool:
    return len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP"


def main() -> int:
    if not MANIFEST.is_file():
        print(f"missing manifest: {MANIFEST.relative_to(ROOT)}", file=sys.stderr)
        return 1
    manifest = load_manifest()
    missing: list[str] = []
    rejected: list[str] = []
    unchanged = 0
    for relative in APPROVED:
        path = ROOT / relative
        record = manifest.get(relative)
        if not path.is_file() or record is None:
            missing.append(relative)
            continue
        data = path.read_bytes()
        digest = hashlib.sha256(data).hexdigest()
        if path.suffix.lower() != ".webp" or not data or not is_webp(data) or record.get("format") != "WEBP" or str(len(data)) != record.get("bytes") or digest != record.get("sha256"):
            rejected.append(relative)
            continue
        unchanged += 1
    print(f"Showcase media validation: copied=0 unchanged={unchanged} missing={len(missing)} rejected={len(rejected)}")
    for relative in missing:
        print(f"missing: {relative}", file=sys.stderr)
    for relative in rejected:
        print(f"rejected: {relative}", file=sys.stderr)
    return 0 if not missing and not rejected else 1


if __name__ == "__main__":
    sys.exit(main())
