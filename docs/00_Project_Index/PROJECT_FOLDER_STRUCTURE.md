# Suggested Project Folder Structure

هذه بنية مقترحة للمستودع البرمجي حتى تكون مناسبة للتطوير عبر Codex وفريق التطوير.

```text
Affario/
├── docs/
│   ├── 00_Project_Index/
│   ├── 01_Product_Strategy/
│   ├── 02_Requirements/
│   ├── 03_UX_UI/
│   ├── 04_Data_API/
│   ├── 05_Development_Codex/
│   ├── 06_QA_Acceptance/
│   └── 07_Operations_Admin/
│
├── apps/
│   ├── user_app/
│   │   └── Flutter or React Native app
│   ├── merchant_panel/
│   │   └── Web control panel
│   └── admin_panel/
│       └── Super Admin web panel
│
├── backend/
│   ├── src/
│   ├── tests/
│   ├── migrations/
│   └── README.md
│
├── packages/
│   ├── shared_models/
│   ├── shared_ui/
│   └── api_client/
│
├── infrastructure/
│   ├── environments/
│   ├── deployment/
│   └── secrets.example.env
│
├── design/
│   ├── approved_references/
│   ├── wireframes/
│   ├── final_ui/
│   └── assets/
│
├── QA/
│   ├── test_cases/
│   ├── bug_reports/
│   └── release_checklists/
│
└── README.md
```

## ملاحظات مهمة

- يجب نسخ هذه الحزمة إلى مجلد `docs/` داخل المشروع.
- لا يبدأ Codex من الكود مباشرة؛ يبدأ من `CODEX_HANDOFF_PLAN.md` ثم ينفذ Backlog مرحلة مرحلة.
- يجب الاحتفاظ بالتصاميم المعتمدة داخل `design/approved_references/`.
