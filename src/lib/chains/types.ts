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

/** A transfer that has been checked against the network and is ready to sign. */
export interface PreparedSend {
  /** Network fee for this exact transfer, the most it can cost. */
  fee: bigint;
  /** Signs and broadcasts it. */
  submit(): Promise<SendResult>;
}

/** What the network did with a broadcast transaction. A failed one still pays its fee. */
export type TxStatus = "pending" | "confirmed" | "failed";

/** One on-chain transfer touching an address, newest first. */
export interface ActivityItem {
  txid: string;
  direction: "in" | "out" | "self";
  /** Human-readable amount (already scaled by decimals), or null when the chain doesn't say. */
  amount: number | null;
  /** Asset symbol: the chain's coin, or a token symbol for ERC-20 transfers. */
  asset: string;
  /** Unix ms, or null while unconfirmed. */
  time: number | null;
  status: "confirmed" | "pending" | "failed";
  counterparty?: string;
}

export interface TokenHolding {
  contract: string;
  name: string;
  symbol: string;
  logo: string | null;
  amount: number;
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
  /** Checks one specific transfer and prices it. Throws a user-readable message if it can't go through. */
  prepare(account: DerivedAccount, to: string, amount: bigint): Promise<PreparedSend>;
  getStatus(txid: string): Promise<TxStatus>;
  isValidAddress(address: string): boolean;
  /** Recent transfers for the address, read from the chain. */
  getActivity(address: string): Promise<ActivityItem[]>;
  /** Fungible tokens held by the address (Ethereum ERC-20 via Alchemy). */
  getTokens?(address: string): Promise<TokenHolding[]>;
  explorerTx(txid: string): string;
  explorerAddress(address: string): string;
  faucet?: string;
}
