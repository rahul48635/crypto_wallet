"use client";

import { useEffect, useState } from "react";
import { watchEvmWallets } from "./evm";
import { watchSolanaWallets } from "./solana";
import { groupWallets } from "./group";
import type { BrowserWallet, WalletDeepLink, WalletGroup } from "./types";

export type { BrowserWallet, WalletDeepLink, WalletGroup } from "./types";

/**
 * Every wallet app this browser exposes, one entry per app (MetaMask, Phantom, ...) with all the
 * chains it supports, kept up to date as extensions announce themselves.
 */
export function useBrowserWallets() {
  const [evm, setEvm] = useState<BrowserWallet[]>([]);
  const [sol, setSol] = useState<BrowserWallet[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const offEvm = watchEvmWallets(setEvm);
    const offSol = watchSolanaWallets(setSol);
    const t = window.setTimeout(() => setReady(true), 700);
    return () => {
      offEvm();
      offSol();
      window.clearTimeout(t);
    };
  }, []);

  return { wallets: groupWallets([...evm, ...sol]), ready };
}

/**
 * Mobile browsers and Safari usually have no wallet extension. These links reopen the current page
 * inside the wallet app's built-in browser, where the wallet is injected and the flow above works.
 */
export function walletDeepLinks(pageUrl: string): WalletDeepLink[] {
  const u = new URL(pageUrl);
  const enc = encodeURIComponent;
  return [
    { id: "metamask", name: "MetaMask app", chain: "ethereum", href: `https://metamask.app.link/dapp/${u.host}${u.pathname}${u.search}` },
    { id: "coinbase", name: "Coinbase Wallet app", chain: "ethereum", href: `https://go.cb-w.com/dapp?cb_url=${enc(u.href)}` },
    { id: "phantom", name: "Phantom app", chain: "solana", href: `https://phantom.app/ul/browse/${enc(u.href)}?ref=${enc(u.origin)}` },
    { id: "solflare", name: "Solflare app", chain: "solana", href: `https://solflare.com/ul/v1/browse/${enc(u.href)}?ref=${enc(u.origin)}` },
  ];
}

export function isMobileBrowser(): boolean {
  return typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

export type WalletProof = { nonce: string; signature: string; signedMessage?: string; chain: BrowserWallet["chain"]; address: string };

async function proveChain(c: BrowserWallet): Promise<WalletProof> {
  const address = await c.connect();
  // Read after connecting: the wallet may only reveal its network once the site is connected.
  const chainId = await c.getChainId?.();
  const res = await fetch("/api/auth/wallet/nonce", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chain: c.chain, address, chainId }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error ?? "Couldn't start wallet sign-in.");
  const { signature, signedMessage } = await c.signMessage(address, body.message);
  return { nonce: body.nonce, signature, signedMessage, chain: c.chain, address };
}

/**
 * Connects one wallet app and proves every chain address it holds, one after the other
 * (the wallet asks once per chain). A chain the user declines is skipped; the call only fails
 * if no chain could be proven.
 */
export async function proveWalletGroup(group: WalletGroup): Promise<{ proofs: WalletProof[]; skipped: { chain: string; reason: string }[] }> {
  const proofs: WalletProof[] = [];
  const skipped: { chain: string; reason: string }[] = [];
  for (const c of group.connectors) {
    try {
      proofs.push(await proveChain(c));
    } catch (e) {
      skipped.push({ chain: c.chain, reason: e instanceof Error ? e.message : String(e) });
    }
  }
  if (proofs.length === 0) throw new Error(skipped[0]?.reason ?? "The wallet didn't respond.");
  return { proofs, skipped };
}
