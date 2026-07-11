-- Affario MVP core reference seed data.
-- This seed intentionally avoids passwords, secrets, users, merchants, and stores.

INSERT INTO roles (id, name, display_name, status) VALUES
  ('00000000-0000-4000-8000-000000000001', 'super_admin', 'Super Admin', 'active'),
  ('00000000-0000-4000-8000-000000000002', 'operations_manager', 'Operations Manager', 'active'),
  ('00000000-0000-4000-8000-000000000003', 'content_reviewer', 'Content Reviewer', 'active'),
  ('00000000-0000-4000-8000-000000000004', 'sales_agent', 'Sales Agent', 'active'),
  ('00000000-0000-4000-8000-000000000005', 'support_agent', 'Support Agent', 'active'),
  ('00000000-0000-4000-8000-000000000006', 'marketing_manager', 'Marketing Manager', 'active'),
  ('00000000-0000-4000-8000-000000000007', 'analyst_viewer', 'Analyst / Viewer', 'active')
ON CONFLICT (name) DO UPDATE SET
  display_name = EXCLUDED.display_name,
  status = EXCLUDED.status,
  updated_at = now();

INSERT INTO permissions (id, key, description) VALUES
  ('00000000-0000-4000-8001-000000000001', 'manage_admin_users', 'Create, update, suspend, and assign roles to admin users.'),
  ('00000000-0000-4000-8001-000000000002', 'review_deals', 'Review, approve, reject, request edits, hide, and pause deals.'),
  ('00000000-0000-4000-8001-000000000003', 'manage_stores', 'Create, activate, suspend, and update stores.'),
  ('00000000-0000-4000-8001-000000000004', 'manage_store_requests', 'Review, assign, merge, reject, and convert store requests.'),
  ('00000000-0000-4000-8001-000000000005', 'manage_reports', 'Review, resolve, reject, and act on deal reports.'),
  ('00000000-0000-4000-8001-000000000006', 'manage_campaigns', 'Create, update, activate, pause, and expire campaigns.'),
  ('00000000-0000-4000-8001-000000000007', 'manage_placements', 'Create, update, activate, pause, and expire placements.'),
  ('00000000-0000-4000-8001-000000000008', 'manage_taxonomy', 'Create and update controlled categories, cities, and areas.'),
  ('00000000-0000-4000-8001-000000000009', 'view_analytics', 'View analytics dashboards and reports.'),
  ('00000000-0000-4000-8001-000000000010', 'view_audit_logs', 'View append-only audit logs.')
ON CONFLICT (key) DO UPDATE SET
  description = EXCLUDED.description;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name IN ('super_admin', 'operations_manager')
ON CONFLICT (role_id, permission_id) DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p ON p.key IN ('review_deals', 'view_analytics')
WHERE r.name = 'content_reviewer'
ON CONFLICT (role_id, permission_id) DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p ON p.key IN ('manage_store_requests', 'view_analytics')
WHERE r.name = 'sales_agent'
ON CONFLICT (role_id, permission_id) DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p ON p.key IN ('manage_reports', 'view_analytics')
WHERE r.name = 'support_agent'
ON CONFLICT (role_id, permission_id) DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p ON p.key IN ('manage_campaigns', 'manage_placements', 'view_analytics')
WHERE r.name = 'marketing_manager'
ON CONFLICT (role_id, permission_id) DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p ON p.key IN ('view_analytics', 'view_audit_logs')
WHERE r.name = 'analyst_viewer'
ON CONFLICT (role_id, permission_id) DO NOTHING;

INSERT INTO categories (id, name_ar, icon, sort_order, status) VALUES
  ('00000000-0000-4000-8002-000000000001', 'مطاعم', 'utensils', 10, 'active'),
  ('00000000-0000-4000-8002-000000000002', 'مقاهي', 'coffee', 20, 'active'),
  ('00000000-0000-4000-8002-000000000003', 'تسوق', 'shopping-bag', 30, 'active'),
  ('00000000-0000-4000-8002-000000000004', 'خدمات', 'sparkles', 40, 'active')
ON CONFLICT (id) DO UPDATE SET
  name_ar = EXCLUDED.name_ar,
  icon = EXCLUDED.icon,
  sort_order = EXCLUDED.sort_order,
  status = EXCLUDED.status,
  updated_at = now();

INSERT INTO cities (id, name_ar, sort_order, status) VALUES
  ('00000000-0000-4000-8003-000000000001', 'طرابلس', 10, 'active'),
  ('00000000-0000-4000-8003-000000000002', 'بنغازي', 20, 'active'),
  ('00000000-0000-4000-8003-000000000003', 'مصراتة', 30, 'active')
ON CONFLICT (id) DO UPDATE SET
  name_ar = EXCLUDED.name_ar,
  sort_order = EXCLUDED.sort_order,
  status = EXCLUDED.status,
  updated_at = now();

INSERT INTO areas (id, city_id, name_ar, sort_order, status) VALUES
  ('00000000-0000-4000-8004-000000000001', '00000000-0000-4000-8003-000000000001', 'حي الأندلس', 10, 'active'),
  ('00000000-0000-4000-8004-000000000002', '00000000-0000-4000-8003-000000000001', 'قرقارش', 20, 'active'),
  ('00000000-0000-4000-8004-000000000003', '00000000-0000-4000-8003-000000000001', 'بن عاشور', 30, 'active'),
  ('00000000-0000-4000-8004-000000000004', '00000000-0000-4000-8003-000000000002', 'الليثي', 10, 'active'),
  ('00000000-0000-4000-8004-000000000005', '00000000-0000-4000-8003-000000000003', 'وسط المدينة', 10, 'active')
ON CONFLICT (id) DO UPDATE SET
  city_id = EXCLUDED.city_id,
  name_ar = EXCLUDED.name_ar,
  sort_order = EXCLUDED.sort_order,
  status = EXCLUDED.status,
  updated_at = now();

INSERT INTO deal_templates (id, key, name_ar, example_ar, status, sort_order) VALUES
  ('00000000-0000-4000-8005-000000000001', 'percentage_discount', 'خصم بالنسبة', 'خصم 20%', 'active', 10),
  ('00000000-0000-4000-8005-000000000002', 'fixed_price', 'سعر خاص', 'سعر خاص لفترة محدودة', 'active', 20),
  ('00000000-0000-4000-8005-000000000003', 'buy_one_get_one', 'اشتر واحد واحصل على آخر', 'اشتر واحد واحصل على الآخر مجاناً', 'active', 30)
ON CONFLICT (key) DO UPDATE SET
  name_ar = EXCLUDED.name_ar,
  example_ar = EXCLUDED.example_ar,
  status = EXCLUDED.status,
  sort_order = EXCLUDED.sort_order,
  updated_at = now();
