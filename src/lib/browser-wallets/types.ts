import type { WalletChain } from "@/lib/auth/schemas";

/**
 * One shape for every wallet a browser can expose, whatever standard it speaks:
 *   - EIP-6963 (MetaMask, Rabby, Coinbase Wallet, Brave Wallet, OKX, Trust, ...)
 *   - Wallet Standard (Phantom, Solflare, Backpack, ...)
 *   - Legacy injected globals (window.ethereum, window.phantom.solana / window.solana) for older extensions
 */
export type WalletSource = "eip6963" | "wallet-standard" | "injected";

/** One chain of one wallet app, e.g. MetaMask's Ethereum side. Discovery produces these. */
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
  /** Ethereum: the network the wallet is on now, as a decimal chain id. Solana wallets don't say. */
  getChainId?(): Promise<string | undefined>;
  /**
   * Signs a plain-text message. Returns hex (Ethereum) or base64 (Solana), plus, where the wallet
   * reports it, base64 of the bytes it actually signed (used in server diagnostics).
   */
  signMessage(address: string, message: string): Promise<{ signature: string; signedMessage?: string }>;
}

/**
 * One wallet app with every chain it exposes, e.g. MetaMask with Ethereum and Solana, or Phantom
 * with Solana and Ethereum. This is what the user sees and connects, once.
 * The addresses differ per chain even though they come from the same seed phrase inside the wallet:
 * Ethereum uses secp256k1 on m/44'/60', Solana uses ed25519 on m/44'/501'.
 */
export interface WalletGroup {
  key: string;
  name: string;
  icon?: string;
  /** At most one connector per chain. */
  connectors: BrowserWallet[];
}

/** For browsers with no wallet extension (Safari on iOS, mobile Chrome): open this page in a wallet's own browser. */
export interface WalletDeepLink {
  id: string;
  name: string;
  chain: WalletChain;
  href: string;
}
