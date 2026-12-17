import "server-only";
import type { WalletChain } from "@/lib/auth/schemas";
import { db } from "./db";
import { checkChallenge, type ProofFailure } from "./wallet-proof";

export type ClaimResult =
  | { ok: true; userId: string; wallets: { id: string; chain: string; address: string; walletName: string | null }[] }
  | { ok: false; code: ProofFailure | "conflict"; detail?: string };

/**
 * Ties every address one wallet app proved (MetaMask's EVM and Solana address, say) to a single account.
 *
 * - Each address is kept only if its own signature checks out. If a wallet signs one network
 *   correctly and fumbles another, the proven address still signs in; if none checks out, nothing is saved.
 * - Signing in (no userId): if any address is already known, its account is used and the other
 *   addresses join it; otherwise a new account is created. Addresses already on two different
 *   accounts are refused rather than merging accounts silently.
 * - Linking (userId given): all addresses go to that account; one owned by someone else is refused.
 */
export async function claimWallets(
  proofs: { nonce: string; signature: string; signedMessage?: string }[],
  walletName: string | undefined,
  userId?: string,
): Promise<ClaimResult> {
  const proven: { chain: WalletChain; address: string }[] = [];
  let firstFailure: { code: ProofFailure; detail: string } | null = null;
  for (const p of proofs) {
    const r = await checkChallenge(p.nonce, p.signature, p.signedMessage);
    if (!r.ok) {
      firstFailure ??= { code: r.reason, detail: `${r.chain ?? "wallet"}: ${r.detail}` };
      continue;
    }
    if (!proven.some((x) => x.chain === r.chain && x.address === r.address)) proven.push({ chain: r.chain, address: r.address });
  }
  if (proven.length === 0) return { ok: false, code: firstFailure?.code ?? "bad_signature", detail: firstFailure?.detail };

  const prisma = db();
  const existing = await prisma.walletAddress.findMany({
    where: { OR: proven.map((p) => ({ chain: p.chain, address: p.address })) },
  });
  const owners = [...new Set(existing.map((w) => w.userId))];

  let target = userId;
  if (target) {
    if (owners.some((o) => o !== target)) return { ok: false, code: "conflict" };
  } else {
    if (owners.length > 1) return { ok: false, code: "conflict" };
    target = owners[0];
  }

  const name = walletName ?? null;
  if (!target) {
    const first = proven[0].address;
    const user = await prisma.user.create({
      data: { name: walletName ? `${walletName} ${first.slice(0, 6)}…${first.slice(-4)}` : `${first.slice(0, 6)}…${first.slice(-4)}` },
    });
    target = user.id;
  }

  const now = new Date();
  const wallets = [];
  for (const p of proven) {
    wallets.push(
      await prisma.walletAddress.upsert({
        where: { chain_address: p },
        create: { ...p, walletName: name, userId: target },
        update: { lastUsed: now, ...(name ? { walletName: name } : {}) },
        select: { id: true, chain: true, address: true, walletName: true },
      }),
    );
  }
  return { ok: true, userId: target, wallets };
}
