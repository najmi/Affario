-- Affario MVP PostgreSQL schema draft.
-- This file is documentation/planning only. It is not a real migration.
-- UUID generation function/extension will be finalized during backend setup.

-- Controlled statuses are represented as CHECK constraints in this draft.
-- Final implementation may use PostgreSQL enums or application-level enums.

CREATE TABLE roles (
  id uuid PRIMARY KEY,
  name text NOT NULL UNIQUE,
  display_name text NOT NULL,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE permissions (
  id uuid PRIMARY KEY,
  key text NOT NULL UNIQUE,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE role_permissions (
  id uuid PRIMARY KEY,
  role_id uuid NOT NULL REFERENCES roles(id),
  permission_id uuid NOT NULL REFERENCES permissions(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (role_id, permission_id)
);

CREATE TABLE users (
  id uuid PRIMARY KEY,
  phone text UNIQUE,
  phone_verified_at timestamptz,
  name text,
  city_id uuid,
  area_id uuid,
  location_permission_status text,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Real migration note:
-- users.city_id should reference cities(id) and users.area_id should reference areas(id).
-- They are left without inline FK here because taxonomy tables are declared later in this draft.
-- Add FK after taxonomy tables in real migration.

CREATE TABLE admin_users (
  id uuid PRIMARY KEY,
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL, -- sensitive: never expose
  name text NOT NULL,
  role_id uuid NOT NULL REFERENCES roles(id),
  status text NOT NULL CHECK (status IN ('active', 'suspended')),
  last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE merchant_users (
  id uuid PRIMARY KEY,
  email text UNIQUE,
  phone text UNIQUE,
  password_hash text NOT NULL, -- sensitive: never expose
  name text NOT NULL,
  status text NOT NULL CHECK (status IN ('active', 'suspended')),
  last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE categories (
  id uuid PRIMARY KEY,
  name_ar text NOT NULL,
  icon text,
  sort_order integer NOT NULL DEFAULT 0,
  status text NOT NULL CHECK (status IN ('active', 'hidden')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE cities (
  id uuid PRIMARY KEY,
  name_ar text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  status text NOT NULL CHECK (status IN ('active', 'hidden')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE areas (
  id uuid PRIMARY KEY,
  city_id uuid NOT NULL REFERENCES cities(id),
  name_ar text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  status text NOT NULL CHECK (status IN ('active', 'hidden')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE media_assets (
  id uuid PRIMARY KEY,
  uploaded_by_user_id uuid REFERENCES users(id),
  uploaded_by_merchant_user_id uuid REFERENCES merchant_users(id),
  uploaded_by_admin_user_id uuid REFERENCES admin_users(id),
  owner_type text,
  owner_id uuid,
  usage_type text NOT NULL CHECK (usage_type IN ('deal_image', 'store_logo', 'store_cover', 'placement_image', 'banner_image')),
  original_filename text,
  sanitized_filename text NOT NULL,
  mime_type text NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp')),
  file_size_bytes integer NOT NULL,
  width integer,
  height integer,
  storage_provider text NOT NULL,
  storage_key text NOT NULL,
  image_url text NOT NULL, -- backend-created safe URL; do not trust arbitrary external URLs
  status text NOT NULL CHECK (status IN ('uploaded', 'pending_review', 'approved', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE area_fallbacks (
  id uuid PRIMARY KEY,
  area_id uuid NOT NULL REFERENCES areas(id),
  fallback_area_id uuid NOT NULL REFERENCES areas(id),
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (area_id, fallback_area_id)
);

CREATE TABLE stores (
  id uuid PRIMARY KEY,
  name_ar text NOT NULL,
  normalized_name text NOT NULL,
  logo_image_id uuid REFERENCES media_assets(id),
  cover_image_id uuid REFERENCES media_assets(id),
  category_id uuid NOT NULL REFERENCES categories(id),
  description text,
  city_id uuid NOT NULL REFERENCES cities(id),
  area_id uuid NOT NULL REFERENCES areas(id),
  address text,
  latitude numeric(10, 7),
  longitude numeric(10, 7),
  phone text,
  whatsapp text,
  instagram_url text,
  facebook_url text,
  opening_hours text,
  status text NOT NULL CHECK (status IN ('draft', 'pending_review', 'active', 'suspended', 'incomplete')),
  is_featured boolean NOT NULL DEFAULT false,
  created_by_admin_user_id uuid REFERENCES admin_users(id),
  updated_by_admin_user_id uuid REFERENCES admin_users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE merchant_user_stores (
  id uuid PRIMARY KEY,
  merchant_user_id uuid NOT NULL REFERENCES merchant_users(id),
  store_id uuid NOT NULL REFERENCES stores(id),
  role text NOT NULL DEFAULT 'manager',
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (merchant_user_id, store_id)
);

CREATE TABLE branches (
  id uuid PRIMARY KEY,
  store_id uuid NOT NULL REFERENCES stores(id),
  name text NOT NULL,
  city_id uuid NOT NULL REFERENCES cities(id),
  area_id uuid NOT NULL REFERENCES areas(id),
  address text,
  latitude numeric(10, 7),
  longitude numeric(10, 7),
  phone text,
  whatsapp text,
  opening_hours text,
  status text NOT NULL CHECK (status IN ('active', 'inactive')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE store_requests (
  id uuid PRIMARY KEY,
  suggested_store_name text NOT NULL,
  normalized_store_name text NOT NULL,
  category_id uuid REFERENCES categories(id),
  city_id uuid REFERENCES cities(id),
  area_id uuid REFERENCES areas(id),
  address text,
  phone text,
  whatsapp text,
  instagram_url text,
  facebook_url text,
  request_count integer NOT NULL DEFAULT 1, -- backend-managed; users cannot set directly
  status text NOT NULL CHECK (status IN ('new', 'under_review', 'assigned', 'contacted', 'interested', 'converted_to_store_draft', 'added', 'duplicate', 'rejected')),
  priority text CHECK (priority IN ('high', 'medium', 'low')),
  assigned_to_sales_user_id uuid REFERENCES admin_users(id),
  converted_store_id uuid REFERENCES stores(id),
  converted_by_admin_user_id uuid REFERENCES admin_users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE store_request_submissions (
  id uuid PRIMARY KEY,
  store_request_id uuid NOT NULL REFERENCES store_requests(id),
  user_id uuid REFERENCES users(id),
  source text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE store_request_notes (
  id uuid PRIMARY KEY,
  store_request_id uuid NOT NULL REFERENCES store_requests(id),
  admin_user_id uuid NOT NULL REFERENCES admin_users(id),
  note text NOT NULL, -- internal sales/admin note; not visible to users or merchants
  note_type text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE deal_templates (
  id uuid PRIMARY KEY,
  key text NOT NULL UNIQUE,
  name_ar text NOT NULL,
  example_ar text,
  status text NOT NULL DEFAULT 'active',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE deals (
  id uuid PRIMARY KEY,
  store_id uuid NOT NULL REFERENCES stores(id),
  branch_id uuid REFERENCES branches(id),
  scope text NOT NULL,
  created_by_merchant_user_id uuid REFERENCES merchant_users(id),
  reviewed_by_admin_user_id uuid REFERENCES admin_users(id),
  title text NOT NULL,
  description text,
  category_id uuid NOT NULL REFERENCES categories(id),
  area_id uuid REFERENCES areas(id),
  template_key text,
  discount_type text, -- controlled value
  discount_value numeric(8, 2),
  display_discount_label text, -- for non-numeric offers such as buy-one-get-one
  price_before numeric(12, 2),
  price_after numeric(12, 2),
  start_date date NOT NULL,
  end_date date NOT NULL,
  terms text,
  availability_note text,
  status text NOT NULL CHECK (status IN ('draft', 'pending_review', 'published', 'rejected', 'needs_edit', 'expiring_soon', 'expired', 'paused', 'temporarily_hidden')),
  rejection_reason text,
  merchant_visible_review_note text,
  internal_review_note text, -- admin-only
  is_featured boolean NOT NULL DEFAULT false,
  is_seasonal boolean NOT NULL DEFAULT false,
  views_count integer NOT NULL DEFAULT 0,
  whatsapp_clicks integer NOT NULL DEFAULT 0,
  call_clicks integer NOT NULL DEFAULT 0,
  direction_clicks integer NOT NULL DEFAULT 0,
  share_count integer NOT NULL DEFAULT 0,
  save_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_date >= start_date),
  CHECK (price_before IS NULL OR price_after IS NULL OR price_after < price_before)
);

CREATE TABLE deal_images (
  id uuid PRIMARY KEY,
  deal_id uuid NOT NULL REFERENCES deals(id),
  media_asset_id uuid REFERENCES media_assets(id),
  uploaded_by_merchant_user_id uuid REFERENCES merchant_users(id),
  uploaded_by_admin_user_id uuid REFERENCES admin_users(id),
  original_filename text,
  sanitized_filename text NOT NULL,
  mime_type text NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp')),
  file_size_bytes integer NOT NULL,
  width integer,
  height integer,
  storage_provider text NOT NULL,
  storage_key text NOT NULL,
  image_url text NOT NULL, -- backend-created safe URL
  status text NOT NULL DEFAULT 'uploaded',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE deal_review_notes (
  id uuid PRIMARY KEY,
  deal_id uuid NOT NULL REFERENCES deals(id),
  admin_user_id uuid NOT NULL REFERENCES admin_users(id),
  note text NOT NULL,
  reason text,
  is_visible_to_merchant boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE favorite_deals (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id),
  deal_id uuid NOT NULL REFERENCES deals(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, deal_id)
);

CREATE TABLE followed_stores (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id),
  store_id uuid NOT NULL REFERENCES stores(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, store_id)
);

CREATE TABLE deal_reports (
  id uuid PRIMARY KEY,
  deal_id uuid NOT NULL REFERENCES deals(id),
  user_id uuid REFERENCES users(id),
  report_type text NOT NULL,
  notes text,
  status text NOT NULL CHECK (status IN ('new', 'under_review', 'resolved', 'rejected', 'temporarily_hidden')),
  resolved_by_admin_user_id uuid REFERENCES admin_users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE deal_report_notes (
  id uuid PRIMARY KEY,
  deal_report_id uuid NOT NULL REFERENCES deal_reports(id),
  admin_user_id uuid NOT NULL REFERENCES admin_users(id),
  note text NOT NULL, -- internal support/admin note
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE campaigns (
  id uuid PRIMARY KEY,
  internal_name text NOT NULL,
  visible_title text NOT NULL,
  campaign_type text NOT NULL,
  hidden_trigger_reason text, -- internal only; never user-facing
  start_date date NOT NULL,
  end_date date NOT NULL,
  -- Use campaign_target_categories and campaign_target_areas for queryable targets.
  status text NOT NULL CHECK (status IN ('draft', 'scheduled', 'active', 'expired', 'paused')),
  is_hidden_trigger boolean NOT NULL DEFAULT false,
  created_by_admin_user_id uuid REFERENCES admin_users(id),
  updated_by_admin_user_id uuid REFERENCES admin_users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_date >= start_date)
);

CREATE TABLE campaign_target_categories (
  id uuid PRIMARY KEY,
  campaign_id uuid NOT NULL REFERENCES campaigns(id),
  category_id uuid NOT NULL REFERENCES categories(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (campaign_id, category_id)
);

CREATE TABLE campaign_target_areas (
  id uuid PRIMARY KEY,
  campaign_id uuid NOT NULL REFERENCES campaigns(id),
  area_id uuid NOT NULL REFERENCES areas(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (campaign_id, area_id)
);

CREATE TABLE campaign_deals (
  id uuid PRIMARY KEY,
  campaign_id uuid NOT NULL REFERENCES campaigns(id),
  deal_id uuid NOT NULL REFERENCES deals(id),
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (campaign_id, deal_id)
);

CREATE TABLE placements (
  id uuid PRIMARY KEY,
  title text NOT NULL,
  placement_type text NOT NULL,
  target_type text NOT NULL,
  target_id uuid,
  image_id uuid REFERENCES media_assets(id),
  image_url text,
  start_date date NOT NULL,
  end_date date NOT NULL,
  status text NOT NULL CHECK (status IN ('draft', 'scheduled', 'active', 'expired', 'paused')),
  created_by_admin_user_id uuid REFERENCES admin_users(id),
  updated_by_admin_user_id uuid REFERENCES admin_users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_date >= start_date)
);

CREATE TABLE notifications (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id),
  type text NOT NULL,
  title text NOT NULL,
  body text,
  entity_type text,
  entity_id uuid,
  scheduled_at timestamptz,
  sent_at timestamptz,
  read_at timestamptz,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE analytics_events (
  id uuid PRIMARY KEY,
  event_type text NOT NULL,
  user_id uuid REFERENCES users(id),
  merchant_user_id uuid REFERENCES merchant_users(id),
  admin_user_id uuid REFERENCES admin_users(id),
  store_id uuid REFERENCES stores(id),
  deal_id uuid REFERENCES deals(id),
  campaign_id uuid REFERENCES campaigns(id),
  placement_id uuid REFERENCES placements(id),
  entity_type text,
  entity_id uuid,
  metadata jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE audit_logs (
  id uuid PRIMARY KEY,
  admin_user_id uuid REFERENCES admin_users(id),
  role text NOT NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  old_value jsonb,
  new_value jsonb,
  reason text,
  ip_address inet,
  user_agent text,
  request_id text NOT NULL, -- sensitive API mutations must include request_id; system actions should use a system-generated request id
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Obvious indexes for MVP queries.
CREATE INDEX idx_admin_users_status ON admin_users(status);
CREATE INDEX idx_merchant_users_status ON merchant_users(status);
CREATE INDEX idx_categories_status ON categories(status);
CREATE INDEX idx_cities_status ON cities(status);
CREATE INDEX idx_areas_city_status ON areas(city_id, status);
CREATE INDEX idx_media_assets_owner ON media_assets(owner_type, owner_id);
CREATE INDEX idx_media_assets_usage_status ON media_assets(usage_type, status);
CREATE INDEX idx_stores_status ON stores(status);
CREATE INDEX idx_stores_category ON stores(category_id);
CREATE INDEX idx_stores_area ON stores(area_id);
CREATE INDEX idx_merchant_user_stores_merchant ON merchant_user_stores(merchant_user_id);
CREATE INDEX idx_merchant_user_stores_store ON merchant_user_stores(store_id);
CREATE INDEX idx_branches_store ON branches(store_id);
CREATE INDEX idx_store_requests_normalized_area ON store_requests(normalized_store_name, area_id);
CREATE INDEX idx_store_requests_status ON store_requests(status);
CREATE INDEX idx_deals_status ON deals(status);
CREATE INDEX idx_deals_store ON deals(store_id);
CREATE INDEX idx_deals_category ON deals(category_id);
CREATE INDEX idx_deals_area ON deals(area_id);
CREATE INDEX idx_deals_dates ON deals(start_date, end_date);
CREATE INDEX idx_deal_reports_status ON deal_reports(status);
CREATE INDEX idx_campaigns_status_dates ON campaigns(status, start_date, end_date);
CREATE INDEX idx_campaign_target_categories_category ON campaign_target_categories(category_id);
CREATE INDEX idx_campaign_target_areas_area ON campaign_target_areas(area_id);
CREATE INDEX idx_placements_type_status_dates ON placements(placement_type, status, start_date, end_date);
CREATE INDEX idx_notifications_user_status ON notifications(user_id, status);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_admin_created ON audit_logs(admin_user_id, created_at);
CREATE INDEX idx_analytics_events_entity ON analytics_events(entity_type, entity_id);
CREATE INDEX idx_analytics_events_type_created ON analytics_events(event_type, created_at);
