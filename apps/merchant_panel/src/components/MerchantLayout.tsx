"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { merchantApi } from "@/lib/api";
import { clearMerchantSession, loadMerchantSession } from "@/lib/session";

const navItems = [
  { href: "/dashboard", label: "الرئيسية" },
  { href: "/analytics", label: "تقرير الأداء" },
  { href: "/store-profile", label: "بيانات المتجر" },
];

export function MerchantLayout({
  children,
  title,
  eyebrow,
}: {
  children: React.ReactNode;
  title: React.ReactNode;
  eyebrow?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();

  async function logout() {
    const confirmed = window.confirm("هل تريد تسجيل الخروج؟");
    if (!confirmed) {
      return;
    }
    const session = loadMerchantSession();
    clearMerchantSession();
    if (session?.accessToken) {
      try {
        await merchantApi.logout(session.accessToken);
      } catch {
        // Local logout should still complete if the token is already expired.
      }
    }
    router.replace("/");
  }

  return (
    <div className="merchant-shell">
      <aside className="sidebar">
        <Link href="/dashboard" className="brand">
          <span className="brand-mark">A</span>
          <span>
            <strong>Affario</strong>
            <small>لوحة التجار</small>
          </span>
        </Link>
        <nav className="nav-list" aria-label="تنقل لوحة التجار">
          {navItems.map((item) => (
            <Link
              href={item.href}
              key={item.href}
              className={`nav-item ${pathname === item.href ? "nav-item-active" : ""}`}
              aria-current={pathname === item.href ? "page" : undefined}
            >
              {item.label}
            </Link>
          ))}
          <button className="nav-item nav-button" type="button" onClick={logout}>
            تسجيل الخروج
          </button>
        </nav>
      </aside>

      <main className="main-panel">
        <header className="page-header">
          <div>
            {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
            <h1>{title}</h1>
          </div>
        </header>
        {children}
      </main>
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const tone =
    status === "active" || status === "published" || status === "منشور"
      ? "success"
      : status === "rejected" || status === "مرفوض"
        ? "danger"
        : status === "pending_review" ||
            status === "pending" ||
            status === "draft" ||
            status === "بانتظار المراجعة"
          ? "warning"
          : "neutral";

  return <span className={`badge ${tone}`}>{statusLabel(status)}</span>;
}

export function statusLabel(status?: string | null): string {
  const labels: Record<string, string> = {
    active: "نشط",
    published: "منشور",
    inactive: "غير نشط",
    draft: "مسودة",
    pending: "بانتظار المراجعة",
    pending_review: "بانتظار المراجعة",
    needs_edit: "يحتاج تعديل",
    paused: "متوقف",
    expired: "منتهي",
    rejected: "مرفوض",
    merchant_owner: "مالك المتجر",
    merchant_staff: "موظف متجر",
  };
  return status ? labels[status] ?? status : "غير محدد";
}

export function MockImage({ label = "صورة العرض" }: { label?: string }) {
  return (
    <div className="mock-image" aria-label={label}>
      <span>{label}</span>
    </div>
  );
}
