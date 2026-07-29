# Apps

Application workspaces live here.

## Workspaces

- `user_app` - Flutter mobile User App for public Arabic RTL offer discovery.
- `merchant_panel` - Next.js Merchant-facing web panel.
- `admin_panel` - Internal super admin web panel workspace.

## Current status

The User App and Merchant Panel business features are implemented. Their
current scope, verification evidence, and release constraints are governed by
the repository documentation, especially
[`../docs/AFFARIO_CURRENT_WORKING_CONTEXT.md`](../docs/AFFARIO_CURRENT_WORKING_CONTEXT.md)
and [`../docs/AFFARIO_STAGING_MANIFEST_2026-07.md`](../docs/AFFARIO_STAGING_MANIFEST_2026-07.md).

## Implementation notes

- Keep the user app RTL-first.
- Keep merchant and admin panels as separate experiences.
- Do not share UI assumptions across panels until the web stack and component
  strategy are approved.
