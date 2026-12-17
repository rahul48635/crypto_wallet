import type { WalletChain } from "@/lib/auth/schemas";

/**
 * One shape for every wallet a browser can expose, whatever standard it speaks:
 *   - EIP-6963 (MetaMask, Rabby, Coinbase Wallet, Brave Wallet, OKX, Trust, ...)
 *   - Wallet Standard (Phantom, Solflare, Backpack, ...)
 *   - Legacy injected globals (window.ethereum, window.phantom.solana / window.solana) for older extensions
 */
export type WalletSource = "eip6963" | "wallet-standard" | "injected";

export interface BrowserWallet {
  /** Stable id, e.g. "io.metamask" or "wallet-standard:Phantom". */
  id: string;
  name: string;
  /** data: URL or https URL supplied by the wallet itself. */
  icon?: string;
  chain: WalletChain;
  source: WalletSource;
  /** Asks the wallet for access and returns the selected address. */
  connect(): Promise<string>;
  /** Signs a plain-text message. Returns hex (Ethereum) or base64 (Solana). */
  signMessage(address: string, message: string): Promise<string>;
}

/** For browsers with no wallet extension (Safari on iOS, mobile Chrome): open this page in a wallet's own browser. */
export interface WalletDeepLink {
  id: string;
  name: string;
  chain: WalletChain;
  href: string;
}
