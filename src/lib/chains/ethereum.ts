import { HDNodeWallet, JsonRpcProvider, Wallet, formatUnits, getBytes, hexlify, isAddress, isError } from "ethers";
import { NETWORK } from "../../config/network";
import { tooMuch } from "../send-errors";
import type { ActivityItem, ChainAdapter, TokenHolding } from "./types";

const provider = new JsonRpcProvider(NETWORK.ETH.rpc, NETWORK.ETH.chainId, {
  staticNetwork: true,
  // One call per request, so a call the relay refuses never takes a balance lookup down with it.
  batchMaxCount: 1,
});

interface AlchemyTransfer {
  hash: string;
  from: string;
  to: string | null;
  value: number | null;
  asset: string | null;
  metadata?: { blockTimestamp?: string };
}

/** Alchemy's Transfers API, one direction at a time. Needs ALCHEMY_API_KEY on the server. */
async function transfers(side: "fromAddress" | "toAddress", address: string): Promise<AlchemyTransfer[]> {
  const result = (await provider.send("alchemy_getAssetTransfers", [
    {
      fromBlock: "0x0",
      toBlock: "latest",
      [side]: address,
      category: ["external", "erc20"],
      withMetadata: true,
      excludeZeroValue: true,
      maxCount: "0xf",
      order: "desc",
    },
  ])) as { transfers: AlchemyTransfer[] };
  return result.transfers ?? [];
}

const TRANSFER_GAS = 21000n;

/** Contracts run code when they receive ETH, so the plain-transfer gas limit makes them fail on-chain. */
async function contractGas(from: string, to: string, value: bigint): Promise<bigint> {
  try {
    const estimate = await provider.estimateGas({ from, to, value });
    return (estimate * 12n) / 10n;
  } catch (e) {
    if (isError(e, "CALL_EXCEPTION")) {
      throw new Error("This address is a smart contract that doesn't accept ETH transfers. Nothing was sent.");
    }
    throw e;
  }
}

export const ethereum: ChainAdapter = {
  id: "ETH",
  name: "Ethereum",
  symbol: "ETH",
  icon: "⟠",
  decimals: 18,
  gradient: "from-blue-500 to-indigo-600",
  color: "#6366f1",
  networkLabel: NETWORK.ETH.label,
  faucet: NETWORK.ETH.faucet,

  derive(seed, index) {
    // Same path the original Ethereum generator used (MetaMask compatible).
    const path = `m/44'/60'/0'/0/${index}`;
    const node = HDNodeWallet.fromSeed(seed).derivePath(path);
    return {
      chain: "ETH",
      index,
      path,
      address: node.address,
      secret: getBytes(node.privateKey),
    };
  },

  async getBalance(address) {
    return provider.getBalance(address);
  },

  async quote(_account, balance) {
    const data = await provider.getFeeData();
    const maxFeePerGas = data.maxFeePerGas ?? data.gasPrice ?? 0n;
    // Worst-case fee: the max fee is reserved, unused gas is refunded on-chain.
    const fee = maxFeePerGas * TRANSFER_GAS;
    return { fee, maxSendable: balance > fee ? balance - fee : 0n };
  },

  async prepare(account, to, amount) {
    const [balance, code, fees] = await Promise.all([
      provider.getBalance(account.address),
      provider.getCode(to),
      provider.getFeeData(),
    ]);
    const gasLimit = code === "0x" ? TRANSFER_GAS : await contractGas(account.address, to, amount);
    const gasPrice = fees.gasPrice ?? 0n;
    let maxFeePerGas = fees.maxFeePerGas ?? gasPrice;

    // The usual max fee leaves headroom for the base fee to double. When the balance can't
    // cover that (a "Max" send after fees moved), use what's left as long as it pays today's price.
    const affordable = balance > amount ? (balance - amount) / gasLimit : 0n;
    if (maxFeePerGas > affordable) {
      if (affordable === 0n || affordable < gasPrice) {
        throw tooMuch(balance - maxFeePerGas * gasLimit, ethereum);
      }
      maxFeePerGas = affordable;
    }
    const tip = fees.maxPriorityFeePerGas ?? 0n;
    const maxPriorityFeePerGas = tip < maxFeePerGas ? tip : maxFeePerGas;
    const fee = maxFeePerGas * gasLimit;

    return {
      fee,
      async submit() {
        const signer = new Wallet(hexlify(account.secret), provider);
        const tx = await signer.sendTransaction({ to, value: amount, gasLimit, maxFeePerGas, maxPriorityFeePerGas });
        return { txid: tx.hash, fee };
      },
    };
  },

  async getStatus(txid) {
    const receipt = await provider.getTransactionReceipt(txid);
    if (!receipt) return "pending";
    return receipt.status === 0 ? "failed" : "confirmed";
  },

  // ethers also accepts addresses without 0x, but then tries to look them up as ENS names on send.
  isValidAddress: (address) => address.startsWith("0x") && isAddress(address),

  async getActivity(address) {
    const me = address.toLowerCase();
    const [sent, received] = await Promise.all([transfers("fromAddress", address), transfers("toAddress", address)]);
    const seen = new Set<string>();
    const items: ActivityItem[] = [];
    for (const t of [...sent, ...received]) {
      const key = `${t.hash}:${t.asset}:${t.to}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const out = t.from.toLowerCase() === me;
      const into = t.to?.toLowerCase() === me;
      items.push({
        txid: t.hash,
        direction: out && into ? "self" : out ? "out" : "in",
        amount: t.value,
        asset: t.asset ?? "ETH",
        time: t.metadata?.blockTimestamp ? Date.parse(t.metadata.blockTimestamp) : null,
        status: "confirmed",
        counterparty: (out ? t.to : t.from) ?? undefined,
      });
    }
    return items.sort((a, b) => (b.time ?? 0) - (a.time ?? 0)).slice(0, 15);
  },

  async getTokens(address) {
    const { tokenBalances } = (await provider.send("alchemy_getTokenBalances", [address, "erc20"])) as {
      tokenBalances: { contractAddress: string; tokenBalance: string | null }[];
    };
    const held = tokenBalances.filter((t) => t.tokenBalance && BigInt(t.tokenBalance) > 0n).slice(0, 12);
    const holdings = await Promise.all(
      held.map(async (t): Promise<TokenHolding | null> => {
        const meta = (await provider.send("alchemy_getTokenMetadata", [t.contractAddress])) as {
          name: string | null;
          symbol: string | null;
          decimals: number | null;
          logo: string | null;
        };
        if (meta.decimals === null || !meta.symbol) return null;
        return {
          contract: t.contractAddress,
          name: meta.name ?? meta.symbol,
          symbol: meta.symbol,
          logo: meta.logo,
          amount: Number(formatUnits(BigInt(t.tokenBalance!), meta.decimals)),
        };
      }),
    );
    return holdings.filter((h): h is TokenHolding => h !== null);
  },
  explorerTx: NETWORK.ETH.explorerTx,
  explorerAddress: NETWORK.ETH.explorerAddress,
};
