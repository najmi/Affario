-- Reference roles and permissions for every environment (production included).
-- Same ids and grants as prisma/seed.ts; existing rows are left untouched.

INSERT INTO "roles" ("id", "name", "display_name", "status") VALUES
  ('00000000-0000-4000-8000-000000000001', 'super_admin', 'Super Admin', 'active'),
  ('00000000-0000-4000-8000-000000000002', 'operations_manager', 'Operations Manager', 'active'),
  ('00000000-0000-4000-8000-000000000003', 'content_reviewer', 'Content Reviewer', 'active'),
  ('00000000-0000-4000-8000-000000000004', 'sales_agent', 'Sales Agent', 'active'),
  ('00000000-0000-4000-8000-000000000005', 'support_agent', 'Support Agent', 'active'),
  ('00000000-0000-4000-8000-000000000006', 'marketing_manager', 'Marketing Manager', 'active'),
  ('00000000-0000-4000-8000-000000000007', 'analyst_viewer', 'Analyst / Viewer', 'active'),
  ('00000000-0000-4000-8000-000000000012', 'admin', 'Admin', 'active'),
  ('00000000-0000-4000-8000-000000000013', 'merchant_owner', 'Merchant Owner', 'active'),
  ('00000000-0000-4000-8000-000000000014', 'merchant_staff', 'Merchant Staff', 'active'),
  ('00000000-0000-4000-8000-000000000015', 'user', 'User', 'active')
ON CONFLICT ("name") DO NOTHING;

INSERT INTO "permissions" ("id", "key") VALUES
  ('00000000-0000-4000-8001-000000000001', 'manage_admin_users'),
  ('00000000-0000-4000-8001-000000000002', 'review_deals'),
  ('00000000-0000-4000-8001-000000000003', 'manage_stores'),
  ('00000000-0000-4000-8001-000000000004', 'manage_store_requests'),
  ('00000000-0000-4000-8001-000000000005', 'manage_reports'),
  ('00000000-0000-4000-8001-000000000006', 'manage_campaigns'),
  ('00000000-0000-4000-8001-000000000007', 'manage_placements'),
  ('00000000-0000-4000-8001-000000000008', 'manage_taxonomy'),
  ('00000000-0000-4000-8001-000000000009', 'view_analytics'),
  ('00000000-0000-4000-8001-000000000010', 'view_audit_logs')
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "role_permissions" ("role_id", "permission_id")
SELECT r."id", p."id"
FROM (VALUES
  ('super_admin', 'manage_admin_users'),
  ('super_admin', 'review_deals'),
  ('super_admin', 'manage_stores'),
  ('super_admin', 'manage_store_requests'),
  ('super_admin', 'manage_reports'),
  ('super_admin', 'manage_campaigns'),
  ('super_admin', 'manage_placements'),
  ('super_admin', 'manage_taxonomy'),
  ('super_admin', 'view_analytics'),
  ('super_admin', 'view_audit_logs'),
  ('admin', 'review_deals'),
  ('admin', 'view_audit_logs'),
  ('admin', 'view_analytics'),
  ('admin', 'manage_reports'),
  ('operations_manager', 'manage_admin_users'),
  ('operations_manager', 'review_deals'),
  ('operations_manager', 'manage_stores'),
  ('operations_manager', 'manage_store_requests'),
  ('operations_manager', 'manage_reports'),
  ('operations_manager', 'manage_campaigns'),
  ('operations_manager', 'manage_placements'),
  ('operations_manager', 'manage_taxonomy'),
  ('operations_manager', 'view_analytics'),
  ('operations_manager', 'view_audit_logs'),
  ('content_reviewer', 'review_deals'),
  ('content_reviewer', 'view_analytics'),
  ('sales_agent', 'manage_store_requests'),
  ('sales_agent', 'view_analytics'),
  ('support_agent', 'manage_reports'),
  ('support_agent', 'view_analytics'),
  ('marketing_manager', 'manage_campaigns'),
  ('marketing_manager', 'manage_placements'),
  ('marketing_manager', 'view_analytics'),
  ('analyst_viewer', 'view_analytics'),
  ('analyst_viewer', 'view_audit_logs'),
  ('merchant_owner', 'view_analytics'),
  ('merchant_staff', 'view_analytics')
) AS grants ("role_name", "permission_key")
JOIN "roles" r ON r."name" = grants."role_name"
JOIN "permissions" p ON p."key" = grants."permission_key"
ON CONFLICT ("role_id", "permission_id") DO NOTHING;
