import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import { Suspense } from "react";
import { CartDrawer } from "@/components/CartDrawer";
import { CartProvider } from "@/components/CartProvider";
import { Footer } from "@/components/Footer";
import { NavigationProgressBar } from "@/components/NavigationProgressBar";
import { ChristmasSnow } from "@/components/motion/ChristmasSnow";
import { EntranceSparkles } from "@/components/motion/EntranceSparkles";
import { Navbar } from "@/components/Navbar";
import "./globals.css";

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "BOSKIN | Sniper · Phantom · Venom · Royal Perfumes",
  description:
    "Discover Boskin small-batch luxury perfumes — Sniper, Phantom, Venom, and Royal. Long-lasting Extraits with live order tracking and verified bottle authenticity.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${montserrat.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col overflow-x-hidden bg-[#0b0a09] text-[#f5efe6]">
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
