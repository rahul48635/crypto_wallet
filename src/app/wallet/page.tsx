import type { Metadata } from "next";
import WalletLoader from "@/components/WalletLoader";

export const metadata: Metadata = { title: "Wallet | Spell Chain" };

export default function WalletPage() {
  return <WalletLoader />;
}
