/**
 * Network selection.
 *
 * The wallet runs on test networks by default (Solana devnet, Ethereum Sepolia,
 * Bitcoin testnet4) so nobody loses real funds while trying it out.
 * Set VITE_NETWORK=mainnet in `.env` to switch every chain to mainnet.
 * RPC endpoints can be overridden with VITE_SOL_RPC, VITE_ETH_RPC and VITE_BTC_API.
 */
export type NetworkMode = "testnet" | "mainnet";

export const NETWORK_MODE: NetworkMode =
  import.meta.env.VITE_NETWORK === "mainnet" ? "mainnet" : "testnet";

export const IS_TESTNET = NETWORK_MODE === "testnet";

const env = (key: string): string | undefined => {
  const value = import.meta.env[key];
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
};

export const NETWORK = {
  SOL: {
    label: IS_TESTNET ? "Devnet" : "Mainnet",
    rpc:
      env("VITE_SOL_RPC") ??
      (IS_TESTNET ? "https://api.devnet.solana.com" : "https://api.mainnet-beta.solana.com"),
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
      env("VITE_ETH_RPC") ??
      (IS_TESTNET
        ? "https://ethereum-sepolia-rpc.publicnode.com"
        : "https://ethereum-rpc.publicnode.com"),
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
      env("VITE_BTC_API") ??
      (IS_TESTNET ? "https://mempool.space/testnet4/api" : "https://mempool.space/api"),
    explorerTx: (txid: string) =>
      `https://mempool.space/${IS_TESTNET ? "testnet4/" : ""}tx/${txid}`,
    explorerAddress: (addr: string) =>
      `https://mempool.space/${IS_TESTNET ? "testnet4/" : ""}address/${addr}`,
    faucet: IS_TESTNET ? "https://mempool.space/testnet4/faucet" : undefined,
  },
} as const;
