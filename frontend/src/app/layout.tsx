import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/providers/Providers";

export const metadata: Metadata = {
  title: "SHER — Andhra Pradesh Police",
  description: "Andhra Pradesh Police Command Intelligence Platform",
  icons: { icon: "/ap-police-logo.svg", apple: "/ap-police-logo.svg" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="te" suppressHydrationWarning>
      <body className="bg-bg-primary text-white min-h-screen antialiased scanline">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
