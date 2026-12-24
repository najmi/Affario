/** Arabic labels for admin roles and audit actions; unknown keys fall back to the raw value. */
export const roleLabels: Record<string, string> = {
  super_admin: "مدير عام",
  operations_manager: "مدير العمليات",
  admin: "مشرف",
  content_reviewer: "مراجع محتوى",
  sales_agent: "مندوب مبيعات",
  support_agent: "دعم فني",
  marketing_manager: "مدير تسويق",
  analyst_viewer: "محلل (عرض فقط)",
  merchant_owner: "صاحب متجر",
  merchant_staff: "موظف متجر",
  user: "مستخدم",
  system: "النظام",
};

export const actionLabels: Record<string, string> = {
  admin_user_created: "إنشاء حساب إداري",
  admin_user_updated: "تعديل حساب إداري",
  admin_user_password_reset: "إعادة تعيين كلمة مرور",
  admin_password_changed: "تغيير كلمة المرور",
  login_success: "تسجيل دخول",
  login_failed: "محاولة دخول فاشلة",
  logout: "تسجيل خروج",
  refresh_token_rotated: "تجديد الجلسة",
  user_login_blocked: "منع دخول حساب موقوف",
  user_login_success: "دخول مستخدم التطبيق",
  user_logout: "خروج مستخدم التطبيق",
  user_otp_requested: "طلب رمز تحقق",
  user_otp_verified: "تحقق برمز",
  user_otp_failed: "رمز تحقق خاطئ",
  user_refresh_token_rotated: "تجديد جلسة مستخدم",
  user_suggested_store_created: "اقتراح متجر من مستخدم",
  guest_store_suggestion_created: "اقتراح متجر من زائر",
  offer_approved: "اعتماد عرض",
  offer_rejected: "رفض عرض",
  offer_paused_by_admin: "إيقاف عرض من الإدارة",
  offer_resumed_by_admin: "استئناف عرض من الإدارة",
  offer_resume_sent_to_review_by_admin: "إعادة عرض للمراجعة",
  media_uploaded: "رفع صورة",
  merchant_lead_status_updated: "تحديث حالة طلب تاجر",
};

/** Field names and values that appear in audit old/new values. */
export const fieldLabels: Record<string, string> = {
  status: "الحالة",
  role: "الدور",
  name: "الاسم",
  email: "البريد",
  via: "عبر",
  reason: "السبب",
};

export const valueLabels: Record<string, string> = {
  active: "نشط",
  disabled: "موقوف",
  suspended: "موقوف",
  inactive: "غير نشط",
  pending_review: "بانتظار المراجعة",
  approved: "معتمد",
  rejected: "مرفوض",
  paused: "موقوف مؤقتًا",
  draft: "مسودة",
  expired: "منتهي",
  cli: "سطر الأوامر",
  ...Object.fromEntries(Object.entries(roleLabels)),
};

export function valueLabel(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  const text = String(value);
  return valueLabels[text] ?? text;
}

export const entityLabels: Record<string, string> = {
  admin_user: "حساب إداري",
  deal: "عرض",
  store: "متجر",
  store_request: "طلب متجر",
  auth: "دخول",
  media_asset: "صورة",
};

export function roleLabel(name?: string | null): string {
  return name ? roleLabels[name] ?? name : "غير محدد";
}

export function formatDateTime(value?: string | null): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat("ar-LY", { dateStyle: "medium", timeStyle: "short" }).format(
    new Date(value),
  );
}
