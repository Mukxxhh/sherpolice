import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/providers/Providers";

export const metadata: Metadata = {
  title: "SHER — Andhra Pradesh Police",
  description: "Andhra Pradesh Police Command Intelligence Platform",
  icons: {
    icon: "/favicon.svg",
    apple: "/ap-police-logo.svg",
  },
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  themeColor: "#00D4FF",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="bg-bg-base text-text-primary min-h-screen antialiased font-ui">
        <Providers>{children}</Providers>
        <div className="scanline-overlay" />
      </body>
    </html>
  );
}
