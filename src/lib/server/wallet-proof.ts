import "server-only";
import { getAddress, isAddress, verifyMessage } from "ethers";
import { PublicKey } from "@solana/web3.js";
import { ed25519 } from "@noble/curves/ed25519.js";
import type { WalletChain } from "@/lib/auth/schemas";
import { BRAND } from "@/config/brand";
import { db } from "./db";
import { randomToken, sha256 } from "./crypto";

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

/** Sign-in message in the EIP-4361 ("Sign-In with Ethereum") layout; wallets show it to the user as-is. */
function buildMessage(domain: string, origin: string, chain: WalletChain, address: string, nonce: string, issuedAt: Date) {
  const expires = new Date(issuedAt.getTime() + NONCE_TTL_MS);
  return [
    `${domain} wants you to sign in with your ${chain === "ethereum" ? "Ethereum" : "Solana"} account:`,
    address,
    "",
    `Sign in to ${BRAND.full}. This request costs nothing and does not send a transaction.`,
    "",
    `URI: ${origin}`,
    "Version: 1",
    `Chain: ${chain}`,
    `Nonce: ${nonce}`,
    `Issued At: ${issuedAt.toISOString()}`,
    `Expiration Time: ${expires.toISOString()}`,
  ].join("\n");
}

/** Creates a single-use challenge. Only the nonce's hash is stored. */
export async function createChallenge(chain: WalletChain, rawAddress: string, origin: string) {
  const address = normalizeAddress(chain, rawAddress);
  if (!address) return null;
  const url = new URL(origin);
  const nonce = randomToken(24);
  const issuedAt = new Date();
  const message = buildMessage(url.host, url.origin, chain, address, nonce, issuedAt);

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
