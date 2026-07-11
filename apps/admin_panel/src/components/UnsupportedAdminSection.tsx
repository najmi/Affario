import { AdminLayout } from "@/components/AdminLayout";

export function UnsupportedAdminSection({
  title,
  reason,
}: {
  title: string;
  reason?: string;
}) {
  return (
    <AdminLayout title={title} eyebrow="قسم غير مفعل حاليا">
      <section className="card controlled-placeholder">
        <h2>هذا القسم غير مفعّل حالياً</h2>
        <p className="helper">
          يحتاج دعماً في الخادم وقاعدة البيانات قبل التفعيل. سيتم تفعيله في
          مرحلة لاحقة.
        </p>
        {reason ? <p className="helper">{reason}</p> : null}
      </section>
    </AdminLayout>
  );
}
