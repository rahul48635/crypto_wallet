"use client";

import dynamic from "next/dynamic";

const WalletLoading = () => (
  <div className="min-h-[60vh] flex items-center justify-center">
    <div className="w-10 h-10 rounded-full border-4 border-indigo-200 border-t-indigo-600 animate-spin" />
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
