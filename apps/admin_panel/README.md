# Affario Super Admin Panel

Internal Affario operations panel built with Next.js / React.

## Sprint 3.0 Scope

Created the initial Super Admin Panel shell with Arabic RTL UI and mock/static
data only.

Implemented routes:

- `/` and `/login` - Admin login mock.
- `/dashboard` - Admin dashboard with operational alerts and workflow scenarios.
- `/admin-users` - Admin users, roles, and permissions matrix.
- `/stores` - Stores management with detail panel.
- `/deal-reviews` - Deal review queue and review detail panel.
- `/store-requests` - Store requests workflow.
- `/reports` - User/deal reports management.
- `/taxonomy` - Categories, cities, areas, and fallback area configuration.
- `/seasons` - Seasonal and hidden campaign management.
- `/placements` - Banners and featured placements.
- `/audit-log` - Audit log.
- `/analytics` - Admin analytics.

## Mock Roles

- مدير عام
- مدير العمليات
- مراجع المحتوى
- مندوب مبيعات
- دعم العملاء
- مدير التسويق
- محلل / مشاهدة فقط

Role selection is visible in the header as mock UI only. No real RBAC
middleware or permission enforcement exists yet.

## Sprint 3.1 Workflow Polish

Completed the admin workflow polish pass for the operations shell.

- Arabic cleanup completed for visible admin UI labels.
- Role selector and permission matrix now use Arabic role labels.
- Compact layout and density pass applied to cards, rows, actions, and forms.
- Controlled inputs added with dropdowns, chips, date inputs, and multi-select
  style controls to reduce spelling errors.
- Deal review workflow improved with decision sections, rejection reason chips,
  and a mock note-to-merchant action.
- Store requests screen now behaves more like a sales pipeline with status,
  priority, assignee, and follow-up controls.
- Reports workflow improved with controlled filters, statuses, report types,
  and clear support actions.
- Taxonomy includes area fallback configuration with neighboring-area
  multi-select style UI.
- Seasons screen separates visible seasonal campaigns, hidden internal
  campaigns, weekend campaigns, and sponsored campaigns.
- Placements and audit log were tightened and clarified with Arabic filters and
  compact operational rows.
- Admin analytics includes denser operational metrics.
- No backend/API/database integration, real auth, persistence, or RBAC
  enforcement was added.

## Sprint 3.1B Compact Operations Layout

Reduced excessive whitespace in key admin operations screens.

- Store Requests was converted from stretched table-like rows to compact
  pipeline cards.
- Store Requests filters now fit in a compact panel with no more than two rows
  on normal desktop widths.
- Store Request actions are grouped as small buttons instead of large vertical
  action stacks.
- Added a compact detail area for request data, requested users, sales notes,
  and follow-up history.
- Reports now use compact operational cards with badges, report counts, dates,
  and grouped actions.
- Deal Reviews now use dense review cards with small image placeholders,
  metadata badges, and compact review actions.
- Excessive horizontal gaps and oversized row actions were reduced.
- No backend/API/database integration was added.

## What Is Mock or Static

- No real authentication.
- No backend/API/database integration.
- No real RBAC enforcement.
- No persistence.
- All users, stores, deals, reports, requests, campaigns, banners, analytics,
  permissions, and audit logs are local mock data.

## Run Locally

From `apps/admin_panel`:

```powershell
npm.cmd install
npm.cmd run dev
```

Open:

```text
http://127.0.0.1:3000
```

If port `3000` is already used, run:

```powershell
npm.cmd run dev -- --hostname 127.0.0.1 --port 3001
```

## Next Recommended Sprint

To be confirmed after Sprint 3.1 QA.
