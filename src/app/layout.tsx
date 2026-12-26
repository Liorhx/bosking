import type { Metadata, Viewport } from "next";
import { Montserrat } from "next/font/google";
import { Suspense } from "react";
import { CartDrawer } from "@/components/CartDrawer";
import { CartProvider } from "@/components/CartProvider";
import { Footer } from "@/components/Footer";
import { MetaPixel } from "@/components/MetaPixel";
import { NavigationProgressBar } from "@/components/NavigationProgressBar";
import { ChristmasSnow } from "@/components/motion/ChristmasSnow";
import { EntranceSparkles } from "@/components/motion/EntranceSparkles";
import { Navbar } from "@/components/Navbar";
import { getSeoSiteUrl } from "@/lib/env";
import "./globals.css";

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const siteUrl = getSeoSiteUrl();

export const viewport: Viewport = {
  themeColor: "#0b0a09",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "BOSKIN | Sniper · Phantom · Venom · Royal Extraits",
    template: "%s | BOSKIN",
  },
  description:
    "Boskin small-batch luxury extraits — Sniper, Phantom, Venom, and Royal. Crafted with 30%–40% pure fragrance oil for 48–72 hours of presence.",
  keywords: [
    "Boskin perfumes",
    "Boskin Sniper",
    "Boskin Phantom",
    "Boskin Venom",
    "Boskin Royal",
    "long lasting perfume India",
    "extrait de parfum 50ml",
    "luxury oud perfume India",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: siteUrl,
    siteName: "BOSKIN",
    title: "BOSKIN | Sniper · Phantom · Venom · Royal Extraits",
    description:
      "30%–40% pure fragrance oil extraits built to last 48–72 hours. Shop 50ml bottles or build your 3-pack collection.",
    images: [
      {
        url: "/perfumes/boskin-sniper.webp",
        width: 850,
        height: 850,
        alt: "Boskin Signature Extraits",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "BOSKIN | Luxury Signature Extraits",
    description:
      "30%–40% pure fragrance oil extraits crafted for 48–72 hours of presence.",
    images: ["/perfumes/boskin-sniper.webp"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${montserrat.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col overflow-x-hidden bg-[#0b0a09] text-[#f5efe6]">
        <Suspense fallback={null}>
          <MetaPixel />
        </Suspense>
        <CartProvider>
          <Suspense fallback={null}>
            <NavigationProgressBar />
          </Suspense>
          <ChristmasSnow />
          <EntranceSparkles />
          <Navbar />
          <CartDrawer />
          <main className="flex-1">{children}</main>
          <Footer />
        </CartProvider>
      </body>
    </html>
  );
}
