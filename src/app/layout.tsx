import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import Navbar from "@/components/navbar/Navbar";
import Footer from "@/components/Footer";
import ChatbaseScript from "@/components/ChatbaseScript";
import { MnemonicProvider } from "@/contexts/MneumonicContext";

export const metadata: Metadata = {
  title: "Spell Chain",
  description: "A browser wallet for Solana, Ethereum and Bitcoin from a single seed phrase.",
  icons: { icon: "/fav.png" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        {/* The provider sits above every page so the seed phrase survives client-side navigation. */}
        <MnemonicProvider>
          <div className="w-full flex flex-col items-center justify-between min-h-screen overflow-hidden">
            <Navbar />
            {children}
            <Footer />
          </div>
        </MnemonicProvider>
        <ChatbaseScript />
      </body>
    </html>
  );
}
