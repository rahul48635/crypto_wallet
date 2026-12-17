"use client";

import { useMemo, useState } from "react";
import { Trash2, Wallet } from "lucide-react";
import WalletButtons from "@/components/auth/WalletButtons";
import type { WalletProof } from "@/lib/browser-wallets";

type Linked = { id: string; chain: string; address: string; walletName: string | null; lastUsed: string };

const CHAIN_LABEL: Record<string, string> = { ethereum: "EVM", solana: "SOL" };

export default function LinkedWallets({ initial }: { initial: Linked[] }) {
  const [wallets, setWallets] = useState(initial);
  const [error, setError] = useState<string | null>(null);

  // One card per wallet app, listing every chain address it holds.
  const groups = useMemo(() => {
    const m = new Map<string, Linked[]>();
    for (const w of wallets) {
      const k = w.walletName ?? "Other wallets";
      m.set(k, [...(m.get(k) ?? []), w]);
    }
    for (const list of m.values()) list.sort((a, b) => (a.chain === "ethereum" ? -1 : 1) - (b.chain === "ethereum" ? -1 : 1));
    return [...m.entries()];
  }, [wallets]);

  async function link(claim: { walletName: string; proofs: WalletProof[] }) {
    setError(null);
    const res = await fetch("/api/account/wallets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ walletName: claim.walletName, proofs: claim.proofs.map(({ nonce, signature, signedMessage }) => ({ nonce, signature, signedMessage })) }),
    });
    const body = await res.json();
    if (!res.ok) throw new Error(body.error ?? "Couldn't link that wallet.");
    const now = new Date().toISOString();
    setWallets((ws) => {
      const added = (body.wallets as Omit<Linked, "lastUsed">[]).map((w) => ({ ...w, lastUsed: now }));
      return [...ws.filter((w) => !added.some((a) => a.id === w.id)), ...added];
    });
  }

  async function unlink(query: string, keep: (w: Linked) => boolean) {
    setError(null);
    const res = await fetch(`/api/account/wallets?${query}`, { method: "DELETE" });
    if (res.ok) setWallets((ws) => ws.filter(keep));
    else setError("Couldn't remove that wallet.");
  }

  return (
    <section className="panel space-y-4 p-6">
      <div>
        <h2 className="text-sm font-medium text-zinc-100">Browser wallets</h2>
        <p className="mt-1 text-xs text-zinc-500">
          Each wallet is linked once, with every address it holds (EVM and Solana addresses differ even from one seed phrase). Any of them signs
          you in to this account. Only public addresses are stored.
        </p>
      </div>

      {groups.length > 0 ? (
        <ul className="space-y-3">
          {groups.map(([name, list]) => (
            <li key={name} className="rounded-xl border border-white/[0.06] p-3">
              <div className="flex items-center gap-2 text-sm text-zinc-200">
                <Wallet className="h-4 w-4 text-zinc-500" />
                <span className="flex-1">{name}</span>
                {list[0].walletName && (
                  <button
                    onClick={() => unlink(`wallet=${encodeURIComponent(name)}`, (w) => w.walletName !== name)}
                    className="text-xs text-zinc-500 hover:text-zinc-200"
                  >
                    Remove
                  </button>
                )}
              </div>
              <ul className="mt-2 divide-y divide-white/[0.06]">
                {list.map((w) => (
                  <li key={w.id} className="flex items-center gap-3 py-2 text-sm">
                    <span className="w-10 text-[11px] uppercase tracking-wider text-zinc-500">{CHAIN_LABEL[w.chain] ?? w.chain}</span>
                    <span className="flex-1 truncate font-mono text-zinc-300">{w.address}</span>
                    <button
                      onClick={() => unlink(`id=${encodeURIComponent(w.id)}`, (x) => x.id !== w.id)}
                      className="rounded-lg p-1.5 text-zinc-500 hover:bg-white/5 hover:text-zinc-200"
                      aria-label={`Remove ${CHAIN_LABEL[w.chain] ?? w.chain} address`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-zinc-500">No wallets linked yet.</p>
      )}

      <WalletButtons onProof={link} label="Link" />
      {error && <p className="text-xs text-red-400">{error}</p>}
    </section>
  );
}
