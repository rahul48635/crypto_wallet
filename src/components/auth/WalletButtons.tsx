"use client";

import { useState } from "react";
import { ExternalLink, Loader2, Wallet } from "lucide-react";
import {
  isMobileBrowser,
  proveWalletGroup,
  useBrowserWallets,
  walletDeepLinks,
  type WalletGroup,
  type WalletProof,
} from "@/lib/browser-wallets";

const CHAIN_LABEL = { ethereum: "EVM", solana: "SOL" } as const;

/**
 * One button per wallet app (MetaMask, Phantom, ...). Clicking it connects every chain that wallet
 * holds and proves each address, so all of them land on the same account.
 * With no wallet installed, offers to reopen the page inside a wallet app's browser.
 */
export default function WalletButtons({
  onProof,
  label = "Continue with",
}: {
  onProof: (claim: { walletName: string; proofs: WalletProof[] }, group: WalletGroup) => Promise<void>;
  label?: string;
}) {
  const { wallets, ready } = useBrowserWallets();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  // Only rendered once discovery has finished on the client, so reading window here is safe.
  const [links] = useState(() => (typeof window === "undefined" ? [] : walletDeepLinks(window.location.href)));
  const [mobile] = useState(isMobileBrowser);

  async function go(g: WalletGroup) {
    setBusy(g.key);
    setError(null);
    setNote(null);
    try {
      const { proofs, skipped } = await proveWalletGroup(g);
      if (skipped.length) setNote(`Skipped ${skipped.map((s) => CHAIN_LABEL[s.chain as keyof typeof CHAIN_LABEL] ?? s.chain).join(", ")}: not approved in ${g.name}.`);
      await onProof({ walletName: g.name, proofs }, g);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setError(/reject|denied|cancel/i.test(msg) ? "Request cancelled in the wallet." : msg);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-2">
      {wallets.map((g) => (
        <button key={g.key} type="button" className="btn-ghost w-full justify-start" disabled={!!busy} onClick={() => go(g)}>
          {g.icon ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={g.icon} alt="" className="h-5 w-5 rounded" />
          ) : (
            <Wallet className="h-4 w-4" />
          )}
          <span className="flex-1 text-left">
            {label} {g.name}
          </span>
          <span className="flex gap-1">
            {g.connectors.map((c) => (
              <span key={c.chain} className="rounded-md bg-white/[0.05] px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-zinc-400">
                {CHAIN_LABEL[c.chain]}
              </span>
            ))}
          </span>
          {busy === g.key && <Loader2 className="h-4 w-4 animate-spin" />}
        </button>
      ))}

      {wallets.some((g) => g.connectors.length > 1) && (
        <p className="text-[11px] leading-relaxed text-zinc-500">
          Your wallet asks you to approve once per network. Every address it holds is linked to the same account.
        </p>
      )}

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
      {note && <p className="text-xs text-zinc-400">{note}</p>}
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
