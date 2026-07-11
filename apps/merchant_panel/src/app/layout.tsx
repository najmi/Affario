import type { Metadata } from "next";
import "./globals.css";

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
      <body>{children}</body>
    </html>
  );
}
