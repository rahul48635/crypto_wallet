export type ChainId = "SOL" | "ETH" | "BTC";

/** A derived account. `secret` stays in memory only and is never persisted. */
export interface DerivedAccount {
  chain: ChainId;
  index: number;
  path: string;
  address: string;
  secret: Uint8Array;
}

export interface FeeQuote {
  /** Network fee in the chain's smallest unit (lamports, wei, sats). */
  fee: bigint;
  /** Largest amount that can be sent right now after paying `fee`. */
  maxSendable: bigint;
}

export interface SendResult {
  txid: string;
  fee: bigint;
}

export interface ChainAdapter {
  id: ChainId;
  name: string;
  symbol: string;
  icon: string;
  decimals: number;
  /** Tailwind gradient classes for this chain. */
  gradient: string;
  /** Hex colour used by the 3D scene. */
  color: string;
  networkLabel: string;
  derive(seed: Uint8Array, index: number): DerivedAccount;
  getBalance(address: string): Promise<bigint>;
  quote(account: DerivedAccount, balance: bigint): Promise<FeeQuote>;
  send(account: DerivedAccount, to: string, amount: bigint): Promise<SendResult>;
  isValidAddress(address: string): boolean;
  explorerTx(txid: string): string;
  explorerAddress(address: string): string;
  faucet?: string;
}
