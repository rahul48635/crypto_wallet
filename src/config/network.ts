/**
 * Network selection.
 *
 * The wallet runs on test networks by default (Solana devnet, Ethereum Sepolia,
 * Bitcoin testnet4) so nobody loses real funds while trying it out.
 * Set NEXT_PUBLIC_NETWORK=mainnet in `.env.local` to switch every chain to mainnet.
 *
 * Solana and Ethereum calls go through this app's own /api/rpc relay, which adds the
 * Alchemy key on the server (ALCHEMY_API_KEY) or falls back to public nodes without one.
 * NEXT_PUBLIC_SOL_RPC and NEXT_PUBLIC_ETH_RPC still override that with a direct URL,
 * and NEXT_PUBLIC_BTC_API overrides the Bitcoin (mempool.space) API.
 *
 * Next.js only inlines `process.env.NEXT_PUBLIC_*` when each variable is written out in full,
 * so every variable is read by name below rather than through a dynamic lookup.
 */
export type NetworkMode = "testnet" | "mainnet";

export const NETWORK_MODE: NetworkMode =
  process.env.NEXT_PUBLIC_NETWORK === "mainnet" ? "mainnet" : "testnet";

export const IS_TESTNET = NETWORK_MODE === "testnet";

const env = (value: string | undefined): string | undefined =>
  typeof value === "string" && value.trim() ? value.trim() : undefined;

/** Absolute URL of this app's RPC relay. The wallet only runs in the browser, so `window` is there. */
const relay = (chain: "sol" | "eth") =>
  `${typeof window === "undefined" ? "http://localhost:3000" : window.location.origin}/api/rpc/${chain}`;

export const NETWORK = {
  SOL: {
    label: IS_TESTNET ? "Devnet" : "Mainnet",
    rpc:
      env(process.env.NEXT_PUBLIC_SOL_RPC) ?? relay("sol"),
    explorerTx: (sig: string) =>
      `https://explorer.solana.com/tx/${sig}${IS_TESTNET ? "?cluster=devnet" : ""}`,
    explorerAddress: (addr: string) =>
      `https://explorer.solana.com/address/${addr}${IS_TESTNET ? "?cluster=devnet" : ""}`,
    faucet: IS_TESTNET ? "https://faucet.solana.com" : undefined,
  },
  ETH: {
    label: IS_TESTNET ? "Sepolia" : "Mainnet",
    chainId: IS_TESTNET ? 11155111 : 1,
    rpc:
      env(process.env.NEXT_PUBLIC_ETH_RPC) ?? relay("eth"),
    explorerTx: (hash: string) =>
      `https://${IS_TESTNET ? "sepolia." : ""}etherscan.io/tx/${hash}`,
    explorerAddress: (addr: string) =>
      `https://${IS_TESTNET ? "sepolia." : ""}etherscan.io/address/${addr}`,
    faucet: IS_TESTNET
      ? "https://cloud.google.com/application/web3/faucet/ethereum/sepolia"
      : undefined,
  },
  BTC: {
    label: IS_TESTNET ? "Testnet4" : "Mainnet",
    api:
      env(process.env.NEXT_PUBLIC_BTC_API) ??
      (IS_TESTNET ? "https://mempool.space/testnet4/api" : "https://mempool.space/api"),
    explorerTx: (txid: string) =>
      `https://mempool.space/${IS_TESTNET ? "testnet4/" : ""}tx/${txid}`,
    explorerAddress: (addr: string) =>
      `https://mempool.space/${IS_TESTNET ? "testnet4/" : ""}address/${addr}`,
    faucet: IS_TESTNET ? "https://mempool.space/testnet4/faucet" : undefined,
  },
} as const;
