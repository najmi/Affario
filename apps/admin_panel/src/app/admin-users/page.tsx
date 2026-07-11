import { UnsupportedAdminSection } from "@/components/UnsupportedAdminSection";

export default function AdminUsersPage() {
  return (
    <UnsupportedAdminSection
      title="المستخدمون والصلاحيات"
      reason="عرض وإدارة مستخدمي الإدارة يحتاج واجهة Backend مخصصة. الدور الحالي يعرض للقراءة فقط من جلسة المصادقة."
    />
  );
}
