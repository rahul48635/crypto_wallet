import { bitcoin } from "./bitcoin";
import { ethereum } from "./ethereum";
import { solana } from "./solana";
import type { ChainAdapter, ChainId } from "./types";

export const CHAINS: Record<ChainId, ChainAdapter> = {
  SOL: solana,
  ETH: ethereum,
  BTC: bitcoin,
};

export const CHAIN_ORDER: ChainId[] = ["SOL", "ETH", "BTC"];

export type { ChainAdapter, ChainId, DerivedAccount, FeeQuote, SendResult } from "./types";
