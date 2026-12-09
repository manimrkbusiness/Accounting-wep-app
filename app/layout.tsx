import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { NumberInputGuard } from "./NumberInputGuard";
import { LanguageProvider } from "./lib/i18n";
import { Analytics } from "./Analytics";

const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], display: "swap", variable: "--font-sans" });

export const metadata: Metadata = {
  metadataBase: new URL("https://bizztrack.in"),
  title: "BizzTrack — Coconut Trading Software for Purchases, Stock & Profit",
  description: "Manage coconut purchases, stock, sales, husk, expenses and payments with BizzTrack. Simple coconut trading software for traders in South India.",
  keywords: ["coconut trading software", "coconut business management software", "coconut purchase management", "coconut stock management", "coconut trader accounting software", "coconut sales and profit tracking", "coconut trading software Tamil Nadu"],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "https://bizztrack.in/",
    siteName: "BizzTrack",
    title: "BizzTrack — Coconut Trading Software for Purchases, Stock & Profit",
    description: "Manage coconut purchases, stock, sales, husk, expenses and payments with BizzTrack. Simple coconut trading software for traders in South India."
  }
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body><NumberInputGuard /><Analytics /><LanguageProvider>{children}</LanguageProvider></body>
    </html>
  );
}
