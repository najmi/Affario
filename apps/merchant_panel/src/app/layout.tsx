import type { Metadata } from "next";
import "./globals.css";
import { MerchantRouteGuard } from "@/components/MerchantRouteGuard";

export const metadata: Metadata = {
  title: "Affario - لوحة التجار",
  description: "لوحة تجار Affario",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl">
      <body><MerchantRouteGuard>{children}</MerchantRouteGuard></body>
    </html>
  );
}
