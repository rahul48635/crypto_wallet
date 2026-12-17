"use client";

import { useState } from "react";
import { ExternalLink, Loader2, Wallet } from "lucide-react";
import { isMobileBrowser, proveWallet, useBrowserWallets, walletDeepLinks, type BrowserWallet } from "@/lib/browser-wallets";

type Proof = { nonce: string; signature: string; address: string };

/**
 * Lists every wallet the browser exposes (EIP-6963, Wallet Standard or legacy globals).
 * With none installed, offers to reopen the page inside a wallet app's browser.
 */
export default function WalletButtons({
  onProof,
  label = "Continue with",
}: {
  onProof: (proof: Proof, wallet: BrowserWallet) => Promise<void>;
  label?: string;
}) {
  const { wallets, ready } = useBrowserWallets();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Only rendered once discovery has finished on the client, so reading window here is safe.
  const [links] = useState(() => (typeof window === "undefined" ? [] : walletDeepLinks(window.location.href)));
  const [mobile] = useState(isMobileBrowser);

  async function go(w: BrowserWallet) {
    setBusy(w.id);
    setError(null);
    try {
      await onProof(await proveWallet(w), w);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setError(/reject|denied|cancel/i.test(msg) ? "Request cancelled in the wallet." : msg);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-2">
      {wallets.map((w) => (
        <button key={w.id} type="button" className="btn-ghost w-full justify-start" disabled={!!busy} onClick={() => go(w)}>
          {w.icon ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={w.icon} alt="" className="h-5 w-5 rounded" />
          ) : (
            <Wallet className="h-4 w-4" />
          )}
          <span className="flex-1 text-left">
            {label} {w.name}
          </span>
          <span className="text-[11px] uppercase tracking-wider text-zinc-500">{w.chain === "ethereum" ? "EVM" : "Solana"}</span>
          {busy === w.id && <Loader2 className="h-4 w-4 animate-spin" />}
        </button>
      ))}

      {ready && wallets.length === 0 && (
        <div className="space-y-2">
          <p className="text-xs text-zinc-500">
            {mobile
              ? "No wallet found in this browser. Open this page in your wallet app:"
              : "No wallet extension found. Install MetaMask, Phantom, Rabby, Coinbase Wallet or Solflare, or open this page in a wallet app:"}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {links.map((l) => (
              <a key={l.id} href={l.href} className="btn-ghost text-xs" rel="noopener noreferrer">
                {l.name} <ExternalLink className="h-3 w-3" />
              </a>
            ))}
          </div>
        </div>
      )}

      {!ready && wallets.length === 0 && <p className="text-xs text-zinc-500">Looking for wallets in this browser…</p>}
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
