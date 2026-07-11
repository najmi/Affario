-- CreateTable
CREATE TABLE "roles" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "permissions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "key" TEXT NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "role_permissions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "role_id" UUID NOT NULL,
    "permission_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "phone" TEXT,
    "phone_verified_at" TIMESTAMPTZ,
    "name" TEXT,
    "city_id" UUID,
    "area_id" UUID,
    "location_permission_status" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role_id" UUID NOT NULL,
    "status" TEXT NOT NULL,
    "last_login_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "merchant_users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "email" TEXT,
    "phone" TEXT,
    "password_hash" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "last_login_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "merchant_users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categories" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name_ar" TEXT NOT NULL,
    "icon" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cities" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name_ar" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "areas" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "city_id" UUID NOT NULL,
    "name_ar" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "areas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "media_assets" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "uploaded_by_user_id" UUID,
    "uploaded_by_merchant_user_id" UUID,
    "uploaded_by_admin_user_id" UUID,
    "owner_type" TEXT,
    "owner_id" UUID,
    "usage_type" TEXT NOT NULL,
    "original_filename" TEXT,
    "sanitized_filename" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "file_size_bytes" INTEGER NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "storage_provider" TEXT NOT NULL,
    "storage_key" TEXT NOT NULL,
    "image_url" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "media_assets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "area_fallbacks" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "area_id" UUID NOT NULL,
    "fallback_area_id" UUID NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "area_fallbacks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stores" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name_ar" TEXT NOT NULL,
    "normalized_name" TEXT NOT NULL,
    "logo_image_id" UUID,
    "cover_image_id" UUID,
    "category_id" UUID NOT NULL,
    "description" TEXT,
    "city_id" UUID NOT NULL,
    "area_id" UUID NOT NULL,
    "address" TEXT,
    "latitude" DECIMAL(10,7),
    "longitude" DECIMAL(10,7),
    "phone" TEXT,
    "whatsapp" TEXT,
    "instagram_url" TEXT,
    "facebook_url" TEXT,
    "opening_hours" TEXT,
    "status" TEXT NOT NULL,
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "created_by_admin_user_id" UUID,
    "updated_by_admin_user_id" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "merchant_user_stores" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "merchant_user_id" UUID NOT NULL,
    "store_id" UUID NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'manager',
    "status" TEXT NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "merchant_user_stores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "branches" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "store_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "city_id" UUID NOT NULL,
    "area_id" UUID NOT NULL,
    "address" TEXT,
    "latitude" DECIMAL(10,7),
    "longitude" DECIMAL(10,7),
    "phone" TEXT,
    "whatsapp" TEXT,
    "opening_hours" TEXT,
    "status" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "branches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "store_requests" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "suggested_store_name" TEXT NOT NULL,
    "normalized_store_name" TEXT NOT NULL,
    "category_id" UUID,
    "city_id" UUID,
    "area_id" UUID,
    "address" TEXT,
    "phone" TEXT,
    "whatsapp" TEXT,
    "instagram_url" TEXT,
    "facebook_url" TEXT,
    "request_count" INTEGER NOT NULL DEFAULT 1,
    "status" TEXT NOT NULL,
    "priority" TEXT,
    "assigned_to_sales_user_id" UUID,
    "converted_store_id" UUID,
    "converted_by_admin_user_id" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "store_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "store_request_submissions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "store_request_id" UUID NOT NULL,
    "user_id" UUID,
    "source" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "store_request_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "store_request_notes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "store_request_id" UUID NOT NULL,
    "admin_user_id" UUID NOT NULL,
    "note" TEXT NOT NULL,
    "note_type" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "store_request_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "deal_templates" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "key" TEXT NOT NULL,
    "name_ar" TEXT NOT NULL,
    "example_ar" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "deal_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "deals" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "store_id" UUID NOT NULL,
    "branch_id" UUID,
    "scope" TEXT NOT NULL,
    "created_by_merchant_user_id" UUID,
    "reviewed_by_admin_user_id" UUID,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "category_id" UUID NOT NULL,
    "area_id" UUID,
    "template_key" TEXT,
    "discount_type" TEXT,
    "discount_value" DECIMAL(8,2),
    "display_discount_label" TEXT,
    "price_before" DECIMAL(12,2),
    "price_after" DECIMAL(12,2),
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "terms" TEXT,
    "availability_note" TEXT,
    "status" TEXT NOT NULL,
    "rejection_reason" TEXT,
    "merchant_visible_review_note" TEXT,
    "internal_review_note" TEXT,
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "is_seasonal" BOOLEAN NOT NULL DEFAULT false,
    "views_count" INTEGER NOT NULL DEFAULT 0,
    "whatsapp_clicks" INTEGER NOT NULL DEFAULT 0,
    "call_clicks" INTEGER NOT NULL DEFAULT 0,
    "direction_clicks" INTEGER NOT NULL DEFAULT 0,
    "share_count" INTEGER NOT NULL DEFAULT 0,
    "save_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "deals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "deal_images" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "deal_id" UUID NOT NULL,
    "media_asset_id" UUID,
    "uploaded_by_merchant_user_id" UUID,
    "uploaded_by_admin_user_id" UUID,
    "original_filename" TEXT,
    "sanitized_filename" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "file_size_bytes" INTEGER NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "storage_provider" TEXT NOT NULL,
    "storage_key" TEXT NOT NULL,
    "image_url" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'uploaded',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "deal_images_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "deal_review_notes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "deal_id" UUID NOT NULL,
    "admin_user_id" UUID NOT NULL,
    "note" TEXT NOT NULL,
    "reason" TEXT,
    "is_visible_to_merchant" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "deal_review_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "favorite_deals" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "deal_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "favorite_deals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "followed_stores" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "store_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "followed_stores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "deal_reports" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "deal_id" UUID NOT NULL,
    "user_id" UUID,
    "report_type" TEXT NOT NULL,
    "notes" TEXT,
    "status" TEXT NOT NULL,
    "resolved_by_admin_user_id" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "deal_reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "deal_report_notes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "deal_report_id" UUID NOT NULL,
    "admin_user_id" UUID NOT NULL,
    "note" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "deal_report_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "campaigns" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "internal_name" TEXT NOT NULL,
    "visible_title" TEXT NOT NULL,
    "campaign_type" TEXT NOT NULL,
    "hidden_trigger_reason" TEXT,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "status" TEXT NOT NULL,
    "is_hidden_trigger" BOOLEAN NOT NULL DEFAULT false,
    "created_by_admin_user_id" UUID,
    "updated_by_admin_user_id" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "campaigns_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "campaign_target_categories" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "campaign_id" UUID NOT NULL,
    "category_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "campaign_target_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "campaign_target_areas" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "campaign_id" UUID NOT NULL,
    "area_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "campaign_target_areas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "campaign_deals" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "campaign_id" UUID NOT NULL,
    "deal_id" UUID NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "campaign_deals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "placements" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "title" TEXT NOT NULL,
    "placement_type" TEXT NOT NULL,
    "target_type" TEXT NOT NULL,
    "target_id" UUID,
    "image_id" UUID,
    "image_url" TEXT,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "status" TEXT NOT NULL,
    "created_by_admin_user_id" UUID,
    "updated_by_admin_user_id" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "placements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT,
    "entity_type" TEXT,
    "entity_id" UUID,
    "scheduled_at" TIMESTAMPTZ,
    "sent_at" TIMESTAMPTZ,
    "read_at" TIMESTAMPTZ,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "analytics_events" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "event_type" TEXT NOT NULL,
    "user_id" UUID,
    "merchant_user_id" UUID,
    "admin_user_id" UUID,
    "store_id" UUID,
    "deal_id" UUID,
    "campaign_id" UUID,
    "placement_id" UUID,
    "entity_type" TEXT,
    "entity_id" UUID,
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "analytics_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "admin_user_id" UUID,
    "role" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" UUID,
    "old_value" JSONB,
    "new_value" JSONB,
    "reason" TEXT,
    "ip_address" INET,
    "user_agent" TEXT,
    "request_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "roles_name_key" ON "roles"("name");

-- CreateIndex
CREATE UNIQUE INDEX "permissions_key_key" ON "permissions"("key");

-- CreateIndex
CREATE UNIQUE INDEX "role_permissions_role_id_permission_id_key" ON "role_permissions"("role_id", "permission_id");

-- CreateIndex
CREATE UNIQUE INDEX "users_phone_key" ON "users"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "admin_users_email_key" ON "admin_users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "merchant_users_email_key" ON "merchant_users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "merchant_users_phone_key" ON "merchant_users"("phone");

-- CreateIndex
CREATE INDEX "areas_city_id_status_idx" ON "areas"("city_id", "status");

-- CreateIndex
CREATE INDEX "media_assets_owner_type_owner_id_idx" ON "media_assets"("owner_type", "owner_id");

-- CreateIndex
CREATE INDEX "media_assets_usage_type_status_idx" ON "media_assets"("usage_type", "status");

-- CreateIndex
CREATE UNIQUE INDEX "area_fallbacks_area_id_fallback_area_id_key" ON "area_fallbacks"("area_id", "fallback_area_id");

-- CreateIndex
CREATE INDEX "stores_status_idx" ON "stores"("status");

-- CreateIndex
CREATE INDEX "stores_category_id_idx" ON "stores"("category_id");

-- CreateIndex
CREATE INDEX "stores_area_id_idx" ON "stores"("area_id");

-- CreateIndex
CREATE INDEX "merchant_user_stores_merchant_user_id_idx" ON "merchant_user_stores"("merchant_user_id");

-- CreateIndex
CREATE INDEX "merchant_user_stores_store_id_idx" ON "merchant_user_stores"("store_id");

-- CreateIndex
CREATE UNIQUE INDEX "merchant_user_stores_merchant_user_id_store_id_key" ON "merchant_user_stores"("merchant_user_id", "store_id");

-- CreateIndex
CREATE INDEX "branches_store_id_idx" ON "branches"("store_id");

-- CreateIndex
CREATE INDEX "store_requests_normalized_store_name_area_id_idx" ON "store_requests"("normalized_store_name", "area_id");

-- CreateIndex
CREATE INDEX "store_requests_status_idx" ON "store_requests"("status");

-- CreateIndex
CREATE UNIQUE INDEX "deal_templates_key_key" ON "deal_templates"("key");

-- CreateIndex
CREATE INDEX "deals_status_idx" ON "deals"("status");

-- CreateIndex
CREATE INDEX "deals_store_id_idx" ON "deals"("store_id");

-- CreateIndex
CREATE INDEX "deals_category_id_idx" ON "deals"("category_id");

-- CreateIndex
CREATE INDEX "deals_area_id_idx" ON "deals"("area_id");

-- CreateIndex
CREATE INDEX "deals_start_date_end_date_idx" ON "deals"("start_date", "end_date");

-- CreateIndex
CREATE UNIQUE INDEX "favorite_deals_user_id_deal_id_key" ON "favorite_deals"("user_id", "deal_id");

-- CreateIndex
CREATE UNIQUE INDEX "followed_stores_user_id_store_id_key" ON "followed_stores"("user_id", "store_id");

-- CreateIndex
CREATE INDEX "deal_reports_status_idx" ON "deal_reports"("status");

-- CreateIndex
CREATE INDEX "campaigns_status_start_date_end_date_idx" ON "campaigns"("status", "start_date", "end_date");

-- CreateIndex
CREATE INDEX "campaign_target_categories_category_id_idx" ON "campaign_target_categories"("category_id");

-- CreateIndex
CREATE UNIQUE INDEX "campaign_target_categories_campaign_id_category_id_key" ON "campaign_target_categories"("campaign_id", "category_id");

-- CreateIndex
CREATE INDEX "campaign_target_areas_area_id_idx" ON "campaign_target_areas"("area_id");

-- CreateIndex
CREATE UNIQUE INDEX "campaign_target_areas_campaign_id_area_id_key" ON "campaign_target_areas"("campaign_id", "area_id");

-- CreateIndex
CREATE UNIQUE INDEX "campaign_deals_campaign_id_deal_id_key" ON "campaign_deals"("campaign_id", "deal_id");

-- CreateIndex
CREATE INDEX "placements_placement_type_status_start_date_end_date_idx" ON "placements"("placement_type", "status", "start_date", "end_date");

-- CreateIndex
CREATE INDEX "notifications_user_id_status_idx" ON "notifications"("user_id", "status");

-- CreateIndex
CREATE INDEX "analytics_events_entity_type_entity_id_idx" ON "analytics_events"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "analytics_events_event_type_created_at_idx" ON "analytics_events"("event_type", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_entity_type_entity_id_idx" ON "audit_logs"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "audit_logs_admin_user_id_created_at_idx" ON "audit_logs"("admin_user_id", "created_at");
