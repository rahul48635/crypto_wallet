import { HDKey } from "@scure/bip32";
import * as btc from "@scure/btc-signer";
import { IS_TESTNET, NETWORK } from "../../config/network";
import { formatAmount } from "../format";
import { tooMuch } from "../send-errors";
import type { ActivityItem, ChainAdapter, DerivedAccount } from "./types";

const BTC_NET = IS_TESTNET ? btc.TEST_NETWORK : btc.NETWORK;
const API = NETWORK.BTC.api;

/** Outputs below this are uneconomical to spend; fold them into the fee instead. */
const DUST_LIMIT = 546n;

// Approximate virtual sizes for native SegWit (P2WPKH) spends.
const TX_OVERHEAD_VB = 11;
const INPUT_VB = 68;
const OUTPUT_VB = 43; // sized for the largest common output (taproot) to stay safe

interface ApiTx {
  txid: string;
  status: { confirmed: boolean; block_time?: number };
  vin: { prevout: { scriptpubkey_address?: string; value: number } | null }[];
  vout: { scriptpubkey_address?: string; value: number }[];
}

interface Utxo {
  txid: string;
  vout: number;
  value: number;
  status: { confirmed: boolean };
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, init);
  const text = await res.text();
  if (!res.ok) throw new Error(text || `Bitcoin API error ${res.status}`);
  try {
    return JSON.parse(text) as T;
  } catch {
    return text as T;
  }
}

const getUtxos = (address: string) => api<Utxo[]>(`/address/${address}/utxo`);

async function feeRate(): Promise<number> {
  const fees = await api<{ halfHourFee: number }>("/v1/fees/recommended");
  return Math.max(1, Math.ceil(fees.halfHourFee));
}

const feeFor = (inputs: number, outputs: number, rate: number) =>
  BigInt(Math.ceil((TX_OVERHEAD_VB + inputs * INPUT_VB + outputs * OUTPUT_VB) * rate));

const keyOf = (account: DerivedAccount) => account.secret;

export const bitcoin: ChainAdapter = {
  id: "BTC",
  name: "Bitcoin",
  symbol: "BTC",
  icon: "₿",
  decimals: 8,
  gradient: "from-amber-500 to-orange-600",
  color: "#f59e0b",
  networkLabel: NETWORK.BTC.label,
  faucet: NETWORK.BTC.faucet,

  derive(seed, index) {
    // BIP84 native SegWit (bc1… / tb1…), the default in most modern wallets.
    const coinType = IS_TESTNET ? 1 : 0;
    const path = `m/84'/${coinType}'/0'/0/${index}`;
    const node = HDKey.fromMasterSeed(seed).derive(path);
    if (!node.privateKey || !node.publicKey) throw new Error("Bitcoin key derivation failed");
    const { address } = btc.p2wpkh(node.publicKey, BTC_NET);
    if (!address) throw new Error("Could not build Bitcoin address");
    return { chain: "BTC", index, path, address, secret: node.privateKey };
  },

  async getBalance(address) {
    const utxos = await getUtxos(address);
    return utxos.reduce((sum, u) => sum + BigInt(u.value), 0n);
  },

  async quote(account, balance) {
    const [utxos, rate] = await Promise.all([getUtxos(account.address), feeRate()]);
    if (utxos.length === 0) return { fee: feeFor(1, 1, rate), maxSendable: 0n };
    // Sending everything spends every UTXO into a single output (no change).
    const fee = feeFor(utxos.length, 1, rate);
    const max = balance - fee;
    return { fee, maxSendable: max > DUST_LIMIT ? max : 0n };
  },

  async prepare(account, to, amount) {
    if (amount < DUST_LIMIT) throw new Error(`The smallest Bitcoin send is ${formatAmount(DUST_LIMIT, 8, 8)} BTC.`);
    const [utxos, rate] = await Promise.all([getUtxos(account.address), feeRate()]);

    // Largest-first coin selection.
    const sorted = [...utxos].sort((a, b) => b.value - a.value);
    const selected: Utxo[] = [];
    let total = 0n;
    let fee = 0n;
    let change = 0n;
    for (const utxo of sorted) {
      selected.push(utxo);
      total += BigInt(utxo.value);
      fee = feeFor(selected.length, 2, rate);
      if (total >= amount + fee) break;
    }
    if (total < amount + feeFor(selected.length, 1, rate)) {
      throw tooMuch(total - feeFor(selected.length, 1, rate), bitcoin);
    }
    change = total - amount - fee;
    if (change < DUST_LIMIT) {
      // No change output: whatever is left over goes to the miners.
      change = 0n;
      fee = total - amount;
    }

    const script = btc.OutScript.encode(btc.Address(BTC_NET).decode(account.address));
    const tx = new btc.Transaction();
    for (const utxo of selected) {
      tx.addInput({
        txid: utxo.txid,
        index: utxo.vout,
        witnessUtxo: { script, amount: BigInt(utxo.value) },
      });
    }
    tx.addOutputAddress(to, amount, BTC_NET);
    if (change > 0n) tx.addOutputAddress(account.address, change, BTC_NET);
    tx.sign(keyOf(account));
    tx.finalize();

    return {
      fee,
      async submit() {
        const txid = await api<string>("/tx", { method: "POST", body: tx.hex });
        return { txid: String(txid).trim(), fee };
      },
    };
  },

  async getStatus(txid) {
    const { confirmed } = await api<{ confirmed: boolean }>(`/tx/${txid}/status`);
    return confirmed ? "confirmed" : "pending";
  },

  isValidAddress(address) {
    try {
      btc.Address(BTC_NET).decode(address);
      return true;
    } catch {
      return false;
    }
  },

  async getActivity(address) {
    const txs = await api<ApiTx[]>(`/address/${address}/txs`);
    return txs.slice(0, 15).map((tx): ActivityItem => {
      const spent = tx.vin.reduce((sum, i) => sum + (i.prevout?.scriptpubkey_address === address ? i.prevout.value : 0), 0);
      const got = tx.vout.reduce((sum, o) => sum + (o.scriptpubkey_address === address ? o.value : 0), 0);
      const net = got - spent;
      const other =
        net < 0
          ? tx.vout.find((o) => o.scriptpubkey_address && o.scriptpubkey_address !== address)?.scriptpubkey_address
          : tx.vin.find((i) => i.prevout?.scriptpubkey_address && i.prevout.scriptpubkey_address !== address)?.prevout
              ?.scriptpubkey_address;
      return {
        txid: tx.txid,
        direction: net === 0 ? "self" : net > 0 ? "in" : "out",
        amount: Math.abs(net) / 1e8,
        asset: "BTC",
        time: tx.status.block_time ? tx.status.block_time * 1000 : null,
        status: tx.status.confirmed ? "confirmed" : "pending",
        counterparty: other,
      };
    });
  },

  explorerTx: NETWORK.BTC.explorerTx,
  explorerAddress: NETWORK.BTC.explorerAddress,
};
