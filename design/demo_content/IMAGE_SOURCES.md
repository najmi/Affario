# Showcase image provenance record

`IMAGE_LICENSE_MANIFEST.csv` is a historical source record for the photography
used during Showcase design preparation. It records the source page URL, the
delivery URL captured at preparation time, original-file checksum, processed
runtime path, and processed checksum for each photography asset.

The record cites the Unsplash License URL supplied with the source record. It
does **not** independently verify licensing, contributor identity, continuing
availability, or suitability for production use. Review those matters before
any production use.

Runtime Showcase media is stored under `backend/showcase_media`. The canonical
workflow is local-only: it does not download or regenerate assets. Operational
validation is governed by `backend/scripts/showcase/README.md` and
`design/demo_content/ASSET_VALIDATION.csv`.

Original design assets and generated previews are non-runtime working material.
They are not loader dependencies and may be archived outside the release
repository. Locally generated logo sources are design records, not third-party
photography provenance.
