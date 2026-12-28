import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

// opsz ekseni: büyük başlıklarda Inter "Display" kesimine geçer (SF Pro Display / Text ayrımına benzer).
const inter = Inter({ variable: "--font-inter", subsets: ["latin", "latin-ext"], display: "swap", axes: ["opsz"] });

export const metadata: Metadata = {
  title: { default: "Fikir Atölyesi", template: "%s · Fikir Atölyesi" },
  description: "İş fikirlerini ve projeleri takip etme sistemi",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f5f7" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="tr" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans`}>{children}</body>
    </html>
  );
}
