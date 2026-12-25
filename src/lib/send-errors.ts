import { formatAmount } from "./format";

/** "Not enough balance" with the largest amount that would work. */
export function tooMuch(max: bigint, coin: { decimals: number; symbol: string }): Error {
  return new Error(
    max > 0n
      ? `Amount plus network fee is more than your balance. You can send up to ${formatAmount(max, coin.decimals, coin.decimals)} ${coin.symbol}.`
      : `Your balance doesn't cover the network fee for this transfer.`,
  );
}

/**
 * Turns errors from the chain libraries and nodes into one readable sentence.
 * `broadcasting`: the transaction may already have left, so a lost reply doesn't mean it failed.
 */
export function sendErrorMessage(e: unknown, broadcasting = false): string {
  const err = e as { message?: string; shortMessage?: string; info?: { error?: { message?: string } } } | null;
  const raw = err?.info?.error?.message ?? err?.shortMessage ?? err?.message ?? "";
  if (/insufficient (funds|lamports)|no record of a prior credit/i.test(raw)) {
    return "Your balance doesn't cover the amount plus the network fee.";
  }
  if (/block ?hash not found|block height exceeded/i.test(raw)) return "The network took too long to accept this. Please try again.";
  if (/nonce|replacement (fee|transaction)|already known|txn-mempool-conflict|missingorspent/i.test(raw)) {
    return "An earlier transaction from this account is still going through. Wait for it to confirm, then try again.";
  }
  if (/failed to fetch|network ?error|unreachable|timeout|\b(429|502|503|504)\b/i.test(raw)) {
    return broadcasting
      ? "Lost the connection while sending. Check your activity before trying again, it may have gone through."
      : "Couldn't reach the network. Nothing was sent. Please try again.";
  }
  // Node errors can carry program logs and JSON after the first line; the first sentence is the useful part.
  return raw.split(/\n|\. ?Logs:|Logs:/)[0].trim().slice(0, 240) || "The transaction failed.";
}
