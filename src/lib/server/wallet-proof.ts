import "server-only";
import { getAddress, isAddress, verifyMessage } from "ethers";
import { PublicKey } from "@solana/web3.js";
import { ed25519 } from "@noble/curves/ed25519.js";
import type { WalletChain } from "@/lib/auth/schemas";
import { BRAND } from "@/config/brand";
import { db } from "./db";
import { randomBytes } from "node:crypto";
import { sha256 } from "./crypto";

const NONCE_TTL_MS = 5 * 60 * 1000;

/** Canonical form of an address, or null if it isn't a valid address on that chain. */
export function normalizeAddress(chain: WalletChain, address: string): string | null {
  try {
    if (chain === "ethereum") return isAddress(address) ? getAddress(address) : null;
    const key = new PublicKey(address);
    return PublicKey.isOnCurve(key.toBytes()) ? key.toBase58() : null;
  } catch {
    return null;
  }
}

/**
 * The text the wallet signs, in the exact layout of EIP-4361 "Sign-In with Ethereum" and its Solana
 * twin "Sign In With Solana". MetaMask and Phantom recognise the first line and parse the rest; any
 * field they don't know, a missing Chain ID or a nonce with symbols makes them refuse the request
 * with "invalid formatting". Field names, order and blank lines below follow the specs exactly.
 *
 * Chain ID: wallets also refuse a Chain ID that differs from the network they are on. So for Ethereum
 * it is the id the wallet reported (eth_chainId), and for Solana, where SIWS makes it optional and
 * wallets don't expose their cluster, the line is left out. The chain ID is not part of what we
 * verify: the signature and the single-use nonce are.
 */
export function buildSignInMessage(input: {
  domain: string;
  origin: string;
  chain: WalletChain;
  address: string;
  nonce: string;
  issuedAt: Date;
  /** Ethereum: decimal EIP-155 id of the wallet's current network. Ignored for Solana. */
  evmChainId?: string;
}): string {
  const { domain, origin, chain, address, nonce, issuedAt, evmChainId } = input;
  const expires = new Date(issuedAt.getTime() + NONCE_TTL_MS);
  return [
    `${domain} wants you to sign in with your ${chain === "ethereum" ? "Ethereum" : "Solana"} account:`,
    address,
    "",
    `Sign in to ${BRAND.full}. This request costs nothing and does not send a transaction.`,
    "",
    `URI: ${origin}`,
    "Version: 1",
    ...(chain === "ethereum" ? [`Chain ID: ${evmChainId ?? "1"}`] : []),
    `Nonce: ${nonce}`,
    `Issued At: ${issuedAt.toISOString()}`,
    `Expiration Time: ${expires.toISOString()}`,
  ].join("\n");
}

/** Creates a single-use challenge. Only the nonce's hash is stored. */
export async function createChallenge(chain: WalletChain, rawAddress: string, origin: string, evmChainId?: string) {
  const address = normalizeAddress(chain, rawAddress);
  if (!address) return null;
  const url = new URL(origin);
  // EIP-4361 nonces must be letters and digits only (at least 8), so hex rather than base64url.
  const nonce = randomBytes(16).toString("hex");
  const issuedAt = new Date();
  const message = buildSignInMessage({ domain: url.host, origin: url.origin, chain, address, nonce, issuedAt, evmChainId });

  const prisma = db();
  // Housekeeping: drop expired challenges.
  await prisma.walletNonce.deleteMany({ where: { expires: { lt: new Date() } } });
  await prisma.walletNonce.create({
    data: { nonceHash: sha256(nonce), chain, address, message, expires: new Date(issuedAt.getTime() + NONCE_TTL_MS) },
  });
  return { nonce, message };
}

function decodeSignature(sig: string): Uint8Array {
  if (/^0x[0-9a-fA-F]+$/.test(sig)) return Uint8Array.from(Buffer.from(sig.slice(2), "hex"));
  return Uint8Array.from(Buffer.from(sig, "base64"));
}

export type ProofFailure = "nonce_unknown" | "nonce_expired" | "bad_signature";

export type ProofResult =
  | { ok: true; chain: WalletChain; address: string }
  | { ok: false; reason: ProofFailure; chain?: WalletChain; detail: string };

const log = (msg: string) => console.warn(`[wallet-auth] ${msg}`);

/**
 * Consumes a challenge and checks the signature, saying why when it fails (also logged on the server).
 * The challenge is deleted first, so a signature can never be replayed.
 */
export async function checkChallenge(nonce: string, signature: string, signedMessage?: string): Promise<ProofResult> {
  const prisma = db();
  const row = await prisma.walletNonce.findUnique({ where: { nonceHash: sha256(nonce) } });
  if (!row) {
    log("challenge not found (already used, or created on another server/database)");
    return { ok: false, reason: "nonce_unknown", detail: "challenge not found" };
  }
  // deleteMany so two parallel requests can't both use it: only one sees count 1.
  const { count } = await prisma.walletNonce.deleteMany({ where: { nonceHash: row.nonceHash } });
  const chain = row.chain as WalletChain;
  if (count !== 1) return { ok: false, reason: "nonce_unknown", chain, detail: "challenge already used" };
  if (row.expires.getTime() < Date.now()) {
    log(`${chain} ${row.address}: challenge expired at ${row.expires.toISOString()}`);
    return { ok: false, reason: "nonce_expired", chain, detail: "challenge expired" };
  }

  if (verifyWalletSignature(chain, row.address, row.message, signature)) return { ok: true, chain, address: row.address };

  // Work out why, for the server log.
  let detail = "signature does not match";
  try {
    if (chain === "ethereum") {
      detail = `signature recovers ${verifyMessage(row.message, signature)}, expected ${row.address}`;
    } else {
      const bytes = decodeSignature(signature);
      detail =
        bytes.length === 64
          ? `ed25519 signature does not match ${row.address}`
          : `signature is ${bytes.length} bytes, an ed25519 signature is 64`;
    }
  } catch (e) {
    detail = `signature could not be decoded: ${e instanceof Error ? e.message : String(e)}`;
  }
  if (signedMessage !== undefined && signedMessage !== Buffer.from(row.message, "utf8").toString("base64")) {
    detail += "; the wallet reports it signed different bytes than the challenge";
  }
  log(`${chain} ${row.address}: ${detail}`);
  return { ok: false, reason: "bad_signature", chain, detail };
}

/**
 * True if `signature` is `address` signing `message`.
 * Ethereum: EIP-191 personal_sign. Some wallets sign the hex string we pass instead of the text it
 * encodes, so that form is accepted too (it still proves the same key signed this exact challenge).
 * Solana: ed25519 over the UTF-8 bytes of the message.
 */
export function verifyWalletSignature(chain: WalletChain, address: string, message: string, signature: string): boolean {
  try {
    if (chain === "ethereum") {
      const want = getAddress(address);
      const hexForm = "0x" + Buffer.from(message, "utf8").toString("hex");
      return [message, hexForm].some((m) => {
        try {
          return getAddress(verifyMessage(m, signature)) === want;
        } catch {
          return false;
        }
      });
    }
    const sig = decodeSignature(signature);
    if (sig.length !== 64) return false;
    return ed25519.verify(sig, new TextEncoder().encode(message), new PublicKey(address).toBytes());
  } catch {
    return false;
  }
}
