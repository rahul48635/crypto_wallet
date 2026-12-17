"use client";

import { useEffect, useState } from "react";
import { watchEvmWallets } from "./evm";
import { watchSolanaWallets } from "./solana";
import type { BrowserWallet, WalletDeepLink } from "./types";

export type { BrowserWallet, WalletDeepLink } from "./types";

/** Every wallet this browser exposes, kept up to date as extensions announce themselves. */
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

  return { wallets: [...evm, ...sol], ready };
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

/** Runs the challenge/sign round trip and returns the proof the server expects. */
export async function proveWallet(wallet: BrowserWallet): Promise<{ nonce: string; signature: string; address: string }> {
  const address = await wallet.connect();
  const res = await fetch("/api/auth/wallet/nonce", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chain: wallet.chain, address }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error ?? "Couldn't start wallet sign-in.");
  const signature = await wallet.signMessage(address, body.message);
  return { nonce: body.nonce, signature, address };
}
