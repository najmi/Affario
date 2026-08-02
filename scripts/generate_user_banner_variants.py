#!/usr/bin/env python3
"""Generate verified Flutter density variants from Affario User App banner masters."""

from __future__ import annotations

import os
import sys
import tempfile
from pathlib import Path

try:
    from PIL import Image
except ImportError as error:
    raise SystemExit(
        "Pillow is required to generate User App banner variants. "
        "Install it in your development environment with: python -m pip install Pillow"
    ) from error


ROOT = Path(__file__).resolve().parents[1]
SOURCE_DIR = ROOT / "design" / "brand_assets" / "user_app_banners"
RUNTIME_DIR = ROOT / "apps" / "user_app" / "assets" / "banners"
BANNERS = (
    "banner_discover.png",
    "banner_nearby.png",
    "banner_favorites.png",
    "banner_share.png",
    "banner_suggest_store.png",
)
VARIANTS = (
    ("", (360, 120)),
    ("2.0x", (720, 240)),
    ("3.0x", (1080, 360)),
    ("4.0x", (1440, 480)),
)
MASTER_SIZE = (1440, 480)


class BannerValidationError(Exception):
    """Raised for an invalid banner source or generated output."""


def fail(message: str) -> None:
    raise BannerValidationError(message)


def validate_source_manifest() -> list[Path]:
    if not SOURCE_DIR.is_dir():
        fail(f"Banner master folder does not exist: {SOURCE_DIR}")

    source_files = [path for path in SOURCE_DIR.iterdir() if path.is_file() and path.suffix.lower() == ".png"]
    names_by_lowercase: dict[str, Path] = {}
    for path in source_files:
        key = path.name.lower()
        if key in names_by_lowercase:
            fail(f"Duplicate banner mapping (case-insensitive): {names_by_lowercase[key].name} and {path.name}")
        names_by_lowercase[key] = path

    expected_names = set(BANNERS)
    actual_names = {path.name for path in source_files}
    missing = sorted(expected_names - actual_names)
    unexpected = sorted(actual_names - expected_names)
    if missing:
        fail(f"Missing required banner master(s): {', '.join(missing)}")
    if unexpected:
        fail(f"Unexpected top-level PNG banner master(s): {', '.join(unexpected)}")

    return [SOURCE_DIR / name for name in BANNERS]


def load_master(path: Path) -> Image.Image:
    try:
        with Image.open(path) as decoded:
            decoded.load()
            if decoded.format != "PNG":
                fail(f"{path.name} is not a PNG file (decoded format: {decoded.format!r}).")
            if decoded.size != MASTER_SIZE:
                fail(
                    f"{path.name} must be exactly {MASTER_SIZE[0]}x{MASTER_SIZE[1]} px; "
                    f"found {decoded.width}x{decoded.height} px."
                )
            if decoded.width * 1 != decoded.height * 3:
                fail(f"{path.name} does not have the required exact 3:1 aspect ratio.")
            return decoded.convert("RGB")
    except BannerValidationError:
        raise
    except Exception as error:
        fail(f"Could not decode {path.name}: {error}")


def verify_output(path: Path, expected_size: tuple[int, int]) -> None:
    try:
        with Image.open(path) as decoded:
            decoded.load()
            if decoded.format != "PNG":
                fail(f"Generated output is not PNG: {path}")
            if decoded.size != expected_size:
                fail(f"Generated output has wrong dimensions: {path} is {decoded.size}, expected {expected_size}.")
    except BannerValidationError:
        raise
    except Exception as error:
        fail(f"Could not verify generated output {path}: {error}")


def stage_variants(masters: list[Path], staging_dir: Path) -> list[tuple[Path, Path, tuple[int, int]]]:
    staged: list[tuple[Path, Path, tuple[int, int]]] = []
    for master_path in masters:
        master = load_master(master_path)
        print(f"Source verified: {master_path.relative_to(ROOT)} ({master.width}x{master.height}, RGB PNG)")
        for density_folder, size in VARIANTS:
            output_dir = staging_dir / density_folder if density_folder else staging_dir
            output_dir.mkdir(parents=True, exist_ok=True)
            staged_path = output_dir / master_path.name
            try:
                master.resize(size, Image.Resampling.LANCZOS).save(staged_path, format="PNG", optimize=True)
            except Exception as error:
                fail(f"Could not write {staged_path}: {error}")
            verify_output(staged_path, size)
            runtime_path = RUNTIME_DIR / density_folder / master_path.name if density_folder else RUNTIME_DIR / master_path.name
            staged.append((staged_path, runtime_path, size))
    return staged


def publish_variants(staged: list[tuple[Path, Path, tuple[int, int]]]) -> None:
    try:
        for staged_path, runtime_path, _ in staged:
            runtime_path.parent.mkdir(parents=True, exist_ok=True)
            os.replace(staged_path, runtime_path)
    except Exception as error:
        fail(f"Could not publish generated banner output: {error}")

    for _, runtime_path, size in staged:
        verify_output(runtime_path, size)
        print(f"Generated and verified: {runtime_path.relative_to(ROOT)} ({size[0]}x{size[1]})")


def main() -> int:
    try:
        masters = validate_source_manifest()
        RUNTIME_DIR.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(prefix="affario-user-banners-", dir=RUNTIME_DIR.parent) as temporary:
            staged = stage_variants(masters, Path(temporary))
            publish_variants(staged)
        print(f"Success: generated and verified {len(BANNERS)} banners across {len(VARIANTS)} density variants ({len(staged)} files).")
        return 0
    except BannerValidationError as error:
        print(f"Banner generation failed: {error}", file=sys.stderr)
        return 1
    except Exception as error:
        print(f"Banner generation failed unexpectedly: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
