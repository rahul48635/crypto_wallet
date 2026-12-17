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

/**
 * Consumes a challenge and checks the signature. Returns the proven wallet, or null.
 * The challenge is deleted first, so a signature can never be replayed.
 */
export async function consumeChallenge(nonce: string, signature: string): Promise<{ chain: WalletChain; address: string } | null> {
  const prisma = db();
  let row;
  try {
    row = await prisma.walletNonce.delete({ where: { nonceHash: sha256(nonce) } });
  } catch {
    return null; // unknown or already used
  }
  if (row.expires.getTime() < Date.now()) return null;
  const chain = row.chain as WalletChain;
  return verifyWalletSignature(chain, row.address, row.message, signature) ? { chain, address: row.address } : null;
}

/** True if `signature` is `address` signing `message` (EIP-191 personal_sign for Ethereum, ed25519 for Solana). */
export function verifyWalletSignature(chain: WalletChain, address: string, message: string, signature: string): boolean {
  try {
    if (chain === "ethereum") return getAddress(verifyMessage(message, signature)) === getAddress(address);
    return ed25519.verify(decodeSignature(signature), new TextEncoder().encode(message), new PublicKey(address).toBytes());
  } catch {
    return false;
  }
}
