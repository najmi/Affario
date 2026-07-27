# Affario Showcase design provenance

This directory contains provenance and design-review records, not runtime
requirements. Runtime Showcase media is stored under `backend/showcase_media`;
the canonical workflow is local-only and is documented in
`backend/scripts/showcase/README.md`.

The canonical loader currently uses a reduced dataset of four stores and eight
offers. `ASSET_VALIDATION.csv` is the operational integrity manifest. The
license manifest, source record, rejected-assets record, and visual review are
historical handover evidence for design preparation; they do not authorize a
new download, image generation, or database load.

Previews, contact sheets, originals, and logo source files are non-runtime
working assets. They are not loader dependencies and may be archived outside
the release repository. Any source/license statement records information
captured during preparation and requires independent review before production
use.
