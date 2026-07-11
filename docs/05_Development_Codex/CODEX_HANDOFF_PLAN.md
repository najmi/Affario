# Codex Handoff Plan

## مبدأ العمل

لا تطلب من Codex بناء التطبيق كاملاً دفعة واحدة. اطلب منه مرحلة صغيرة واضحة، مع الرجوع إلى المستندات.

## Recommended Development Order

```mermaid
flowchart TD
    A[Create repository structure] --> B[Backend data model + migrations]
    B --> C[User App shell + navigation]
    C --> D[Home + Deals + Store screens]
    D --> E[Search + Favorites + Request Store]
    E --> F[Merchant Web Panel]
    F --> G[Super Admin Panel]
    G --> H[QA + UAT]
```

## Step 1: Repository Setup

Codex task:

```text
Create the project folder structure described in docs/00_Project_Index/PROJECT_FOLDER_STRUCTURE.md. Add placeholder README files for apps/user_app, apps/merchant_panel, apps/admin_panel, backend, packages, infrastructure, design, and QA. Do not implement business logic yet.
```

## Step 2: Backend Foundation

Codex task:

```text
Using docs/04_Data_API/DATA_MODEL_DRAFT.md, create the initial backend data models and migrations for User, Store, Branch, Deal, Category, Area, Campaign, StoreRequest, DealReport, Favorite, Follow, and AnalyticsEvent. Include seed data for Tripoli areas and MVP categories. Add tests for model creation and relationships.
```

## Step 3: API Foundation

Codex task:

```text
Using docs/04_Data_API/API_REQUIREMENTS_DRAFT.md, implement API routes for home, deals, stores, search, favorites, store requests, and deal reports. Add validation rules from docs/02_Requirements/BUSINESS_RULES.md. Include API tests.
```

## Step 4: User App Shell

Codex task:

```text
Build the User App navigation shell with RTL Arabic support and bottom navigation: القائمة | المفضلة | الرئيسية | المتاجر | العروض. Use the approved UI direction in docs/03_UX_UI/APPROVED_UI_REFERENCE.md. Implement placeholder screens first.
```

## Step 5: User App Core Screens

Codex task:

```text
Implement the User App core screens based on docs/03_UX_UI/USER_APP_SCREEN_SPECS.md and docs/03_UX_UI/SCREEN_BY_SCREEN_WIREFRAME_PLAN.md. Start with Home, Deals List, Deal Details, Store Details, Search, Stores List, Favorites, Menu, Request Store, Login/OTP, and Location Selection.
```

## Step 6: Merchant Panel

Codex task:

```text
Build the Merchant Web Panel based on docs/03_UX_UI/MERCHANT_PANEL_SCREEN_SPECS.md. Include login, dashboard, deals list, add/edit deal, deal status, analytics, and store profile. Offers must go to Pending Review before publishing.
```

## Step 7: Super Admin Panel

Codex task:

```text
Build the Super Admin Panel based on docs/03_UX_UI/ADMIN_PANEL_SCREEN_SPECS.md. Include dashboard, stores, pending deals review, store requests, campaigns, banners, categories, areas, reports, and analytics.
```

## Step 8: QA

Codex task:

```text
Create automated and manual test cases based on docs/06_QA_Acceptance/QA_TEST_PLAN.md and docs/06_QA_Acceptance/UAT_CHECKLIST.md. Ensure all MVP acceptance criteria pass.
```

## Development Rule

At the end of each Codex task:
- Update README for what was implemented.
- Add tests where possible.
- List assumptions and TODOs.
- Do not silently change product decisions.
