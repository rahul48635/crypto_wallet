import type { BrowserWallet, WalletGroup } from "./types";

// EIP-6963 reverse-DNS ids of wallets that also show up under another name elsewhere.
const RDNS_KEYS: Record<string, string> = {
  "io.metamask": "metamask",
  "io.metamask.flask": "metamaskflask",
  "app.phantom": "phantom",
  "com.coinbase.wallet": "coinbase",
  "io.rabby": "rabby",
  "com.brave.wallet": "brave",
  "com.okex.wallet": "okx",
  "app.backpack": "backpack",
  "com.trustwallet.app": "trust",
  "com.solflare": "solflare",
  "app.keplr": "keplr",
};

/** "MetaMask", "Coinbase Wallet", "OKX Wallet" -> "metamask", "coinbase", "okx". */
export function walletKey(w: Pick<BrowserWallet, "id" | "name" | "source">): string {
  if (w.source === "eip6963" && RDNS_KEYS[w.id]) return RDNS_KEYS[w.id];
  return w.name.toLowerCase().replace(/[^a-z0-9]/g, "").replace(/wallet$/, "") || w.id;
}

const SOURCE_RANK = { eip6963: 0, "wallet-standard": 1, injected: 2 } as const;

/** Folds per-chain connectors into one entry per wallet app. */
export function groupWallets(list: BrowserWallet[]): WalletGroup[] {
  const groups = new Map<string, WalletGroup>();
  for (const w of [...list].sort((a, b) => SOURCE_RANK[a.source] - SOURCE_RANK[b.source])) {
    const key = walletKey(w);
    const g = groups.get(key) ?? { key, name: w.name, icon: w.icon, connectors: [] };
    g.icon ??= w.icon;
    // Keep the best connector per chain (standard beats legacy global).
    if (!g.connectors.some((c) => c.chain === w.chain)) g.connectors.push(w);
    groups.set(key, g);
  }
  for (const g of groups.values()) g.connectors.sort((a, b) => (a.chain === "ethereum" ? -1 : 1) - (b.chain === "ethereum" ? -1 : 1));
  return [...groups.values()];
}
