/**
 * Alchemy access, server side only.
 *
 * The key is read from ALCHEMY_API_KEY (no NEXT_PUBLIC_ prefix), so it is never
 * bundled into browser code. The browser talks to /api/rpc/* and /api/prices,
 * and those routes add the key on the way out.
 */
const key = process.env.ALCHEMY_API_KEY?.trim() || null;
const mainnet = process.env.NEXT_PUBLIC_NETWORK === "mainnet";

export const hasAlchemy = key !== null;

export type RpcChain = "eth" | "sol";

/** Public endpoints used when no Alchemy key is set, so the wallet still works out of the box. */
const PUBLIC_RPC: Record<RpcChain, string> = {
  eth: mainnet ? "https://ethereum-rpc.publicnode.com" : "https://ethereum-sepolia-rpc.publicnode.com",
  sol: mainnet ? "https://api.mainnet-beta.solana.com" : "https://api.devnet.solana.com",
};

const ALCHEMY_NETWORK: Record<RpcChain, string> = {
  eth: mainnet ? "eth-mainnet" : "eth-sepolia",
  sol: mainnet ? "solana-mainnet" : "solana-devnet",
};

export function rpcUpstream(chain: RpcChain): string {
  return key ? `https://${ALCHEMY_NETWORK[chain]}.g.alchemy.com/v2/${key}` : PUBLIC_RPC[chain];
}

/** Devnet airdrops are served by Solana's own faucet RPC, whoever provides the rest. */
export const SOL_PUBLIC_RPC = PUBLIC_RPC.sol;

export function pricesUrl(path: string): string | null {
  return key ? `https://api.g.alchemy.com/prices/v1/${key}${path}` : null;
}
