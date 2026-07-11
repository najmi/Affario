import { UnsupportedAdminSection } from "@/components/UnsupportedAdminSection";

export default function ReportsPage() {
  return (
    <UnsupportedAdminSection
      title="البلاغات"
      reason="لا توجد حاليا واجهات تشغيلية للبلاغات في الخادم، لذلك تم إيقاف بيانات العرض الوهمية والأزرار غير المدعومة."
    />
  );
}
