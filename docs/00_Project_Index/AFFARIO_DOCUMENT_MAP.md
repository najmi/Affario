# Affario Document Map

## 1. Product Strategy
- `01_Product_Strategy/PRODUCT_BLUEPRINT_V2.md`  
  الخريطة الشاملة للمنتج.
- `01_Product_Strategy/MVP_SCOPE_AND_DECISIONS.md`  
  نطاق MVP والقرارات المثبتة والمؤجلة.

## 2. Requirements
- `02_Requirements/USER_STORIES_AND_ACCEPTANCE_CRITERIA.md`  
  قصص المستخدم ومعايير القبول.
- `02_Requirements/BUSINESS_RULES.md`  
  قواعد العمل الأساسية.
- `02_Requirements/SMART_LAYER_REQUIREMENTS.md`  
  الطبقة الذكية: مواسم، حملات، بحث، فلاتر، Area Fallback.

## 3. UX/UI
- `03_UX_UI/APPROVED_UI_REFERENCE.md`  
  الشاشات المعتمدة بصرياً وما لا يجب تغييره.
- `03_UX_UI/SCREEN_BY_SCREEN_WIREFRAME_PLAN.md`  
  خطة الشاشة شاشة.
- `03_UX_UI/USER_APP_SCREEN_SPECS.md`  
  مواصفات شاشات تطبيق المستخدم.
- `03_UX_UI/MERCHANT_PANEL_SCREEN_SPECS.md`  
  مواصفات لوحة التاجر.
- `03_UX_UI/ADMIN_PANEL_SCREEN_SPECS.md`  
  مواصفات لوحة الإدارة.

## 4. Data & API
- `04_Data_API/DATA_MODEL_DRAFT.md`  
  نموذج البيانات المقترح.
- `04_Data_API/API_REQUIREMENTS_DRAFT.md`  
  المتطلبات الأولية للـ API.
- `04_Data_API/ANALYTICS_EVENTS.md`  
  أحداث القياس والتحليلات.

## 5. Development & Codex
- `05_Development_Codex/CODEX_HANDOFF_PLAN.md`  
  طريقة تسليم المشروع إلى Codex.
- `05_Development_Codex/DEVELOPMENT_BACKLOG.md`  
  Backlog مقسم إلى مراحل.
- `05_Development_Codex/TECHNICAL_ASSUMPTIONS.md`  
  افتراضات تقنية يجب تثبيتها أو تعديلها.

## 6. QA & Acceptance
- `06_QA_Acceptance/QA_TEST_PLAN.md`  
  خطة الاختبار.
- `06_QA_Acceptance/UAT_CHECKLIST.md`  
  قائمة قبول النسخة الأولى.

## 7. Operations
- `07_Operations_Admin/CONTENT_OPERATIONS_GUIDE.md`  
  تشغيل المحتوى والعروض والحملات.
- `07_Operations_Admin/MERCHANT_ONBOARDING_FLOW.md`  
  مسار إدخال التجار.

## Visual Overview

```mermaid
flowchart TD
    A[Blueprint] --> B[Requirements]
    B --> C[UX/UI Screens]
    C --> D[Data Model + API]
    D --> E[Codex Development Backlog]
    E --> F[QA + UAT]
    F --> G[MVP Launch]
```
