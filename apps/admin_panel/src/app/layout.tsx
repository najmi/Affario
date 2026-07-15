import type { Metadata } from "next";
import { AdminRouteGuard } from "@/components/AdminRouteGuard";
import "./globals.css";

export const metadata: Metadata = {
  title: "Affario - لوحة الإدارة",
  description: "لوحة إدارة Affario الداخلية",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl">
      <body><AdminRouteGuard>{children}</AdminRouteGuard></body>
    </html>
  );
}
