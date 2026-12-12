"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { adminApi, clearAdminSession, readAdminSession } from "@/lib/api";
import { roleLabel } from "@/lib/admin-labels";

const navItems = [
  ["/dashboard", "الرئيسية"],
  ["/stores", "المتاجر"],
  ["/deal-reviews", "مراجعة العروض"],
  ["/store-requests", "طلبات المتاجر"],
  ["/reports", "البلاغات"],
  ["/taxonomy", "الفئات والمناطق"],
  ["/seasons", "المواسم والحملات"],
  ["/placements", "البنرات والتمييز"],
  ["/admin-users", "المستخدمون والصلاحيات"],
  ["/audit-log", "سجل النشاط"],
  ["/analytics", "الإحصائيات"],
  ["/account", "حسابي"],
  ["/", "تسجيل الخروج"],
];

export function AdminLayout({
  children,
  title,
  eyebrow,
}: {
  children: React.ReactNode;
  title: string;
  eyebrow?: string;
}) {
  const [role, setRole] = useState("...");
  const [adminName, setAdminName] = useState("");
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    const session = readAdminSession();
    if (!session?.accessToken) {
      setRole("غير مسجل");
      return;
    }
    adminApi
      .me(session.accessToken)
      .then((profile) => {
        setRole(roleLabel(profile.role));
        setAdminName(profile.name || profile.email || "");
      })
      .catch(() => setRole("غير متاح"));
  }, []);

  return (
    <div className="admin-shell">
      <aside className="sidebar">
        <Link href="/dashboard" className="brand">
          <span className="brand-mark">A</span>
          <span>
            <strong>Affario</strong>
            <small>لوحة الإدارة</small>
          </span>
        </Link>
        <button
          className="mobile-menu-toggle"
          type="button"
          aria-expanded={isMenuOpen}
          onClick={() => setIsMenuOpen((current) => !current)}
        >
          القائمة
        </button>
        <nav
          className={`nav-list ${isMenuOpen ? "open" : ""}`}
          aria-label="تنقل لوحة الإدارة"
        >
          {navItems.map(([href, label]) => (
            <Link
              href={href}
              className="nav-item"
              key={href}
              onClick={() => {
                setIsMenuOpen(false);
                if (href === "/") {
                  clearAdminSession();
                }
              }}
            >
              {label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="main-panel">
        <header className="page-header">
          <div>
            {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
            <h1>{title}</h1>
          </div>
          <div className="role-box read-only-role">
            <span>الدور الحالي</span>
            <strong>{role}</strong>
            {adminName ? <small>{adminName}</small> : null}
          </div>
        </header>
        {children}
      </main>
    </div>
  );
}

export function Badge({ value }: { value: string }) {
  const tone =
    value.includes("نشط") || value.includes("منشور") || value.includes("تم الحل")
      ? "success"
      : value.includes("مرفوض") || value.includes("موقوف")
        ? "danger"
        : value.includes("بانتظار") || value.includes("قيد") || value.includes("مفتوح")
          ? "warning"
          : "neutral";
  return <span className={`badge ${tone}`}>{value}</span>;
}

export function ImageBox({ label = "صورة" }: { label?: string }) {
  return <div className="image-box">{label}</div>;
}
