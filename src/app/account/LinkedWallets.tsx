"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import WalletButtons from "@/components/auth/WalletButtons";

type Linked = { id: string; chain: string; address: string; lastUsed: string };

export default function LinkedWallets({ initial }: { initial: Linked[] }) {
  const [wallets, setWallets] = useState(initial);
  const [error, setError] = useState<string | null>(null);

  async function link(proof: { nonce: string; signature: string }) {
    setError(null);
    const res = await fetch("/api/account/wallets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nonce: proof.nonce, signature: proof.signature }),
    });
    const body = await res.json();
    if (!res.ok) throw new Error(body.error ?? "Couldn't link that wallet.");
    setWallets((ws) => (ws.some((w) => w.id === body.id) ? ws : [...ws, { ...body, lastUsed: new Date().toISOString() }]));
  }

  async function unlink(id: string) {
    setError(null);
    const res = await fetch(`/api/account/wallets?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) setWallets((ws) => ws.filter((w) => w.id !== id));
    else setError("Couldn't remove that wallet.");
  }

  return (
    <section className="panel space-y-4 p-6">
      <div>
        <h2 className="text-sm font-medium text-zinc-100">Browser wallets</h2>
        <p className="mt-1 text-xs text-zinc-500">Wallets linked here can sign you in. Only the public address is stored.</p>
      </div>

      {wallets.length > 0 ? (
        <ul className="divide-y divide-white/[0.06]">
          {wallets.map((w) => (
            <li key={w.id} className="flex items-center gap-3 py-2.5 text-sm">
              <span className="w-16 text-[11px] uppercase tracking-wider text-zinc-500">{w.chain === "ethereum" ? "EVM" : "Solana"}</span>
              <span className="flex-1 truncate font-mono text-zinc-300">{w.address}</span>
              <button onClick={() => unlink(w.id)} className="rounded-lg p-1.5 text-zinc-500 hover:bg-white/5 hover:text-zinc-200" aria-label="Remove wallet">
                <Trash2 className="h-4 w-4" />
              </button>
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
