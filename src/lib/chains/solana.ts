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
import type { ChainAdapter, DerivedAccount } from "./types";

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

  async send(account, to, amount) {
    const from = keypairOf(account);
    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
    const tx = new Transaction({ feePayer: from.publicKey, blockhash, lastValidBlockHeight }).add(
      SystemProgram.transfer({
        fromPubkey: from.publicKey,
        toPubkey: new PublicKey(to),
        lamports: amount,
      }),
    );
    const fee = BigInt((await connection.getFeeForMessage(tx.compileMessage())).value ?? 5000);
    tx.sign(from);
    const txid = await connection.sendRawTransaction(tx.serialize());
    return { txid, fee };
  },

  isValidAddress(address) {
    try {
      new PublicKey(address);
      return address.length >= 32 && address.length <= 44;
    } catch {
      return false;
    }
  },

  explorerTx: NETWORK.SOL.explorerTx,
  explorerAddress: NETWORK.SOL.explorerAddress,
};

/** Devnet only: ask the faucet for test SOL. */
export async function requestSolAirdrop(address: string, sol = 1): Promise<string> {
  if (!IS_TESTNET) throw new Error("Airdrops are only available on devnet");
  return connection.requestAirdrop(new PublicKey(address), sol * LAMPORTS_PER_SOL);
}
