"use client";

import dynamic from "next/dynamic";

const WalletLoading = () => (
  <div className="min-h-[60vh] flex items-center justify-center">
    <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/10 border-t-brass-300" />
  </div>
);

// The wallet pulls in the Solana, Ethereum and Bitcoin libraries and holds the seed phrase,
// so it is loaded only when visited and rendered only in the browser, never on the server.
const CryptoLayout = dynamic(
  () => import("./CryptoLayout").then((m) => m.CryptoLayout),
  { ssr: false, loading: WalletLoading },
);

export default function WalletLoader() {
  return <CryptoLayout />;
}
