import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/navbar/Navbar";
import Footer from "@/components/Footer";
import ChatbaseScript from "@/components/ChatbaseScript";
import { MnemonicProvider } from "@/contexts/MneumonicContext";
import { BRAND } from "@/config/brand";
import AuthProvider from "@/components/auth/AuthProvider";

const sans = Geist({ subsets: ["latin"], variable: "--font-sans" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-serif" });

export const metadata: Metadata = {
  title: { default: BRAND.full, template: `%s | ${BRAND.full}` },
  description: BRAND.tagline,
};

export const viewport: Viewport = { themeColor: "#08080a", colorScheme: "dark" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`dark ${sans.variable} ${mono.variable} ${serif.variable}`}>
      <body>
        {/* The provider sits above every page so the seed phrase survives client-side navigation. */}
        <AuthProvider>
          <MnemonicProvider>
            <div className="flex min-h-screen w-full flex-col">
              <Navbar />
              <div className="flex-1">{children}</div>
              <Footer />
            </div>
          </MnemonicProvider>
        </AuthProvider>
        <ChatbaseScript />
      </body>
    </html>
  );
}
