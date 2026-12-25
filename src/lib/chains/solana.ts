import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
} from "@solana/web3.js";
import { derivePath } from "ed25519-hd-key";
import { bytesToHex } from "./bytes";
import { NETWORK, IS_TESTNET } from "../../config/network";
import { formatAmount } from "../format";
import { tooMuch } from "../send-errors";
import type { ActivityItem, ChainAdapter, DerivedAccount } from "./types";

const connection = new Connection(NETWORK.SOL.rpc, "confirmed");

/** Base fee for a single-signature transfer. */
const SIGNATURE_FEE = 5000n;

const keypairOf = (account: DerivedAccount) => Keypair.fromSecretKey(account.secret);

export const solana: ChainAdapter = {
  id: "SOL",
  name: "Solana",
  symbol: "SOL",
  icon: "◎",
  decimals: 9,
  gradient: "from-purple-500 to-pink-500",
  color: "#a855f7",
  networkLabel: NETWORK.SOL.label,
  faucet: NETWORK.SOL.faucet,

  derive(seed, index) {
    // Same path the original Solana generator used (Phantom / Solflare compatible).
    const path = `m/44'/501'/${index}'/0'`;
    const { key } = derivePath(path, bytesToHex(seed));
    const keypair = Keypair.fromSeed(key);
    return {
      chain: "SOL",
      index,
      path,
      address: keypair.publicKey.toBase58(),
      secret: keypair.secretKey,
    };
  },

  async getBalance(address) {
    return BigInt(await connection.getBalance(new PublicKey(address)));
  },

  async quote(_account, balance) {
    const fee = SIGNATURE_FEE;
    return { fee, maxSendable: balance > fee ? balance - fee : 0n };
  },

  async prepare(account, to, amount) {
    const from = keypairOf(account);
    const recipient = new PublicKey(to);
    const fee = SIGNATURE_FEE;
    const [balance, recipientBalance, rent] = await Promise.all([
      connection.getBalance(from.publicKey).then(BigInt),
      connection.getBalance(recipient).then(BigInt),
      connection.getMinimumBalanceForRentExemption(0).then(BigInt),
    ]);
    const left = balance - amount - fee;
    if (left < 0n) throw tooMuch(balance - fee, solana);

    // Solana rejects transfers that leave either account above zero but under the rent minimum.
    const min = `${formatAmount(rent, 9, 9)} SOL`;
    if (recipientBalance + amount < rent) {
      throw new Error(
        `This address holds less than Solana's ${min} minimum, so send at least ${formatAmount(rent - recipientBalance, 9, 9)} SOL.`,
      );
    }
    if (left > 0n && left < rent && !recipient.equals(from.publicKey)) {
      const partial = balance - fee - rent;
      throw new Error(
        `Solana accounts must keep at least ${min} or be emptied. ${
          partial > 0n ? `Send up to ${formatAmount(partial, 9, 9)} SOL, or tap MAX to send everything.` : "Tap MAX to send everything."
        }`,
      );
    }

    return {
      fee,
      async submit() {
        const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
        const tx = new Transaction({ feePayer: from.publicKey, blockhash, lastValidBlockHeight }).add(
          SystemProgram.transfer({ fromPubkey: from.publicKey, toPubkey: recipient, lamports: amount }),
        );
        tx.sign(from);
        return { txid: await connection.sendRawTransaction(tx.serialize()), fee };
      },
    };
  },

  async getStatus(txid) {
    const { value } = await connection.getSignatureStatuses([txid]);
    const status = value[0];
    if (!status) return "pending";
    if (status.err) return "failed";
    return status.confirmationStatus === "processed" ? "pending" : "confirmed";
  },

  isValidAddress(address) {
    try {
      new PublicKey(address);
      return address.length >= 32 && address.length <= 44;
    } catch {
      return false;
    }
  },

  async getActivity(address) {
    const owner = new PublicKey(address);
    const sigs = await connection.getSignaturesForAddress(owner, { limit: 10 });
    if (sigs.length === 0) return [];
    const txs = await connection.getTransactions(
      sigs.map((s) => s.signature),
      { maxSupportedTransactionVersion: 0 },
    );
    return sigs.map((sig, i): ActivityItem => {
      const tx = txs[i];
      let delta: number | null = null;
      if (tx?.meta) {
        const idx = tx.transaction.message.staticAccountKeys.findIndex((k) => k.equals(owner));
        if (idx >= 0) delta = (tx.meta.postBalances[idx] - tx.meta.preBalances[idx]) / LAMPORTS_PER_SOL;
      }
      return {
        txid: sig.signature,
        direction: delta === null || delta === 0 ? "self" : delta > 0 ? "in" : "out",
        amount: delta === null ? null : Math.abs(delta),
        asset: "SOL",
        time: sig.blockTime ? sig.blockTime * 1000 : null,
        status: sig.err ? "failed" : sig.confirmationStatus ? "confirmed" : "pending",
      };
    });
  },

  explorerTx: NETWORK.SOL.explorerTx,
  explorerAddress: NETWORK.SOL.explorerAddress,
};

/** Devnet only: ask the faucet for test SOL. */
export async function requestSolAirdrop(address: string, sol = 1): Promise<string> {
  if (!IS_TESTNET) throw new Error("Airdrops are only available on devnet");
  return connection.requestAirdrop(new PublicKey(address), sol * LAMPORTS_PER_SOL);
}
