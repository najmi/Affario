-- Affario MVP Schema Draft
-- This is a planning schema. The final schema should match the selected backend stack and ORM.

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  phone TEXT UNIQUE,
  name TEXT,
  city_id TEXT,
  area_id TEXT,
  location_permission_status TEXT,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);

CREATE TABLE categories (
  id TEXT PRIMARY KEY,
  name_ar TEXT NOT NULL,
  icon TEXT,
  sort_order INTEGER,
  status TEXT,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);

CREATE TABLE areas (
  id TEXT PRIMARY KEY,
  city TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  sort_order INTEGER,
  status TEXT,
  nearby_area_ids TEXT,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);

CREATE TABLE stores (
  id TEXT PRIMARY KEY,
  name_ar TEXT NOT NULL,
  logo TEXT,
  cover_image TEXT,
  category_id TEXT,
  description TEXT,
  phone TEXT,
  whatsapp TEXT,
  instagram_url TEXT,
  facebook_url TEXT,
  city_id TEXT,
  area_id TEXT,
  address TEXT,
  latitude REAL,
  longitude REAL,
  opening_hours TEXT,
  status TEXT,
  is_featured BOOLEAN,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);

CREATE TABLE branches (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL,
  name TEXT,
  city_id TEXT,
  area_id TEXT,
  address TEXT,
  latitude REAL,
  longitude REAL,
  phone TEXT,
  opening_hours TEXT,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);

CREATE TABLE deals (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL,
  branch_id TEXT,
  title TEXT NOT NULL,
  description TEXT,
  image TEXT,
  category_id TEXT,
  discount_type TEXT,
  discount_value REAL,
  old_price REAL,
  new_price REAL,
  start_date TIMESTAMP,
  end_date TIMESTAMP NOT NULL,
  terms TEXT,
  status TEXT,
  is_featured BOOLEAN,
  views_count INTEGER DEFAULT 0,
  whatsapp_clicks INTEGER DEFAULT 0,
  call_clicks INTEGER DEFAULT 0,
  direction_clicks INTEGER DEFAULT 0,
  share_count INTEGER DEFAULT 0,
  save_count INTEGER DEFAULT 0,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);

CREATE TABLE campaigns (
  id TEXT PRIMARY KEY,
  internal_name TEXT NOT NULL,
  visible_title TEXT NOT NULL,
  campaign_type TEXT,
  start_date TIMESTAMP,
  end_date TIMESTAMP,
  target_categories TEXT,
  target_areas TEXT,
  banner_id TEXT,
  status TEXT,
  is_hidden_trigger BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);

CREATE TABLE store_requests (
  id TEXT PRIMARY KEY,
  suggested_store_name TEXT NOT NULL,
  normalized_store_name TEXT,
  category_id TEXT,
  city_id TEXT,
  area_id TEXT,
  address TEXT,
  phone TEXT,
  whatsapp TEXT,
  instagram_url TEXT,
  facebook_url TEXT,
  notes TEXT,
  requested_by_user_id TEXT,
  request_count INTEGER DEFAULT 1,
  status TEXT,
  admin_notes TEXT,
  assigned_to_sales_user_id TEXT,
  converted_store_id TEXT,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);

CREATE TABLE deal_reports (
  id TEXT PRIMARY KEY,
  deal_id TEXT NOT NULL,
  user_id TEXT,
  report_type TEXT,
  notes TEXT,
  status TEXT,
  admin_notes TEXT,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);

CREATE TABLE analytics_events (
  id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  user_id TEXT,
  deal_id TEXT,
  store_id TEXT,
  campaign_id TEXT,
  area_id TEXT,
  category_id TEXT,
  created_at TIMESTAMP
);
